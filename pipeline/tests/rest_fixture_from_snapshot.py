"""rest_fixture_from_snapshot.py <ds-snapshot.json> <out.json>

Builds what GET /v1/files/:key/variables/local would answer, from a snapshot taken by the plugin reader,
so the variables path of 01e_snapshot_rest.py can be tested without the Enterprise plan.
The shape follows Figma's documentation. It has not been compared with a live response.
"""
import json
import sys


def colour(h):
    h = h.lstrip("#")
    r, g, b = (int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))
    return {"r": r, "g": g, "b": b, "a": int(h[6:8], 16) / 255 if len(h) == 8 else 1.0}


def payload(snapshot):
    cols, mode_ids = {}, {}
    for c in snapshot["collections"]:
        modes = [{"modeId": f'{c["id"]}/mode/{i}', "name": name} for i, name in enumerate(c["modes"])]
        mode_ids[c["id"]] = {m["name"]: m["modeId"] for m in modes}
        cols[c["id"]] = {"id": c["id"], "name": c["name"], "key": "key-" + c["id"], "modes": modes,
                         "defaultModeId": modes[0]["modeId"], "remote": c["remote"],
                         "hiddenFromPublishing": not c["published"],
                         "variableIds": [v["id"] for v in snapshot["variables"] if v["collectionId"] == c["id"]]}
    variables = {}
    for v in snapshot["variables"]:
        values = {}
        for mode, x in v["values"].items():
            if "alias" in x:
                value = {"type": "VARIABLE_ALIAS", "id": x["alias"]}
            elif v["type"] == "COLOR" and isinstance(x["value"], str):
                value = colour(x["value"])
            else:
                value = x["value"]
            values[mode_ids[v["collectionId"]][mode]] = value
        variables[v["id"]] = {
            "id": v["id"], "name": v["name"], "key": "key-" + v["id"], "variableCollectionId": v["collectionId"],
            "resolvedType": v["type"], "valuesByMode": values, "remote": v["remote"],
            "description": v["description"], "hiddenFromPublishing": False, "scopes": v["scopes"],
            "codeSyntax": {"WEB": v["codeSyntax"]} if v["codeSyntax"] else {},
        }
    return {"status": 200, "error": False, "meta": {"variables": variables, "variableCollections": cols}}


if __name__ == "__main__":
    with open(sys.argv[1], encoding="utf-8") as f:
        data = payload(json.load(f))
    with open(sys.argv[2], "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False)
    print(f'{len(data["meta"]["variables"])} variables -> {sys.argv[2]}')
