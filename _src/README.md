# Site source

The HTML pages in this repository are generated. Edit the files here, then rebuild. Don't edit the generated pages directly: the next build overwrites them.

| File | What it holds |
|---|---|
| `build.py` | Shared `<head>`, header, footer, navigation, the Passfolio bar, the "On this page" list, and the `PAGES` list (output path, body file, title, description) |
| `pages/*.html` | The body of each page |
| `palette.py` | Prints the card colours in `site.css`, from the same formula as the Palette cards in the Passfolio app |
| `check.js` | Layout check (Playwright) |
| `../assets/site.css` | The shared stylesheet. It isn't generated; edit it in place, then rebuild: the pages link it with a version taken from its contents. |

## Rebuild

```sh
python3 _src/build.py
```

This writes every page into the repository root: `index.html`, `apps/`, `passfolio/…`, `privacy/`, `terms/` and `404.html`. To add a page, write its body in `pages/`, add an entry to `PAGES`, and add its URL to `../sitemap.xml`.

## Check

```sh
python3 -m http.server 8765 &        # from the repository root
node _src/check.js /tmp/shots        # prints "no errors" when every page passes
```

`check.js` needs Node and Playwright with Chromium. It checks every page at 390 px and 1280 px, in light and dark mode, for horizontal overflow, failed requests and console errors. If you pass a directory, it also saves full-page screenshots there.

## Passfolio images

`../assets/passfolio/` holds real app assets, not mock-ups. Replace them when the app changes:

- `icon.png` is the app icon as Xcode builds it (`Passfolio76x76@2x~ipad.png` in `Passfolio.app`). It is a full square; the stylesheet rounds the corners.
- `iphone-palette-*.webp` and `ipad-palette-*.webp` are simulator captures of the Palette cards in Light and Dark; the page shows the one that matches the visitor's appearance. Palette is part of Passfolio Pro, so the caption says so. `watch-416.webp` is a capture of the watch app, which has one card style. How to retake them is in the app repository's `docs/marketing/app-store/README.md`. The accounts and brands in them are made up.

## Rules for the site
- No third-party requests in the source, and one script: `../assets/glass.js`, which draws the home page's colour blocks (`.stack`) and the small pieces on the section rules (`.shelf`, listed in `SHELVES` in `build.py`) as liquid glass (WebGL 2, no library), and moves the light on coloured cards with the pointer. It reads shapes and colours from the page, stands still under Reduce Motion, and leaves the plain pieces in place where it can't run. Cloudflare, which delivers the site, adds its Web Analytics script and its email-protection script; the Website Privacy Policy (`pages/site-privacy.html`) says so. Update that page before adding anything else.
- Keep the Passfolio URLs unchanged: `/passfolio/privacy/` and `/passfolio/support/` are used in App Store Connect.
- Keep the copy restrained and factual.

## Company logo

The Jemo icon is a white symbol on a black rounded square. `../favicon.svg` is the master; `../favicon.ico`, `../apple-touch-icon.png`, `../assets/favicon-*.png` and `../assets/icon-*.png` are exports of it (the pages link them with `?v=` + `ICON_V` from `build.py`; bump it, and the two icon entries in `../site.webmanifest`, whenever the icon changes, or browsers keep the old one for hours; the 16 px one uses a slightly larger symbol, and the Apple touch icon is a full square). `../assets/brand/` holds the logo with its wordmark and the bare symbol, in black and in white. It is a different thing from the Passfolio app icon in `../assets/passfolio/`.
