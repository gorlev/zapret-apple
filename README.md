# The Zapret website

The website of **[ZapretMac](https://github.com/gorlev/ZapretMac)** and **[Zapret for iOS](https://github.com/gorlev/Zapret-iOS)**, two free apps that open the sites a network blocks: **[gorlev.github.io/zapret-apple](https://gorlev.github.io/zapret-apple/)**

Problems with an app belong in that app's repository. Problems with the website belong here.

## Work on it

There is nothing to install besides Python 3.

```bash
./build.py
python3 -m http.server 4178 --directory build/site
```

- `site/template.html`, `style.css`, `main.js`: the page. `main.js` draws the wall of letters on a canvas.
- `site/strings/`: one file per language, named by its code. A new file is enough to add a language: the menu, the links for search engines, and the choice by browser language follow from it. The build stops when a text is missing.
  - `sites` are the names that run into the wall. Pick well-known ones that networks block where the language is spoken; the first is also the example in the text field.
- `site/img/<code>/`: the pictures of the apps in that language, for light and dark mode.
- `site/img/og-<code>.png`: the 1200 × 630 picture that link previews show, one per language.
- `site/strategies.json`: the apps' built-in strategies and their `tpws` options. Keep it the same as `Presets.swift` in the apps.

Every push to `main` publishes the website.

## License

[MIT](LICENSE). The typeface is [Sofia Sans](https://github.com/lettersoup/Sofia-Sans), under the [SIL Open Font License](site/fonts/OFL.txt). The bypass itself is the work of [zapret](https://github.com/bol-van/zapret) by bol-van.
