// Layout check for every page: horizontal overflow, failed requests and console errors,
// at 390 px and 1280 px, light and dark. Serve the repo root on port 8765 first.
// Usage: node _src/check.js [screenshot-dir]   (screenshots only if a directory is given)
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const pages = ['/', '/apps/', '/passfolio/', '/passfolio/privacy/', '/passfolio/support/', '/passfolio/terms/', '/passfolio/acknowledgements/', '/privacy/', '/terms/', '/404.html'];
  const errs = [];
  for (const scheme of ['light', 'dark']) for (const w of [390, 1280]) {
    const ctx = await b.newContext({ viewport: { width: w, height: 900 }, colorScheme: scheme });
    const p = await ctx.newPage();
    p.on('response', r => { if (r.status() >= 400 && !r.url().endsWith('404.html')) errs.push(r.status() + ' ' + r.url()); });
    p.on('console', m => { if (m.type() === 'error') errs.push('console ' + m.text()); });
    for (const u of pages) {
      await p.goto('http://localhost:8765' + u);
      const o = await p.evaluate(() => {
        const sw = document.documentElement.scrollWidth, cw = document.documentElement.clientWidth;
        const wide = [...document.querySelectorAll('body *')].filter(e => e.getBoundingClientRect().right > cw + 1).map(e => e.tagName + '.' + e.className).slice(0, 5);
        return { sw, cw, wide };
      });
      if (o.sw > o.cw || o.wide.length) errs.push(`${scheme} ${w} ${u} overflow ${JSON.stringify(o)}`);
      const name = (u.replace(/\//g, '_') || 'root').replace(/^_|_$/g, '') || 'home';
      if (process.argv[2]) await p.screenshot({ path: `${process.argv[2]}/${name}-${w}-${scheme}.png`, fullPage: true });
    }
    await ctx.close();
  }
  console.log(errs.length ? errs.join('\n') : 'no errors');
  await b.close();
})();
