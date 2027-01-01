"""test_snapshot_rest.py: tests for pipeline/01e_snapshot_rest.py. No network, no token. Exit 0 pass, 1 fail.

Usage: python3 pipeline/tests/test_snapshot_rest.py
Tests c and d need a saved GET /v1/files/:key response, which is not in the repo. Default:
../rest-fixture/file-<version>.json next to the repo, or set FIGMA_FILE_JSON. Without it they are skipped.
Everything is written to a temporary folder, never to build/.
"""
import contextlib
import email.message
import importlib.util
import io
import json
import os
import subprocess
import sys
import tempfile
import urllib.error
import urllib.request

sys.dont_write_bytecode = True
TESTS = os.path.dirname(os.path.abspath(__file__))
PIPE = os.path.dirname(TESTS)
REPO = os.path.dirname(PIPE)
READER = os.path.join(PIPE, "01e_snapshot_rest.py")
FILE_JSON = os.environ.get("FIGMA_FILE_JSON")
SNAPSHOT = os.path.join(REPO, "build", "ds-snapshot.json")

sys.path.insert(0, TESTS)
import rest_fixture_from_snapshot as fixture

spec = importlib.util.spec_from_file_location("snapshot_rest", READER)
reader = importlib.util.module_from_spec(spec)
spec.loader.exec_module(reader)

failures = []


def expect(ok, what):
    print(("  ok    " if ok else "  FAIL  ") + what)
    if not ok:
        failures.append(what)


def load(path):
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def save(path, data):
    with open(path, "w", encoding="utf-8") as f:
        json.dump(data, f)
    return path


def run(*args):
    return subprocess.run([sys.executable, "-B", *args], capture_output=True, text=True, cwd=REPO)


def round_trip(tmp, plugin):
    print("a) variables round trip")
    payload = fixture.payload(plugin)
    # One library variable and one deleted-but-referenced variable: the plugin reader sees neither.
    first = next(iter(payload["meta"]["variables"].values()))
    payload["meta"]["variables"]["VariableID:lib"] = dict(first, id="VariableID:lib", remote=True)
    payload["meta"]["variables"]["VariableID:gone"] = dict(first, id="VariableID:gone", deletedButReferenced=True)
    variables = save(os.path.join(tmp, "variables.json"), payload)
    stub = save(os.path.join(tmp, "empty-file.json"), {"name": "stub", "version": "1", "document": {"children": []}})
    out = os.path.join(tmp, "a.json")
    r = run(READER, "KEY", out, "--file-json", stub, "--variables-json", variables)
    expect(r.returncode == 0, f"exit 0 (got {r.returncode}) {r.stderr.strip()}")
    if r.returncode:
        return variables
    got = load(out)
    for key in ("collections", "variables", "aliases"):
        a, b = plugin[key], got[key]
        same = sum(x == y for x, y in zip(a, b))
        expect(a == b, f"{key}: {same} of {len(a)} identical, {len(b)} read")
    cells = sum(len(v["values"]) for v in got["variables"])
    print(f"        {cells} values per mode compared")
    return variables


class Response(io.BytesIO):
    def __enter__(self):
        return self

    def __exit__(self, *args):
        return False


def fake_http(answers, out):
    """Runs the online mode against canned answers. Nothing leaves the machine."""
    def urlopen(request, timeout=None):
        status, body, headers = answers.pop(0)
        if status == 200:
            return Response(json.dumps(body).encode())
        h = email.message.Message()
        for k, v in headers.items():
            h[k] = v
        raise urllib.error.HTTPError(request.full_url, status, "error", h, io.BytesIO(json.dumps(body).encode()))

    real_open, real_sleep, had = urllib.request.urlopen, reader.time.sleep, os.environ.get("FIGMA_TOKEN")
    waits, err = [], io.StringIO()
    urllib.request.urlopen, reader.time.sleep = urlopen, waits.append
    os.environ["FIGMA_TOKEN"] = "not-a-real-token"
    try:
        with contextlib.redirect_stderr(err), contextlib.redirect_stdout(err):
            code = reader.main(["KEY", out])
    finally:
        urllib.request.urlopen, reader.time.sleep = real_open, real_sleep
        if had is None:
            del os.environ["FIGMA_TOKEN"]
        else:
            os.environ["FIGMA_TOKEN"] = had
    return code, err.getvalue(), waits


