"""01e_snapshot_rest.py <file_key> <out.json> [--previous PATH]
    [--file-json PATH --variables-json PATH] [--version-title TEXT]

The same ds-snapshot/1 as 01b_snapshot_plugin_api.js, read from outside Figma through the REST API,
so the pipeline can run unattended when the library is published. Read-only: it changes nothing in the file.

Online:  FIGMA_TOKEN=... python3 pipeline/01e_snapshot_rest.py <file_key> snapshot.json
Offline: add --file-json and --variables-json (the two saved API responses). No token, no network.

REST does not send text style definitions. A field every layer of a style binds to one variable is read from
that variable's default mode. Any other field must be the same on every layer, or the run fails.
--previous is the snapshot now in Git (build/ds-snapshot.json). It never settles a disagreement. It only keeps
styles no layer uses, and the letter spacing unit (REST has none) when it gives the pixels seen on every layer.

Exit 0 = snapshot written. Exit 3 = Figma answered 403 for variables. Exit 2 = any other failure.
The output file is written only on success, never in part.

STATUS: the variables part has only run offline. REST variables need the Enterprise plan.
"""
import argparse
import collections
import datetime
import json
import math
import os
import re
import sys
import tempfile
import time
import urllib.error
import urllib.request

API = "https://api.figma.com/v1"
MAX_RETRIES = 4       # retries after a 429
MAX_WAIT = 120        # seconds: a longer Retry-After fails the run instead of hanging the job
# Text style numbers: the tolerances absorb float32 noise only, never a design difference.
# Measured on the library (25 Dec 2026): percent values are off by at most 4.8e-6 (the plugin's 129.99999523 for
# 130), font sizes by 7.6e-7, spacing in pixels against the plugin's percent by 0.
PIXEL_TOLERANCE = 1e-6
PERCENT_TOLERANCE = 2e-5
DENIED = ("Figma answered 403 for variables: reading variables through REST needs the Enterprise plan "
          "and a token with file_variables:read")

# What the plugin reader provides and REST cannot, or cannot provide in the same way.
REST_GAPS = {
    "collections.library": "Not in the payload. null, which is also what the plugin reader writes.",
    "layers.isStyle": "Not in the payload. null, which is also what the plugin reader writes.",
    "meta.figmaVersion.saved": "REST cannot save a named version. id is the file's current version, "
                               "title is --version-title (null without it), status is 'saved' only with a title.",
    "meta.figmaVersion.savedAt": "No save time for a version here. It holds the file's lastModified.",
    "styles.letterSpacing.unit": "REST gives letter spacing in pixels only. The previous value is kept if it gives the pixels "
                                 "of every layer at that layer's size. Otherwise: PERCENT when layers of different sizes "
                                 "share one percentage, else [pixels, 'PIXELS'] even if Figma says percent.",
    "styles.unused": "The file response lists only styles some layer uses. With --previous the missing ones are "
                     "carried over (meta.restCarried). Without it they are absent and cannot even be named.",
    "styles.removed": "A deleted style looks the same as an unused one, so with --previous it is carried over too. "
                      "Removals must be checked in Figma.",
    "styles.text.values": "Style definitions are not in the response. Values come from the layers that use the "
                          "style (meta.restInferred), or from the variable all of them bind. A change that every "
                          "layer overrides cannot be seen, and an override or binding shared by all of them looks "
                          "like part of the style. Text runs inside a layer are not read.",
    "styles.text.binding": "Which variable a style binds is not written: the plugin reader does not write it.",
    "styles.order": "REST does not give the order of the styles panel. The previous order is kept, new styles "
                    "follow by kind and name.",
    "styles.id": "Rebuilt as 'S:<key>,' from the style key.",
    "styles.lineHeight.legacy": "An intrinsic line height other than 100% has no plugin equivalent. [null, null].",
}


class Denied(Exception):
    pass


class Failed(Exception):
    pass


# ---------------------------------------------------------------- transport
def figma_error(body):
    try:
        data = json.loads(body)
        return data.get("message") or data.get("err") or body[:300]
    except (ValueError, AttributeError):
        return body[:300]


