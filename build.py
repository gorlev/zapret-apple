#!/usr/bin/env python3
"""Builds the website from site/ into build/site, one page per language.

Usage: ./build.py [address of the published site]
Stops when a language lacks a text that the page uses, or has one it does not.
"""
import html
import json
import re
import shutil
import sys
from pathlib import Path

root = Path(__file__).resolve().parent
src, out = root / "site", root / "build" / "site"
base = (sys.argv[1] if len(sys.argv) > 1 and sys.argv[1] else "https://gorlev.github.io/zapret-apple").rstrip("/") + "/"
template = (src / "template.html").read_text()
# The apps' built-in strategies, with the options tpws runs with (Presets.swift in both apps).
presets = json.loads((src / "strategies.json").read_text())
used = set(re.findall(r"{{(\w+)}}", template))
computed = {"base", "root", "canonical", "other_href"}
rich = re.compile(r"</?a\b")

shutil.rmtree(out, ignore_errors=True)
shutil.copytree(src, out, ignore=shutil.ignore_patterns("template.html", "strategies.json", "strings", ".DS_Store"))

for file in sorted((src / "strings").glob("*.json")):
    texts = json.loads(file.read_text())
    missing, extra = used - computed - set(texts), set(texts) - used
    if missing or extra:
        sys.exit(f"{file.name}: missing {sorted(missing)}, unused {sorted(extra)}")
    english = texts["lang"] == "en"
    folder = "" if english else texts["lang"] + "/"
    if [s[0] for s in texts["strategies"]] != list(presets):
        sys.exit(f"{file.name}: the strategies differ from strategies.json")
    texts["strategies"] = "\n".join(
        f'        <label><input type="radio" name="way" value="{key}" data-text="{html.escape(text)}" '
        f'data-flags="{html.escape(presets[key])}"><span>{html.escape(name)}</span></label>'
        for key, name, text in texts["strategies"])
    values = {key: text if key == "strategies" or rich.search(text) else html.escape(text) for key, text in texts.items()}
    values |= {"base": base, "canonical": base + folder, "root": "" if english else "../",
               "other_href": "tr/" if english else "../"}
    page = out / folder / "index.html"
    page.parent.mkdir(exist_ok=True)
    # "Wi-Fi" stays on one line.
    values = {key: text if key == "description" else text.replace("Wi-Fi", "Wi\u2011Fi") for key, text in values.items()}
    page.write_text(re.sub(r"{{(\w+)}}", lambda m: values[m[1]], template))

(out / "robots.txt").write_text(f"User-agent: *\nAllow: /\nSitemap: {base}sitemap.xml\n")
(out / "sitemap.xml").write_text(
    '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'
    f"<url><loc>{base}</loc></url><url><loc>{base}tr/</loc></url></urlset>\n")
print(f"Built {out.relative_to(root)} for {base}")