def errors(tmp, variables):
    print("b) 403 and other errors")
    denied = {"status": 403, "error": True, "message": "This endpoint requires the file_variables:read scope"}
    body = save(os.path.join(tmp, "403.json"), denied)
    stub = os.path.join(tmp, "empty-file.json")
    out = os.path.join(tmp, "b.json")
    before = sorted(os.listdir(tmp))
    r = run(READER, "KEY", out, "--file-json", stub, "--variables-json", body)
    expect(r.returncode == 3, f"offline 403 exits 3 (got {r.returncode})")
    expect(r.stderr.strip() == reader.DENIED, "one clear line on stderr")
    expect(sorted(os.listdir(tmp)) == sorted(before + ["403.json"]) or not os.path.exists(out), "no file written")

    code, text, _ = fake_http([(403, denied, {})], out)
    expect(code == 3 and not os.path.exists(out), f"HTTP 403 on variables exits 3, no file (got {code})")
    expect("not-a-real-token" not in text, "the token is not printed")

    ok = load(variables)
    code, text, _ = fake_http([(200, ok, {}), (403, {"message": "No access to this file"}, {})], out)
    expect(code == 2 and "403" in text and "No access to this file" in text and not os.path.exists(out),
           f"HTTP 403 on the file exits 2 with Figma's message (got {code})")

    code, _, waits = fake_http([(429, {}, {"Retry-After": "7"}), (200, ok, {}), (200, load(stub), {})], out)
    expect(code == 0 and waits == [7], f"429 waits for Retry-After and goes on (exit {code}, waits {waits})")
    os.remove(out)

    code, _, waits = fake_http([(429, {}, {"Retry-After": "86400"})], out)
    expect(code == 2 and not waits and not os.path.exists(out), "a very long Retry-After fails instead of waiting")
    code, _, waits = fake_http([(429, {}, {"Retry-After": "1"})] * (reader.MAX_RETRIES + 1), out)
    expect(code == 2 and len(waits) == reader.MAX_RETRIES, f"gives up after {reader.MAX_RETRIES} retries")

    broken = save(os.path.join(tmp, "broken.json"), {"document": {"children": [{"name": "page", "children": [{"name": "no id"}]}]}})
    r = run(READER, "KEY", out, "--file-json", broken, "--variables-json", variables)
    expect(r.returncode == 2 and not os.path.exists(out) and not [f for f in os.listdir(tmp) if f.endswith(".tmp")],
           f"a broken payload exits 2 and leaves no partial file (got {r.returncode})")


# ---------------------------------------------------------------- synthetic file responses for the style rules
def layer_style(size, spacing, line=125.0, weight="Regular"):
    return {"fontFamily": "Barlow", "fontStyle": weight, "fontSize": size, "letterSpacing": spacing,
            "lineHeightUnit": "FONT_SIZE_%", "lineHeightPercentFontSize": line}


def bound(style, vid="V:size"):
    return dict(style, boundVariables={"fontSize": [{"type": "VARIABLE_ALIAS", "id": vid}]})


def size_variable():
    """font size 16 on Desktop (the default mode) through an alias, 14 on Mobile."""
    def var(vid, col, values):
        return {"id": vid, "name": vid, "variableCollectionId": col, "resolvedType": "FLOAT", "valuesByMode": values}

    def col(cid, modes):
        return {"id": cid, "name": cid, "defaultModeId": modes[0], "modes": [{"modeId": m, "name": m} for m in modes]}

    return {"meta": {
        "variables": {"V:size": var("V:size", "C:dim", {"d": {"type": "VARIABLE_ALIAS", "id": "V:16"}, "m": 14}),
                      "V:16": var("V:16", "C:prim", {"v": 16})},
        "variableCollections": {"C:dim": col("C:dim", ["d", "m"]), "C:prim": col("C:prim", ["v"])}}}


