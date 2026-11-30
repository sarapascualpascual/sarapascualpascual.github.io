// Comprobación UX mínima para el sitio estático Curriculum (sin package.json).
// Uso: PW=<ruta a node_modules/playwright> node --test tests/ux.test.cjs (sin dependencias en el repo)
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require(process.env.PW || 'playwright');
const ROOT = process.env.CV_ROOT || path.resolve(__dirname, '..');
const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml' };
let server, base, browser;
before(async () => {
  server = http.createServer((req, res) => {
    const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname));
    const f = fs.existsSync(p) && fs.statSync(p).isDirectory() ? path.join(p, 'index.html') : p;
    if (!f.startsWith(ROOT) || !fs.existsSync(f)) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
  }).listen(0, '127.0.0.1');
  await new Promise(r => server.once('listening', r));
  base = `http://127.0.0.1:${server.address().port}/`;
  browser = await chromium.launch();
});
after(async () => { await browser?.close(); server?.close(); });
const SIZES = [[390, 844], [820, 1180], [1440, 900]];
async function open(w, h) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  await page.route(u => !u.href.startsWith(base), r => r.abort()); // offline: no terceros
  await page.goto(base, { waitUntil: 'load' });
  return { ctx, page };
}
for (const [w, h] of SIZES) {
  test(`${w}x${h}: sin scroll horizontal`, async () => {
    const { ctx, page } = await open(w, h);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await ctx.close();
  });
  test(`${w}x${h}: UX-02 todo input/select tiene <label> visible`, async () => {
    const { ctx, page } = await open(w, h);
    const bad = await page.evaluate(() => [...document.querySelectorAll('input:not([type=hidden]),select,textarea')]
      .filter(e => e.getClientRects().length).filter(e => !(e.labels?.[0]?.getClientRects().length)).map(e => e.id || e.className));
    assert.deepStrictEqual(bad, []);
    await ctx.close();
  });
  test(`${w}x${h}: UX-10 texto corrido <= 80 caracteres por línea`, async () => {
    const { ctx, page } = await open(w, h);
    const long = await page.evaluate(() => [...document.querySelectorAll('main p, main li')].filter(p => p.textContent.trim().length > 120 && p.getClientRects().length).map(p => {
      const cs = getComputedStyle(p), s = document.createElement('span'), t = p.textContent.trim().slice(0, 300);
      s.textContent = t; s.style.cssText = `font:${cs.font};letter-spacing:${cs.letterSpacing};position:absolute;white-space:nowrap;visibility:hidden`;
      document.body.append(s); const cpl = p.getBoundingClientRect().width / (s.getBoundingClientRect().width / t.length); s.remove();
      return { el: p.className || p.closest('[id]')?.id, cpl: Math.round(cpl) };
    }).filter(x => x.cpl > 80));
    assert.deepStrictEqual(long, []);
    await ctx.close();
  });
}
test('UX-08 estados vacíos con acción para empezar de nuevo', async () => {
  const { ctx, page } = await open(1440, 900);
  await page.fill('#search', 'zzzqqq');
  assert.ok(await page.locator('#empty-results').isVisible());
  assert.ok(await page.locator('#empty-results button, #empty-results a').count() > 0, 'vacío de credenciales sin botón');
  await page.fill('#search', ''); await page.fill('#skill-search', 'zzzqqq');
  assert.ok(await page.locator('#skills .empty-state:visible').count() > 0, 'búsqueda de competencias sin mensaje vacío');
  await ctx.close();
});
test('UX-09 ningún control deshabilitado sin explicación', async () => {
  const { ctx, page } = await open(1440, 900);
  const mute = await page.evaluate(() => [...document.querySelectorAll('button:disabled,[aria-disabled=true]')].filter(b => b.getClientRects().length && !b.title && !b.getAttribute('aria-describedby')).map(b => b.id));
  assert.deepStrictEqual(mute, []);
  await ctx.close();
});
test('UX-04 «Atrás» en el diálogo conserva la búsqueda de la lista', async () => {
  const { ctx, page } = await open(1440, 900);
  await page.click('#browse'); await page.fill('.dialog-search', 'product');
  await page.locator('.dialog-list button').first().click(); await page.click('#dialog-back');
  assert.strictEqual(await page.inputValue('.dialog-search'), 'product');
  await ctx.close();
});
test('UX-06 estado seleccionado de chips no depende solo de color/peso', async () => {
  const { ctx, page } = await open(1440, 900);
  const s = await page.evaluate(() => { const on = document.querySelector('#chips [aria-pressed=true]'); const c = getComputedStyle(on), b = getComputedStyle(on, '::before'); return { border: parseFloat(c.borderTopWidth) > 0 || c.boxShadow !== 'none', mark: b.content !== 'none' && b.content !== 'normal' }; });
  assert.ok(s.border && s.mark, JSON.stringify(s));
  await ctx.close();
});