def get(path, token):
    request = urllib.request.Request(API + path, headers={"X-Figma-Token": token})
    for attempt in range(MAX_RETRIES + 1):
        try:
            with urllib.request.urlopen(request, timeout=300) as response:
                return json.load(response)
        except urllib.error.HTTPError as e:
            if e.code == 429 and attempt < MAX_RETRIES:
                after = (e.headers or {}).get("Retry-After", "")
                wait = int(after) if after.isdigit() else 2 ** (attempt + 1)
                if wait <= MAX_WAIT:
                    time.sleep(wait)
                    continue
                raise Failed(f"HTTP 429: Figma asks to wait {wait} s, more than the {MAX_WAIT} s limit")
            message = figma_error(e.read().decode("utf-8", "replace"))
            if e.code == 403 and path.endswith("/variables/local"):
                raise Denied()
            raise Failed(f"HTTP {e.code}: {message}")
        except (urllib.error.URLError, OSError, ValueError) as e:
            raise Failed(f"could not read {path}: {getattr(e, 'reason', e)}")


def check(payload, what):
    """A saved error response is treated like the live one."""
    status = payload.get("status")
    if payload.get("error") or (isinstance(status, int) and status >= 400):
        if status == 403 and what == "variables":
            raise Denied()
        raise Failed(f"HTTP {status}: {payload.get('message') or payload.get('err')}")
    needed = "meta" if what == "variables" else "document"
    if needed not in payload:
        raise Failed(f"the {what} response has no '{needed}'")
    return payload


# ---------------------------------------------------------------- values, rounded the way the plugin does
def js_round(x):
    return math.floor(x + 0.5)


def num(x):
    """56.0 -> 56, as JSON written by JavaScript."""
    if isinstance(x, float) and x.is_integer():
        return int(x)
    return x


def hex_colour(c, a=1):
    h = "#" + "".join("%02X" % js_round(max(0, min(1, c[k])) * 255) for k in "rgb")
    return h if a >= 0.999 else h + "%02X" % js_round(a * 255)


# ---------------------------------------------------------------- variables
def is_number(x):
    return isinstance(x, (int, float)) and not isinstance(x, bool)


TYPES = {
    "COLOR": lambda x: isinstance(x, dict) and all(is_number(x.get(k)) for k in "rgb") and is_number(x.get("a", 1)),
    "FLOAT": is_number,
    "STRING": lambda x: isinstance(x, str),
    "BOOLEAN": lambda x: isinstance(x, bool),
}


def validate_variables(raw, col_by_id, known_ids):
    """Every mode of every variable has a value of its type, or an alias to a variable in the response."""
    bad = []
    for v in raw:
        c = col_by_id.get(v.get("variableCollectionId"))
        if not c:
            bad.append(f'{v["name"]}: unknown collection {v.get("variableCollectionId")}')
            continue
        for m in c["modes"]:
            x = (v.get("valuesByMode") or {}).get(m["modeId"])
            where = f'{v["name"]} [{c["name"]}, {m["name"]}]'
            if x is None:
                bad.append(f"{where}: no value")
            elif isinstance(x, dict) and x.get("type") == "VARIABLE_ALIAS":
                if x.get("id") not in known_ids:
                    bad.append(f'{where}: alias to unknown id {x.get("id")}')
            elif not TYPES.get(v.get("resolvedType"), lambda _: False)(x):
                bad.append(f'{where}: {json.dumps(x)[:60]} is not a {v.get("resolvedType")}')
    if bad:
        raise Failed(f"{len(bad)} invalid variable values:\n  " + "\n  ".join(bad))