def file_response(styles):
    """styles: list of (name, key, kind, [layer styles])."""
    style_map, layers = {}, []
    for i, (name, key, kind, uses) in enumerate(styles):
        style_map[f"9:{i}"] = {"key": key, "name": name, "styleType": kind, "remote": False}
        for j, style in enumerate(uses):
            style = dict(style)
            binding = style.pop("boundVariables", {})
            layers.append({"id": f"1:{i}:{j}", "name": name, "type": "TEXT", "characters": "Aa", "boundVariables": binding,
                           "styles": {"text": f"9:{i}"}, "style": style})
    return {"name": "stub", "version": "1", "styles": style_map,
            "document": {"children": [{"name": "Page", "children": layers}]}}


def old_style(name, key, size=16, spacing=(-2, "PERCENT"), line=(125, "PERCENT")):
    return {"id": f"S:{key},", "name": name, "kind": "TEXT", "family": "Barlow", "weight": "Regular", "size": size,
            "lineHeight": list(line), "letterSpacing": list(spacing)}


def style_rules(tmp):
    print("e) text styles: disagreement, variables, unused, units")
    no_vars = save(os.path.join(tmp, "no-vars.json"), {"meta": {"variables": {}, "variableCollections": {}}})

    variable = save(os.path.join(tmp, "size-var.json"), size_variable())

    def read(name, styles, previous=None, variables=no_vars):
        source = save(os.path.join(tmp, name + ".file.json"), file_response(styles))
        out = os.path.join(tmp, name + ".json")
        args = [READER, "KEY", out, "--file-json", source, "--variables-json", variables]
        if previous is not None:
            args += ["--previous", save(os.path.join(tmp, name + ".previous.json"), {"styles": previous})]
        r = run(*args)
        return r, load(out) if os.path.exists(out) else None

    # The reviewer's case: the style went 16 -> 20, one layer keeps an override at 16, two show 20.
    stale = [("Body", "k1", "TEXT", [layer_style(16.0, -0.32), layer_style(20.0, -0.4), layer_style(20.0, -0.4)])]
    for name, previous in (("stale", None), ("stale-prev", [old_style("Body", "k1")])):
        r, got = read(name, stale, previous)
        expect(r.returncode == 2 and got is None and "Body: size: 16 | 20" in r.stderr,
               f"16/20/20 {'with' if previous else 'without'} --previous exits 2 with style, field, values "
               f"(got {r.returncode})")
    one_bound = [("Body", "k1", "TEXT", [bound(layer_style(16.0, -0.32)), layer_style(20.0, -0.4)])]
    r, got = read("one-bound", one_bound, [old_style("Body", "k1")], variable)
    expect(r.returncode == 2 and got is None, f"a binding on only some layers explains nothing (got {r.returncode})")

    modes = [("Body", "k1", "TEXT", [bound(layer_style(14.0, -0.28)), bound(layer_style(16.0, -0.32)),
                                     bound(layer_style(32.0, -0.64))])]
    r, got = read("modes", modes, [old_style("Body", "k1")], variable)
    expect(r.returncode == 0 and got["styles"] == [old_style("Body", "k1")],
           f"one shared variable: the default mode value, 16 (got {r.returncode}) {r.stderr.strip()[:200]}")
    r, got = read("modes-new", modes, None, variable)
    expect(got is not None and got["styles"][0]["size"] == 16
           and got["styles"][0]["letterSpacing"] == [-2, "PERCENT"],
           "without --previous: one share at different sizes is written as a percentage")
    mobile = [("Body", "k1", "TEXT", [bound(layer_style(14.0, -0.28))])]
    r, got = read("mobile", mobile, [old_style("Body", "k1")], variable)
    expect(r.returncode == 2 and got is None,
           f"only Mobile layers: spacing at 16 cannot be told (percent or pixels), exit 2 (got {r.returncode})")
    other = [("Body", "k1", "TEXT", [bound(layer_style(14.0, -0.28)), bound(layer_style(16.0, -0.5))])]
    r, got = read("spacing-differs", other, [old_style("Body", "k1")], variable)
    expect(r.returncode == 2 and "Body: letterSpacing:" in r.stderr,
           f"spacing that is neither one size in pixels nor one percentage exits 2 (got {r.returncode})")

    # -2% became a constant -0.32 px: equal at 16, not at 14.
    flat = [("Body", "k1", "TEXT", [bound(layer_style(14.0, -0.32)), bound(layer_style(16.0, -0.32))])]
    r, got = read("to-pixels", flat, [old_style("Body", "k1")], variable)
    spacing = got and got["styles"][0]["letterSpacing"]
    expect(spacing == [-0.32, "PIXELS"], f"-2% -> constant -0.32 px shows a change: {spacing}")
    r, got = read("to-percent", modes, [old_style("Body", "k1", spacing=(-0.32, "PIXELS"))], variable)
    spacing = got and got["styles"][0]["letterSpacing"]
    expect(spacing == [-2, "PERCENT"], f"constant -0.32 px -> -2% shows a change: {spacing}")

    def px_line(height):
        return dict(layer_style(16.0, -0.32), lineHeightUnit="PIXELS", lineHeightPx=height)

    r, got = read("line-small", [("Body", "k1", "TEXT", [px_line(20.01)])], [old_style("Body", "k1", line=(20, "PIXELS"))])
    line = got and got["styles"][0]["lineHeight"]
    expect(line == [20.01, "PIXELS"], f"line height 20 -> 20.01 px is a change: {line}")
    r, got = read("spacing-small", [("Body", "k1", "TEXT", [layer_style(16.0, 0.168)])],
                  [old_style("Body", "k1", spacing=(1, "PERCENT"))])
    spacing = got and got["styles"][0]["letterSpacing"]
    expect(spacing == [0.168, "PIXELS"], f"spacing 1% -> 1.05% at 16 is a change: {spacing}")
    r, got = read("merge-small", [("Body", "k1", "TEXT", [px_line(20.0), px_line(20.01)])])
    expect(r.returncode == 2 and got is None and "lineHeight" in r.stderr,
           f"layers at 20 and 20.01 px are not merged (got {r.returncode})")
    old = old_style("Body", "k1", spacing=(1, "PERCENT"), line=(129.99999523162842, "PERCENT"))
    r, got = read("float32", [("Body", "k1", "TEXT", [layer_style(16.0, 0.1599999964237213, 130.0)])], [old])
    expect(got is not None and got["styles"] == [old], "float32 noise in line height and spacing is still equal")
    old = old_style("Body", "k1", line=(35.2, "PIXELS"), spacing=(-1.12, "PIXELS"))
    r, got = read("float32-px", [("Body", "k1", "TEXT", [dict(px_line(35.2000001), letterSpacing=-1.1200000047)])], [old])
    expect(got is not None and got["styles"] == [old], "float32 noise in pixel values is still equal")

    pixels_line = layer_style(16.0, -0.32)
    pixels_line.update(lineHeightUnit="PIXELS", lineHeightPx=20.0)
    r, got = read("line-unit", [("Body", "k1", "TEXT", [pixels_line])], [old_style("Body", "k1")])
    expect(got is not None and got["styles"][0]["lineHeight"] == [20, "PIXELS"],
           f"125% -> 20px shows the new unit: {got and got['styles'][0]['lineHeight']}")
    r, got = read("noise", [("Body", "k1", "TEXT", [layer_style(16.0, -0.32, 130.0)])],
                  [old_style("Body", "k1", line=(129.99999523162842, "PERCENT"))])
    expect(got is not None and got["styles"][0]["lineHeight"] == [129.99999523162842, "PERCENT"],
           "same unit: float noise is not a change")

    r, got = read("changed", [("Body", "k1", "TEXT", [layer_style(18.0, -0.36, 140.0)])], [old_style("Body", "k1")])
    style = got["styles"][0] if got else {}
    expect(style.get("size") == 18 and style.get("lineHeight") == [140, "PERCENT"]
           and style.get("letterSpacing") == [-2, "PERCENT"],
           f"a real change is written, the unchanged -2% stays: {style.get('size')} {style.get('lineHeight')}")
    r, got = read("spacing", [("Body", "k1", "TEXT", [layer_style(16.0, -0.5)])], [old_style("Body", "k1")])
    expect(got is not None and got["styles"][0]["letterSpacing"] == [-0.5, "PIXELS"], "a changed spacing is written")

    old = [old_style("Body", "k1"), old_style("Unused", "k2", 12), {"id": "S:k3,", "name": "Shadow", "kind": "EFFECT"}]
    r, got = read("unused", [("Body", "k1", "TEXT", [layer_style(16.0, -0.32)])], old)
    expect(got is not None and got["styles"] == old and got["meta"]["restCarried"] == ["Unused", "Shadow"],
           "styles absent from the response are carried over unchanged and listed")
    empty = [("Unused", "k2", "TEXT", [])]
    r, got = read("nolayers", empty)
    expect(r.returncode == 2 and got is None and "Unused" in r.stderr,
           f"a listed style no layer shows exits 2 without --previous (got {r.returncode})")
    r, got = read("nolayers2", empty, [old_style("Unused", "k2", 12)])
    expect(r.returncode == 2 and got is None, f"and with it: listed means used, so it is not carried (got {r.returncode})")


