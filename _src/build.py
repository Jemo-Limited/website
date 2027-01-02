#!/usr/bin/env python3
"""Writes the static pages of jemo.com.hk with a shared header and footer.
Run from anywhere: python3 _src/build.py  (writes into the repo root).
Page bodies live in _src/pages/*.html; see _src/README.md."""
import sys, os, re, hashlib

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = sys.argv[1] if len(sys.argv) > 1 else os.path.dirname(HERE)
YEAR = "2026"
# Bump when the company icon changes: browsers and the CDN keep icon files for hours, and a new address makes them fetch again.
ICON_V = "2"
# The stylesheet and script addresses change with their contents, for the same reason.
def version(name):
    return hashlib.sha256(open(os.path.join(os.path.dirname(HERE), "assets", name), "rb").read()).hexdigest()[:8]


CSS_V, JS_V = version("site.css"), version("glass.js")

HEAD = """<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{title}</title>
<meta name="description" content="{desc}">
<meta name="color-scheme" content="light dark">
<meta name="theme-color" content="#FFFFFF" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#0A0B0D" media="(prefers-color-scheme: dark)">
{canonical}<meta property="og:type" content="website">
<meta property="og:site_name" content="Jemo Limited">
<meta property="og:title" content="{ogtitle}">
<meta property="og:description" content="{desc}">
<meta property="og:image" content="https://jemo.com.hk/assets/icon-512.png?v={iconv}">
<link rel="icon" href="/favicon.ico?v={iconv}" sizes="any">
<link rel="icon" href="/favicon.svg?v={iconv}" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png?v={iconv}">
<link rel="manifest" href="/site.webmanifest?v={iconv}">
<link rel="stylesheet" href="/assets/site.css?v={cssv}">
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header class="site-header">
  <div class="wrap">
    <a class="brand" href="/" aria-label="Jemo Limited home"><img src="/favicon.svg?v={iconv}" alt="" width="28" height="28"><span>Jemo Limited</span></a>
    <nav class="site-nav" aria-label="Main">
{nav}
    </nav>
  </div>
</header>
{subnav}<main id="main">
"""

SUBNAV = """<div class="local-bar">
  <div class="wrap">
    <nav class="crumbs" aria-label="Breadcrumb">
      <ol>
        <li><a href="/apps/">Apps</a></li>
        <li><a href="/passfolio/"{crumb_current}>Passfolio</a></li>
      </ol>
    </nav>
    <nav class="local-nav" aria-label="Passfolio">
{links}
    </nav>
  </div>
</div>
"""

SUBLINKS = [("Overview", "/passfolio/"), ("Support", "/passfolio/support/"), ("Privacy", "/passfolio/privacy/")]

FOOT = """</main>
<footer class="site-footer">
  <div class="wrap">
    <div class="cols">
      <div class="about">
        <a class="brand" href="/"><img src="/favicon.svg?v={iconv}" alt="" width="28" height="28"><span>Jemo Limited</span></a>
        <p>An independent development lab in Hong Kong.</p>
      </div>
      <nav aria-labelledby="foot-apps">
        <h2 id="foot-apps">Apps</h2>
        <ul>
          <li><a href="/apps/">All apps</a></li>
          <li><a href="/passfolio/">Passfolio</a></li>
        </ul>
      </nav>
      <nav aria-labelledby="foot-passfolio">
        <h2 id="foot-passfolio">Passfolio</h2>
        <ul>
          <li><a href="/passfolio/support/">Support</a></li>
          <li><a href="/passfolio/privacy/">Privacy Policy</a></li>
          <li><a href="/passfolio/terms/">Terms of Use</a></li>
          <li><a href="/passfolio/acknowledgements/">Acknowledgements</a></li>
        </ul>
      </nav>
      <nav aria-labelledby="foot-company">
        <h2 id="foot-company">Company</h2>
        <ul>
          <li><a href="/#about">About</a></li>
          <li><a href="/#contact">Contact</a></li>
          <li><a href="/privacy/">Website Privacy</a></li>
          <li><a href="/terms/">Website Terms</a></li>
        </ul>
      </nav>
    </div>
    <div class="legal">
      <span>© {year} Jemo Limited. All rights reserved.</span>
      <span>A company registered in the Hong Kong SAR · <a href="mailto:hello@jemo.com.hk">hello@jemo.com.hk</a></span>
    </div>
  </div>
</footer>
<script defer src="/assets/glass.js?v={jsv}"></script>
</body>
</html>
"""

NAV = [("Apps", "/apps/"), ("About", "/#about"), ("Contact", "/#contact")]

