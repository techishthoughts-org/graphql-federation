#!/usr/bin/env python3

import pathlib
import re
import urllib.parse


def main() -> int:
    root = pathlib.Path(__file__).resolve().parents[1]
    files = [
        p
        for p in root.rglob("*.md")
        if ".git" not in p.parts and "node_modules" not in p.parts
    ]

    pattern = re.compile(r"\[[^\]]+\]\(([^)]+)\)")
    errors: list[tuple[str, str]] = []

    for file_path in files:
        text = file_path.read_text(encoding="utf-8")
        for match in pattern.finditer(text):
            link = match.group(1).strip().split()[0].strip("<>")
            if link.startswith(("http://", "https://", "mailto:", "#")):
                continue

            parsed_path = urllib.parse.urlparse(link).path
            if not parsed_path:
                continue

            target = (file_path.parent / parsed_path).resolve()
            if root not in [target, *target.parents]:
                continue
            if not target.exists():
                errors.append((str(file_path.relative_to(root)), link))

    if errors:
        print("Broken local markdown links:")
        for source, link in errors:
            print(f"{source} -> {link}")
        return 1

    print("No broken local markdown links found.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