def read_variables(payload):
    meta = payload["meta"]
    # REST also returns library variables in use, and deleted ones still referenced. The plugin reads neither.
    cols = [c for c in meta["variableCollections"].values() if not c.get("remote")]
    raw = [v for v in meta["variables"].values() if not v.get("remote") and not v.get("deletedButReferenced")]
    col_by_id = {c["id"]: c for c in cols}
    ids = {v["id"] for v in raw}
    validate_variables(raw, col_by_id, {v["id"] for v in meta["variables"].values()})
    var_name = {v["id"]: f'{v["name"]} · {col_by_id.get(v["variableCollectionId"], {}).get("name")}' for v in raw}

    collections_out = [{"id": c["id"], "name": c["name"], "modes": [m["name"] for m in c["modes"]],
                        "remote": False, "published": not c.get("hiddenFromPublishing"), "library": None}
                       for c in cols]
    variables = []
    for v in raw:
        c = col_by_id[v["variableCollectionId"]]
        values = {}
        for m in c["modes"]:
            x = v["valuesByMode"][m["modeId"]]
            if isinstance(x, dict) and x.get("type") == "VARIABLE_ALIAS":
                values[m["name"]] = {"alias": x["id"], "aliasName": var_name.get(x["id"]), "resolves": x["id"] in ids}
            elif isinstance(x, dict) and "r" in x:
                values[m["name"]] = {"value": hex_colour(x, x.get("a", 1))}
            elif is_number(x):
                values[m["name"]] = {"value": num(js_round(x * 1e4) / 1e4)}
            else:
                values[m["name"]] = {"value": x}
        variables.append({
            "id": v["id"], "name": v["name"], "collection": c["name"],
            "collectionId": v["variableCollectionId"], "type": v["resolvedType"], "remote": False, "deleted": False,
            "description": v.get("description") or "", "scopes": v.get("scopes", []),
            "codeSyntax": (v.get("codeSyntax") or {}).get("WEB") or None, "values": values,
        })
    aliases = [{"from": var_name[v["id"]], "mode": mode, "to": x["aliasName"], "resolves": x["resolves"]}
               for v in variables for mode, x in v["values"].items() if x.get("alias")]
    return collections_out, variables, aliases


def default_value(meta, vid, depth=0):
    """What a style bound to this variable shows: the value in the default mode, aliases followed."""
    v = meta["variables"].get(vid)
    c = v and meta["variableCollections"].get(v.get("variableCollectionId"))
    x = c and (v.get("valuesByMode") or {}).get(c.get("defaultModeId"))
    if isinstance(x, dict) and x.get("type") == "VARIABLE_ALIAS":
        return default_value(meta, x.get("id"), depth + 1) if depth < 12 else None
    return x


# ---------------------------------------------------------------- text layers
def segments(n):
    """One (style, fills) per distinct run of characters. More than one value is figma.mixed in the plugin."""
    base = n.get("style") or {}
    table = n.get("styleOverrideTable") or {}
    overrides = n.get("characterStyleOverrides") or []
    used = set(overrides)
    length = len(n.get("characters", "").encode("utf-16-le")) // 2
    if len(overrides) < length or not used:
        used.add(0)                       # the list is cut after the last override
    out = []
    for key in sorted(used):
        o = table.get(str(key), {})
        style = {**base, **o}
        style["textStyle"] = o.get("inheritTextStyleId") or (n.get("styles") or {}).get("text") or ""
        out.append((style, o.get("fills", n.get("fills"))))
    return out


def mixed(values):
    return any(v != values[0] for v in values[1:])


def js_trim(s):
    return re.sub(r"^[\s\ufeff]+|[\s\ufeff]+$", "", s)


def text_of(n, segs, text_style_name):
    t = js_trim(n.get("characters", ""))
    units = t.encode("utf-16-le")                       # JavaScript counts and cuts in UTF-16 units
    first = segs[0][0]
    ids = [s["textStyle"] for s, _ in segs]
    cases = [s.get("textCase") or "ORIGINAL" for s, _ in segs]
    return {
        "chars": units[:280].decode("utf-16-le", "ignore"),
        "style": "(several styles)" if mixed(ids) else text_style_name.get(ids[0]),
        "family": "(mixed)" if mixed([(s.get("fontFamily"), s.get("fontStyle")) for s, _ in segs]) else first.get("fontFamily"),
        "size": None if mixed([s.get("fontSize") for s, _ in segs]) else num(first.get("fontSize")),
        "typedUpper": len(units) // 2 > 3 and t == t.upper() and bool(re.search(r"[A-Za-z]", t)),
        "forcedCase": None if mixed(cases) or cases[0] == "ORIGINAL" else cases[0],
    }