PAGES = [
    # (output path, body file, <title>, description, Passfolio sub-navigation current path ("" = none current) or None, canonical path or None)
    # Passfolio pages sit under Apps: they get the Apps breadcrumb and Passfolio sub-navigation, and Apps is marked current in the main navigation.
    ("index.html", "home.html", "Jemo Limited — A craftsman in the AI era.",
     "Jemo Limited is an independent development lab in Hong Kong. Our first app is Passfolio, a two-factor authenticator.", None, "/"),
    ("apps/index.html", "apps.html", "Apps — Jemo Limited",
     "Apps made by Jemo Limited. Passfolio, a two-factor authenticator for iPhone, iPad and Apple Watch, is coming soon to the App Store.", None, "/apps/"),
    ("passfolio/index.html", "passfolio.html", "Passfolio — Two-factor codes that stay on your devices",
     "Passfolio is a two-factor authenticator for iPhone, iPad and Apple Watch that keeps one-time codes on your devices. No accounts, no servers, no tracking.", "/passfolio/", "/passfolio/"),
    ("passfolio/privacy/index.html", "passfolio-privacy.html", "Passfolio Privacy Policy — Jemo Limited",
     "How Passfolio, the two-factor authenticator for iPhone, iPad and Apple Watch, handles your data.", "/passfolio/privacy/", "/passfolio/privacy/"),
    ("passfolio/support/index.html", "passfolio-support.html", "Passfolio Support — Jemo Limited",
     "Help with Passfolio, the two-factor authenticator for iPhone, iPad and Apple Watch.", "/passfolio/support/", "/passfolio/support/"),
    ("passfolio/terms/index.html", "passfolio-terms.html", "Passfolio Terms of Use — Jemo Limited",
     "The terms that apply to Passfolio, the two-factor authenticator for iPhone, iPad and Apple Watch.", "", "/passfolio/terms/"),
    ("passfolio/acknowledgements/index.html", "passfolio-ack.html", "Passfolio Acknowledgements — Jemo Limited",
     "Open-source software used in Passfolio and its licences.", "", "/passfolio/acknowledgements/"),
    ("privacy/index.html", "site-privacy.html", "Website Privacy Policy — Jemo Limited",
     "How the jemo.com.hk website handles personal data.", None, "/privacy/"),
    ("terms/index.html", "site-terms.html", "Website Terms of Use — Jemo Limited",
     "Terms that apply to the jemo.com.hk website.", None, "/terms/"),
    ("404.html", "404.html", "Page not found — Jemo Limited",
     "This page could not be found.", None, None),
]

# Small glass pieces that stand on a section's rule: colour, left, width, height, corner radius (px) and tilt (degrees).
SHELVES = {
    1: [("sky", 26, 95, 31, 15, 0), ("coral", 100, 51, 56, 15, 9), ("amber", 138, 44, 44, 22, 0)],
    2: [("violet", 33, 51, 64, 17, -6), ("sky", 69, 54, 41, 14, 0), ("green", 113, 77, 26, 13, 0)],
    3: [("amber", 38, 67, 46, 15, 0), ("coral", 90, 41, 41, 20, 0), ("violet", 120, 56, 61, 17, 7)],
    4: [("green", 28, 49, 49, 24, 0), ("amber", 64, 41, 64, 14, -8), ("sky", 95, 92, 33, 15, 0)],
}


def shelf(n):
    bits = "".join(f'<span class="card c-{c}" style="left: {x}px; width: {w}px; height: {h}px; border-radius: {k}px; --r: {a}deg"></span>'
                   for c, x, w, h, k, a in SHELVES[n])
    return f'<div class="shelf" aria-hidden="true">{bits}</div>'


cur = ' aria-current="page"'


def toc(body):
    """Doc pages: build the "On this page" list from the h2 ids in the body."""
    heads = re.findall(r'<h2 id="([^"]+)">(.*?)</h2>', body)
    if len(heads) < 3:
        return ""
    items = "\n".join(f'    <li><a href="#{i}">{re.sub(r"^[0-9]+[.] ", "", t)}</a></li>' for i, t in heads)
    cls = "toc toc-long" if len(heads) >= 10 else "toc"
    return f'<nav class="{cls}" aria-labelledby="toc-heading">\n  <h2 id="toc-heading">On this page</h2>\n  <ol>\n{items}\n  </ol>\n</nav>'


for out, body, title, desc, sub, canon in PAGES:
    in_apps = sub is not None
    nav = []
    for t, h in NAV:
        state = ""
        if h == "/apps/" and out == "apps/index.html":
            state = cur
        elif h == "/apps/" and in_apps:
            state = ' aria-current="true"'
        nav.append(f'      <a href="{h}"{state}>{t}</a>')
    nav = "\n".join(nav)
    subnav = ""
    if in_apps:
        links = "\n".join(f'      <a href="{h}"{cur if h == sub else ""}>{t}</a>' for t, h in SUBLINKS)
        subnav = SUBNAV.format(links=links, crumb_current=cur if sub == "/passfolio/" else "")
    canonical = f'<link rel="canonical" href="https://jemo.com.hk{canon}">\n' if canon else '<meta name="robots" content="noindex">\n'
    ogtitle = title.split(" — ")[0] if out != "index.html" else "Jemo Limited"
    html = HEAD.format(iconv=ICON_V, cssv=CSS_V, title=title, desc=desc, nav=nav, canonical=canonical, ogtitle=ogtitle, subnav=subnav)
    page = open(os.path.join(HERE, "pages", body)).read().rstrip() + "\n"
    page = page.replace("<!--toc-->", toc(page))
    page = re.sub(r"<!--shelf (\d)-->", lambda m: shelf(int(m[1])), page)
    html += page
    html += FOOT.format(year=YEAR, iconv=ICON_V, jsv=JS_V)
    path = os.path.join(ROOT, out)
    os.makedirs(os.path.dirname(path) or ".", exist_ok=True)
    open(path, "w").write(html)
    print("wrote", out)