def missing_value(tmp, plugin):
    print("f) invalid variables")
    stub = os.path.join(tmp, "empty-file.json")

    def refused(what, change):
        payload = fixture.payload(plugin)
        v = next(x for x in payload["meta"]["variables"].values() if len(x["valuesByMode"]) > 1)
        change(v, next(iter(v["valuesByMode"])))
        source = save(os.path.join(tmp, "bad-vars.json"), payload)
        out = os.path.join(tmp, "f.json")
        r = run(READER, "KEY", out, "--file-json", stub, "--variables-json", source)
        expect(r.returncode == 2 and not os.path.exists(out) and v["name"] in r.stderr,
               f"{what} exits 2 and writes nothing (got {r.returncode})")

    refused("a missing mode value", lambda v, m: v["valuesByMode"].pop(m))
    refused("a value of the wrong type", lambda v, m: v["valuesByMode"].update({m: "text"}))
    refused("an alias to an unknown id",
            lambda v, m: v["valuesByMode"].update({m: {"type": "VARIABLE_ALIAS", "id": "VariableID:none"}}))
    refused("an unknown collection", lambda v, m: v.update(variableCollectionId="VariableCollectionId:none"))


def response_from_snapshot(plugin):
    """A file response that shows the plugin snapshot's styles the way REST would: pixels, rounded percentages."""
    styles = []
    for s in plugin["styles"]:
        uses = []
        if s["kind"] == "TEXT":
            spacing, unit = s["letterSpacing"]
            px = spacing * s["size"] / 100 if unit == "PERCENT" else spacing
            uses = [layer_style(float(s["size"]), px, round(s["lineHeight"][0], 2), s["weight"])]
            uses[0]["fontFamily"] = s["family"]
            for field in ("textWrapStyle", "leadingTrim"):
                if field in s:
                    uses[0][field] = s[field]
        styles.append((s["name"], s["id"][2:-1], s["kind"], uses))
    return file_response(styles)