# ---------------------------------------------------------------- styles
def text_values(style):
    unit = style.get("lineHeightUnit")
    if unit == "PIXELS":
        line = [num(style.get("lineHeightPx")), "PIXELS"]
    elif unit == "FONT_SIZE_%":
        line = [num(style.get("lineHeightPercentFontSize")), "PERCENT"]
    elif unit == "INTRINSIC_%" and close(style.get("lineHeightPercent", 100), 100, "PERCENT"):
        line = [None, "AUTO"]
    else:
        line = [None, None]
    spacing = style.get("letterSpacing")
    return {"family": style.get("fontFamily"), "weight": style.get("fontStyle"),
            "textWrapStyle": style.get("textWrapStyle", "AUTO"), "leadingTrim": style.get("leadingTrim", "NONE"),
            "size": num(style.get("fontSize")),
            "lineHeight": line,
            "letterSpacing": [None, None] if spacing is None else [num(spacing), "PIXELS"]}


def close(a, b, unit="PIXELS"):
    if is_number(a) and is_number(b):
        tolerance = PERCENT_TOLERANCE if unit == "PERCENT" else PIXEL_TOLERANCE
        return math.isclose(a, b, rel_tol=0, abs_tol=tolerance)
    return a == b


def pixels(pair, size):
    value, unit = pair
    if not is_number(value):
        return None
    if unit == "PIXELS":
        return value
    return value * size / 100 if unit == "PERCENT" and is_number(size) else None


def same_spacing(old, new, size):
    """[value, unit] pairs: equal as typed, or the same number of pixels at this font size."""
    if old[1] == new[1]:
        return close(old[0], new[0], old[1])
    a, b = pixels(old, size), pixels(new, size)
    return a is not None and b is not None and close(a, b)


def written(pair):
    """Drops float32 digits from a value that is new in the output. Smaller than the tolerances."""
    return [num(round(pair[0], 6)) if is_number(pair[0]) else pair[0], pair[1]]


def as_previous(seen, previous, evidence):
    """Where the value did not change, write it as the previous snapshot did. REST names the line height unit,
    so only float noise is taken from previous there. It has none for letter spacing, so the previous value is kept
    only if it gives the pixels seen on every layer. evidence: (font size, spacing in pixels) of each layer."""
    out = dict(seen, letterSpacing=written(seen["letterSpacing"]))
    if previous:
        old, new = previous["lineHeight"], seen["lineHeight"]
        if old[1] == new[1] and close(old[0], new[0], old[1]):
            out["lineHeight"] = old
        kept = previous["letterSpacing"]
        # Also at the definition's own size: a bound spacing may have no layer in the default mode.
        if (same_spacing(kept, seen["letterSpacing"], seen["size"])
                and all(close(pixels(kept, size), px) for size, px in evidence)):
            out["letterSpacing"] = kept
    return out


# text style field -> the names a layer's boundVariables may use for it
BINDINGS = {"family": ("fontFamily",), "weight": ("fontStyle",), "size": ("fontSize",),
            "lineHeight": ("lineHeight",), "letterSpacing": ("letterSpacing",)}


def layer_bindings(n):
    found = {}
    for source in (n.get("boundVariables") or {}, (n.get("style") or {}).get("boundVariables") or {}):
        for field, names in BINDINGS.items():
            for name in names:
                aliases = source.get(name) or []
                for a in aliases if isinstance(aliases, list) else [aliases]:
                    found.setdefault(field, set()).add(a.get("id"))
    return found


def shared_variable(layers, field):
    """The one variable every layer binds this field to, else None."""
    ids = [bound.get(field, set()) for _, bound in layers]
    return next(iter(ids[0])) if len(ids[0]) == 1 and all(i == ids[0] for i in ids) else None


def distinct(values):
    out = []
    for v in values:
        same = (lambda o: o[1] == v[1] and close(o[0], v[0], v[1])) if isinstance(v, list) else (lambda o: close(o, v))
        if not any(same(o) for o in out):
            out.append(v)
    return out


