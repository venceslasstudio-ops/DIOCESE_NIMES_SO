import os

base = "/Users/samy/Développement/DIOCESE_NIMES_SO_PLATEFORME"
S = chr(39)
D = chr(34)
N = chr(10)

def w(path, lines):
    full = os.path.join(base, path)
    os.makedirs(os.path.dirname(full), exist_ok=True)
    with open(full, "w") as f:
        f.write(N.join(lines))
    print("OK " + path)

# search-snippet.tsx
w("components/search/search-snippet.tsx", [
    "import { renderHighlightedSnippet } from " + D + "@/lib/search/highlight-renderer" + D,
    "",
    "interface SearchSnippetProps {",
    "  html: string",
    "}",
    "",
    "export function SearchSnippet({ html }: SearchSnippetProps) {",
    "  return <>{renderHighlightedSnippet(html)}</>",
    "}",
])

print("Done")