def no_noise(tmp, plugin, snapshot, label):
    rest = load(snapshot)
    same = json.dumps(rest["styles"]) == json.dumps(plugin["styles"])
    expect(same, f"{label}: styles section byte-identical to --previous ({len(rest['styles'])} styles)")
    out = os.path.join(tmp, "changes-" + label.replace(" ", "-"))
    os.makedirs(out)
    r = run(os.path.join(PIPE, "06_changes.py"), SNAPSHOT, snapshot, out)
    changed = load(os.path.join(out, "changes.json"))["styles"]["changed"] if r.returncode == 0 else None
    expect(changed == [], f"{label}: 06_changes reports {None if changed is None else len(changed)} changed text styles")


def synthetic_noise(tmp, plugin):
    print("g) no noise against --previous")
    source = save(os.path.join(tmp, "like-plugin.json"), response_from_snapshot(plugin))
    out = os.path.join(tmp, "g.json")
    r = run(READER, "KEY", out, "--file-json", source, "--variables-json", os.path.join(tmp, "variables.json"),
            "--previous", SNAPSHOT)
    expect(r.returncode == 0, f"exit 0 (got {r.returncode}) {r.stderr.strip()[:300]}")
    if not r.returncode:
        no_noise(tmp, plugin, out, "synthetic response")