def spacing_at(layers, size):
    """[value, unit] of the letter spacing. Every layer must show one number of pixels, or one share of its own
    font size. A share seen at different sizes is a PERCENT. None if neither, or if it cannot be told which."""
    pairs = [(v["size"], v["letterSpacing"][0]) for v, _ in layers]
    if any(not is_number(s) or not s or not is_number(px) for s, px in pairs) or not is_number(size):
        return None
    first_size, first = pairs[0]
    if all(close(px, first) for _, px in pairs):
        one_size = all(close(s, first_size) for s, _ in pairs)
        return [first, "PIXELS"] if not one_size or close(first_size, size) or close(first, 0) else None
    big_size, big = max(pairs)
    share = big / big_size
    if all(close(px, share * s) for s, px in pairs):
        return [num(round(share * 100, 5)), "PERCENT"]   # 5 places: under the noise limit
    return None


def definition(layers, resolve):
    """layers: (values, bindings) of every layer using a style. Returns (values, problems)."""
    out, problems = {}, []
    for field in ("family", "weight", "textWrapStyle", "leadingTrim", "size", "lineHeight", "letterSpacing"):
        if field in ("textWrapStyle", "leadingTrim"):
            options = {v[field] for v, _ in layers}
            if len(options) == 1:
                out[field] = options.pop()
            else:
                problems.append(f"{field}: " + " | ".join(sorted(options)))
            continue
        vid = shared_variable(layers, field)
        seen = distinct([v[field] for v, _ in layers])
        if vid:
            x = resolve(vid)
            ok = isinstance(x, str) if field in ("family", "weight") else is_number(x)
            if not ok:
                problems.append(f"{field}: bound to {vid}, which has no usable value")
                continue
            if field in ("lineHeight", "letterSpacing"):
                out[field] = [num(round(x, 6)), "PIXELS"]
            else:
                out[field] = num(x)
        elif field == "letterSpacing":
            spacing = spacing_at(layers, out.get("size"))
            if spacing is None:
                pairs = sorted({f'{v["letterSpacing"][0]} at size {v["size"]}' for v, _ in layers})
                problems.append(f"{field}: " + " | ".join(pairs))
                continue
            out[field] = spacing
        elif len(seen) == 1:
            out[field] = seen[0]
        else:
            problems.append(f"{field}: " + " | ".join(str(v) for v in seen))
    return out, problems


def read_styles(style_map, samples, previous, resolve):
    """samples: style node id -> (values, bindings) of each layer using it. previous: its styles list, or []."""
    order = {"TEXT": 0, "FILL": 1, "EFFECT": 2}       # GRID styles are not read by the plugin reader either
    local = [(node_id, s) for node_id, s in style_map.items() if not s.get("remote") and s["styleType"] in order
             and not s["name"].startswith(".Review/")]
    local.sort(key=lambda x: (order[x[1]["styleType"]], x[1]["name"]))
    by_id = {p["id"]: p for p in previous}
    by_name = {(p["kind"], p["name"]): p for p in previous}
    taken = {f'S:{s["key"]},' for _, s in local}      # previous styles that are matched by id
    out, inferred, carried, problems, used = [], [], [], [], set()
    for node_id, s in local:
        item = {"id": f'S:{s["key"]},', "name": s["name"], "kind": s["styleType"]}
        old = by_id.get(item["id"])
        if not old:
            same_name = by_name.get((item["kind"], item["name"]))
            old = same_name if same_name and same_name["id"] not in taken else None
        if old:
            used.add(old["id"])
        if item["kind"] == "TEXT":
            if not samples.get(node_id):
                problems.append(f'{item["name"]}: used in the file, but no layer shows its values')
                continue
            values, wrong = definition(samples[node_id], resolve)
            if wrong:
                problems += [f'{item["name"]}: {w}' for w in wrong]
                continue
            # Older snapshots predate wrap and trim. Preserve their shape for default values only.
            for field, default in (("textWrapStyle", "AUTO"), ("leadingTrim", "NONE")):
                if field not in (old or {}) and values[field] == default:
                    values.pop(field)
            item.update(as_previous(values, old, [(v["size"], v["letterSpacing"][0]) for v, _ in samples[node_id]]))
            inferred.append(item["name"])
        out.append(item)
    if problems:
        names = {p.split(":")[0] for p in problems}
        raise Failed(f"{len(names)} text styles cannot be confirmed:\n  " + "\n  ".join(problems))
    for p in previous:
        if p["id"] not in used:
            out.append(dict(p))
            carried.append(p["name"])
    position = {p["id"]: i for i, p in enumerate(previous)}
    renamed = {f'S:{s["key"]},': position.get(by_name.get((s["styleType"], s["name"]), {}).get("id")) for _, s in local}

    def place(item):
        i = position.get(item["id"], renamed.get(item["id"]))
        return len(previous) if i is None else i

    out.sort(key=place)                               # stable: new styles keep the kind, name order
    return out, inferred, carried


