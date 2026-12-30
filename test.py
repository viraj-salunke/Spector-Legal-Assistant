import json
d = json.load(open("data\\processed\\chunks.json", encoding="utf-8"))
print(type(d).__name__, len(d))
print(json.dumps(d[0] if isinstance(d, list) else list(d.items())[0],
                 indent=2, ensure_ascii=False)[:800])