def against_plugin(rest, plugin):
    print("c) components and styles against the plugin snapshot")
    a = {c["id"]: c for c in plugin["components"]}
    b = {c["id"]: c for c in rest["components"]}
    both = a.keys() & b.keys()
    for field in ("name", "page", "set", "variants", "description", "properties", "variantDetails"):
        def value(c):
            if field == "properties":   # names, types and options; the order is not part of the contract
                return sorted((p["name"], p["type"], p.get("options") or []) for p in c[field])
            return c.get(field)
        bad = [a[i]["name"] for i in both if value(a[i]) != value(b[i])]
        expect(not bad, f"components.{field}: {len(both) - len(bad)} of {len(both)} equal {bad[:5]}")
    expect(a.keys() == b.keys(), "component sets and standalone components have the same ids")
    print(f"        {sum(len(a[i]['properties']) for i in both)} properties compared; only in plugin: "
          f"{[a[i]['name'] for i in a.keys() - b.keys()]}; only in REST: {[b[i]['name'] for i in b.keys() - a.keys()]}")

    a = {(s["kind"], s["name"]): s for s in plugin["styles"]}
    b = {(s["kind"], s["name"]): s for s in rest["styles"]}
    both = a.keys() & b.keys()
    bad = [k for k in both if a[k]["id"] != b[k]["id"]]
    expect(a.keys() == b.keys(), "the public style inventory is identical")
    expect(both and not bad, f"styles: {len(both)} in both, ids differ on {bad}")
    print(f"        only in plugin: {sorted(a.keys() - b.keys())}; only in REST: {sorted(b.keys() - a.keys())}")
    print("        grid styles: neither reader writes them, nothing to compare")

    texts = [k for k in both if k[0] == "TEXT"]
    bad = []
    for k in texts:
        x, y = a[k], b[k]
        bad += [f"{k[1]}.{f}: {x[f]} / {y[f]}" for f in ("family", "weight", "size", "lineHeight", "letterSpacing")
                if x[f] != y[f]]
    expect(not bad, f"text style values: {len(texts)} compared, contradictions {bad}")
    a = {layer["id"]: layer for layer in plugin["layers"]}
    b = {layer["id"]: layer for layer in rest["layers"]}
    both = a.keys() & b.keys()
    diff = [i for i in both if a[i] != b[i]]
    expect(bool(both) and not diff and not b.keys() - a.keys(),
           "all layers in the requested REST scope match the plugin")
    print(f"        layers (report only): {len(both)} in both, {len(both) - len(diff)} identical, "
          f"{len(a.keys() - b.keys())} only in plugin, {len(b.keys() - a.keys())} only in REST")
    for i in diff[:10]:
        fields = {f: (a[i].get(f), b[i].get(f)) for f in set(a[i]) | set(b[i]) if a[i].get(f) != b[i].get(f)}
        print(f"        {i} {a[i]['name']}: {fields}")