# ---------------------------------------------------------------- components and layers
ART = re.compile(r"^(logo(?! strip)|icon/|ascendum logo|ascedum icon|\.avatar base)", re.I)
NODE_TYPES = {"REGULAR_POLYGON": "POLYGON"}          # REST name -> Plugin API name


def walk(node):
    """Every descendant, parents first, like findAll."""
    stack = list(reversed(node.get("children", [])))
    while stack:
        n = stack.pop()
        yield n
        stack.extend(reversed(n.get("children", [])))


def bound_ids(n, var_ids):
    found = set()

    def visit(o):
        if isinstance(o, dict):
            if o.get("type") == "VARIABLE_ALIAS" and o.get("id"):
                found.add(o["id"])
            o = list(o.values())
        if isinstance(o, list):
            for x in o:
                visit(x)

    visit(n.get("boundVariables"))
    for field in ("fills", "strokes", "effects"):
        for p in n.get(field) or []:
            visit(p.get("boundVariables"))
    return sorted(found & var_ids)


def variant_detail(v):
    bound = set()
    for t in walk(v):
        ref = (t.get("componentPropertyReferences") or {}).get("characters")
        if t["type"] == "TEXT" and ref:
            bound.add(ref.split("#")[0])
    timers = sum(1 for r in v.get("interactions") or [] if (r.get("trigger") or {}).get("type") == "AFTER_TIMEOUT")
    return {"name": v["name"], "textBound": sorted(bound), "timers": timers}


def props_of(n):
    out = []
    for key, d in (n.get("componentPropertyDefinitions") or {}).items():
        item = {"name": key.split("#")[0], "type": d["type"]}
        if d["type"] == "VARIANT":
            item["options"] = d.get("variantOptions")
        out.append(item)
    return out


def inherit_scaled_style(layer, node, index, text_names):
    """Infer only when instance geometry and independent style metrics agree."""
    parts = node["id"].split(";")
    if len(parts) < 2 or not parts[0].startswith("I"):
        return
    root, master = index.get(parts[0][1:]), index.get(parts[-1])
    if not root or not master or master["type"] != node["type"]:
        return
    base = index.get(root.get("componentId"))
    if not base:
        return
    # REST omits scaleFactor. Dimensions alone are ambiguous after a resize.
    def scaled(scale):
        if not scale or scale <= 0 or abs(scale - 1) < 1e-5:
            return False
        def agrees(a, b, keys):
            return any(b.get(k) and a.get(k) and abs(a[k] / b[k] - scale) < .0001 for k in keys)
        return (agrees(root.get("absoluteBoundingBox", {}), base.get("absoluteBoundingBox", {}), ("width", "height"))
                and agrees(root, base, ("strokeWeight", "paddingLeft", "paddingTop", "itemSpacing", "cornerRadius")))

    styles = master.get("styles") or {}
    if node["type"] == "TEXT" and not layer["text"]["style"] and styles.get("text") in text_names:
        a, b = node.get("style") or {}, master.get("style") or {}
        if not b.get("fontSize") or not layer["text"]["size"]:
            return
        k = layer["text"]["size"] / b["fontSize"]
        fields = ("fontFamily", "fontStyle", "fontWeight", "textCase", "leadingTrim", "textDecoration", "lineHeightUnit")
        if (scaled(k) and len(segments(node)) == 1 and len(segments(master)) == 1
                and all(a.get(key) == b.get(key) for key in fields)
                and all(abs(a.get(key, 0) - k * b.get(key, 0)) < .001 for key in ("lineHeightPx", "letterSpacing"))):
            layer["text"]["style"] = text_names[styles["text"]]
            layer["scaledFrom"] = master["id"]
    effects = node.get("effects") or []
    original = master.get("effects") or []
    if (len(effects) == len(original) == 1 and effects[0]["type"] == "DROP_SHADOW"
            and styles.get("effect") and not layer["effects"]["styled"] and base.get("strokeWeight")):
        k = root.get("strokeWeight", 0) / base["strokeWeight"]
        def shadow(effect, factor):
            result = dict(effect)
            for key in ("radius", "spread"):
                if key in result:
                    result[key] = round(result[key] * factor, 3)
            result["offset"] = {key: round(value * factor, 3) for key, value in effect["offset"].items()}
            return result
        if scaled(k) and shadow(original[0], k) == shadow(effects[0], 1):
            layer["effects"].update(styled=True, scaledFrom=master["id"])


