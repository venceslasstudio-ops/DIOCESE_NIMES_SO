import os, base64, json, sys

base = "/Users/samy/Développement/DIOCESE_NIMES_SO_PLATEFORME"

# Read manifest from stdin
manifest = json.load(sys.stdin)

for item in manifest:
    rel_path = item["path"]
    content = base64.b64decode(item["b64"]).decode("utf-8")
    full_path = os.path.join(base, rel_path)
    os.makedirs(os.path.dirname(full_path), exist_ok=True)
    with open(full_path, "w") as f:
        f.write(content)
    print(f"OK  {rel_path}")

print("Done!")