def downstream(tmp, snapshot):
    print("d) 02_build and 04_catalogue on the REST snapshot")
    out = os.path.join(tmp, "build")
    os.makedirs(out)
    r = run(os.path.join(PIPE, "02_build.py"), snapshot, "governance", out)
    expect(r.returncode == 0, f"02_build exit 0 (got {r.returncode}) {r.stderr.strip()[-400:]}")
    print("        " + (r.stdout.splitlines() or ["no output"])[0])
    r = run(os.path.join(PIPE, "04_catalogue.py"), snapshot, out)
    expect(r.returncode == 0, f"04_catalogue exit 0 (got {r.returncode}) {r.stderr.strip()[-400:]}")
    print("        " + r.stdout.strip().split(" -> ")[0])


def main():
    plugin = load(SNAPSHOT)
    version = (plugin["meta"].get("figmaVersion") or {}).get("id")
    fixture_path = FILE_JSON or os.path.join(REPO, "..", "rest-fixture", f"file-{version}.json")
    with tempfile.TemporaryDirectory() as tmp:
        variables = round_trip(tmp, plugin)
        errors(tmp, variables)
        style_rules(tmp)
        missing_value(tmp, plugin)
        synthetic_noise(tmp, plugin)
        # Exercise the actual release gate without touching the working snapshot.
        broken = load(SNAPSHOT)
        roles = {v["name"]: v for v in broken["variables"] if v["collection"] == "Semantic"}
        roles["on-surface"]["values"]["Light"] = roles["surface"]["values"]["Light"]
        negative = save(os.path.join(tmp, "low-contrast.json"), broken)
        dest = os.path.join(tmp, "negative")
        os.makedirs(dest)
        trial = run(os.path.join(PIPE, "02_build.py"), negative, "governance", dest)
        issues = load(os.path.join(dest, "report.json"))["findings"]
        expect(trial.returncode == 1 and "GATE CLOSED" in trial.stdout and
               any(f["id"] == "contrast" and f["level"] == "block" and f["count"] for f in issues),
               "low contrast blocks the release")
        if not os.path.exists(fixture_path):
            if FILE_JSON:
                raise FileNotFoundError(FILE_JSON)
            print(f"c) d) g on the real response SKIPPED: no file response at {fixture_path} (set FIGMA_FILE_JSON)")
        else:
            saved = plugin["meta"].get("figmaVersion") or {}
            if saved.get("id") and load(fixture_path).get("version") != saved["id"]:
                print("FAIL  Capture the REST response for the same saved Figma version as the plugin snapshot.")
                return 1
            out = os.path.join(tmp, "rest.json")
            args = [READER, plugin["meta"]["fileKey"], out, "--file-json", fixture_path, "--variables-json", variables]
            print("c0) the real response without --previous")
            r = run(*args)
            expect(r.returncode == 0, f"exit 0 (got {r.returncode}) {r.stderr.strip()[:1500]}")
            if not r.returncode:
                want = {x["name"]: x for x in plugin["styles"] if x["kind"] == "TEXT"}
                got = [x for x in load(out)["styles"] if x["kind"] == "TEXT"]
                bad = [x["name"] for x in got if x["size"] != want[x["name"]]["size"]
                       or not reader.same_spacing(want[x["name"]]["letterSpacing"], x["letterSpacing"], x["size"])]
                expect(len(got) == len(want) and not bad,
                       f"sizes and spacing equal the plugin's on {len(got) - len(bad)} of {len(want)} text styles {bad}")
                os.remove(out)
            r = run(*args, "--previous", SNAPSHOT)
            expect(r.returncode == 0, f"reading the file response: exit 0 (got {r.returncode}) {r.stderr.strip()}")
            if not r.returncode:
                print("        " + r.stdout.strip().split(" -> ")[0])
                meta = load(out)["meta"]
                print(f"        inferred from layers: {len(meta['restInferred'])}; carried over: {meta['restCarried']}")
                no_noise(tmp, plugin, out, "real response")
                against_plugin(load(out), plugin)
                downstream(tmp, out)
    print(f"{len(failures)} failed" if failures else "all passed")
    return 1 if failures else 0


if __name__ == "__main__":
    sys.exit(main())