def read_document(data, var_ids, previous_styles, resolve):
    component_meta, set_meta = data.get("components", {}), data.get("componentSets", {})
    style_map = data.get("styles", {})
    text_style_name = {k: s["name"] for k, s in style_map.items() if s["styleType"] == "TEXT" and not s.get("remote")}
    components, layers = [], []
    samples = collections.defaultdict(list)
    pages = data["document"]["children"]
    index = {n["id"]: n for page in pages for n in walk(page)}
    for page in pages:
        page_name = re.sub(r"^[\s\-—–↳]+|[\s\-—–↳]+$", "", page["name"])
        # node, parent type, nearest set name, innermost component name, inside artwork
        stack = [(n, "PAGE", None, None, False) for n in reversed(page.get("children", []))
                 if not (page.get("id") == "1407:736" and n["name"].startswith(("Before and now ·", "TEMP ·")))]
        while stack:
            n, parent, set_name, single, art = stack.pop()
            kind = NODE_TYPES.get(n["type"], n["type"])
            if kind == "COMPONENT_SET":
                set_name = set_name or n["name"]
            elif kind == "COMPONENT" and not single:
                single = n["name"]
            art = art or (kind not in ("FRAME", "GROUP") and bool(ART.search(n["name"])))

            if kind == "COMPONENT_SET":
                variants = [c for c in n.get("children", []) if c["type"] == "COMPONENT"]
                components.append({"id": n["id"], "name": n["name"], "page": page_name, "set": True,
                                   "variants": [c["name"] for c in variants], "properties": props_of(n),
                                   "description": set_meta.get(n["id"], {}).get("description") or "",
                                   "variantDetails": [variant_detail(c) for c in variants]})
            elif kind == "COMPONENT" and parent != "COMPONENT_SET":
                components.append({"id": n["id"], "name": n["name"], "page": page_name, "set": False,
                                   "variants": [], "properties": props_of(n),
                                   "description": component_meta.get(n["id"], {}).get("description") or ""})

            styles = n.get("styles") or {}
            segs = segments(n) if kind == "TEXT" else None
            layer = {"id": n["id"], "type": kind, "name": n["name"], "page": page_name,
                     "component": set_name or single, "isStyle": None, "vars": bound_ids(n, var_ids), "art": art}
            raw, bound, gradients = [], 0, 0
            if kind != "COMPONENT_SET":
                for field, keys in (("fills", ("fill", "fills")), ("strokes", ("stroke", "strokes"))):
                    paints = n.get(field)
                    if field == "fills" and segs and mixed([f for _, f in segs]):
                        continue
                    styled = any(styles.get(k) for k in keys)
                    for p in paints or []:
                        if p.get("visible") is False:
                            continue
                        if p["type"] == "SOLID":
                            if styled or (p.get("boundVariables") or {}).get("color"):
                                bound += 1
                            else:
                                raw.append(hex_colour(p["color"]))
                        elif p["type"].startswith("GRADIENT") and not styled:
                            gradients += 1
            layer["paints"] = {"bound": bound, "raw": raw, "rawGradients": gradients}
            if kind == "TEXT" and n.get("maxWidth") is not None:
                layer["maxWidth"] = n["maxWidth"]
            if segs:
                layer["text"] = text_of(n, segs, text_style_name)
                if styles.get("text") in text_style_name:
                    samples[styles["text"]].append((text_values(n.get("style") or {}), layer_bindings(n)))
            if n.get("effects"):
                layer["effects"] = {"count": len(n["effects"]), "styled": bool(styles.get("effect"))}
            if kind == "TEXT" or n.get("effects"):
                inherit_scaled_style(layer, n, index, text_style_name)
            layers.append(layer)

            stack.extend((c, kind, set_name, single, art) for c in reversed(n.get("children", [])))
    return components, layers, read_styles(style_map, samples, previous_styles, resolve), len(pages)


# ---------------------------------------------------------------- snapshot
def build(file_key, data, variables_payload, version_title, previous=None):
    collections_out, variables, aliases = read_variables(variables_payload)
    components, layers, (styles, inferred, carried), page_count = read_document(
        data, {v["id"] for v in variables}, previous["styles"] if previous else [],
        lambda vid: default_value(variables_payload["meta"], vid))
    version = {"id": data.get("version"), "title": version_title, "savedAt": data.get("lastModified"),
               "status": "saved" if version_title else "unsaved"}
    now = datetime.datetime.now(datetime.timezone.utc).isoformat(timespec="milliseconds").replace("+00:00", "Z")
    return {
        "meta": {"schema": "ds-snapshot/1", "reader": "Figma REST API", "sourceFile": data.get("name"),
                 "sourceSha256": file_key, "generatedAt": now, "nodes": len(layers), "pages": page_count,
                 "fileKey": file_key, "figmaVersion": version, "aliasCount": len(aliases),
                 "restInferred": inferred, "restCarried": carried},
        "collections": collections_out, "variables": variables, "aliases": aliases, "styles": styles,
        "components": components, "layers": layers,
    }


def write_atomic(path, snapshot):
    fd, tmp = tempfile.mkstemp(dir=os.path.dirname(os.path.abspath(path)), prefix=".snapshot-", suffix=".tmp")
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as f:
            json.dump(snapshot, f, ensure_ascii=False, separators=(",", ":"))
        os.replace(tmp, path)
    finally:
        if os.path.exists(tmp):
            os.remove(tmp)


def load(path):
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def main(argv=None):
    parser = argparse.ArgumentParser(description="ds-snapshot/1 from the Figma REST API")
    parser.add_argument("file_key")
    parser.add_argument("out")
    parser.add_argument("--file-json", help="saved response of GET /v1/files/:key")
    parser.add_argument("--variables-json", help="saved response of GET /v1/files/:key/variables/local")
    parser.add_argument("--version-title")
    parser.add_argument("--previous", help="the snapshot now in Git, to keep what REST cannot send")
    args = parser.parse_args(argv)
    if bool(args.file_json) != bool(args.variables_json):
        parser.error("offline mode needs both --file-json and --variables-json")
    try:
        previous = load(args.previous) if args.previous else None
        # Variables first: if the plan does not allow them, stop before downloading the whole file.
        if args.variables_json:
            variables = check(load(args.variables_json), "variables")
            data = check(load(args.file_json), "file")
        else:
            token = os.environ.get("FIGMA_TOKEN")
            if not token:
                raise Failed("FIGMA_TOKEN is not set")
            key = urllib.request.quote(args.file_key, safe="")
            variables = check(get(f"/files/{key}/variables/local", token), "variables")
            data = check(get(f"/files/{key}", token), "file")
        snapshot = build(args.file_key, data, variables, args.version_title, previous)
        write_atomic(args.out, snapshot)
    except Denied:
        print(DENIED, file=sys.stderr)
        return 3
    except (Failed, OSError, ValueError, KeyError) as e:
        print(f"snapshot failed: {type(e).__name__}: {e}", file=sys.stderr)
        return 2
    m = snapshot["meta"]
    print(f'{len(snapshot["variables"])} variables, {len(snapshot["styles"])} styles, '
          f'{len(snapshot["components"])} components, {m["nodes"]} layers, Figma version '
          f'{m["figmaVersion"]["id"]} -> {args.out}')
    if m["restCarried"]:
        print("carried over from --previous: " + ", ".join(m["restCarried"]))
    return 0


if __name__ == "__main__":
    sys.exit(main())
