/* Browser test for Bench Tech. Serves the site, then checks the home bench, practice (answer shown only
   after two misses), the chapter test (never shows answers), the step-order drill, the bench drills,
   search and the theme switch. Run: node tests/test_ui.js */
const { chromium } = require('playwright');
const http = require('http');
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((req, res) => {
  const p = path.join(root, decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
  if (!p.startsWith(root) || !fs.existsSync(p)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': types[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});

let fails = 0;
const ok = (cond, msg) => { if (!cond) { fails++; console.log('FAIL', msg); } };

(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });

  /* home */
  await page.goto(base);
  await page.waitForSelector('.bins');
  const chapters = fs.readdirSync(path.join(root, 'js/ch')).length;
  ok(await page.locator('.bins:not(.drills) .bin').count() === chapters, `home shows ${chapters} chapter bins`);
  ok(await page.locator('.bins.drills .bin').count() === 4, 'home shows 4 bench drills');

  /* every chapter and mode renders */
  for (const f of fs.readdirSync(path.join(root, 'js/ch'))) {
    const n = +f.match(/\d+/)[0];
    for (const m of ['sheet', 'cards', 'practice', 'order', 'test']) {
      await page.goto(`${base}#/ch/${n}/${m}`);
      await page.waitForSelector('.mode-head h2');
    }
  }

  /* practice: two misses show the answer, then picking it moves on */
  await page.goto(`${base}#/ch/12/practice`);
  await page.waitForSelector('.opt');
  ok(await page.locator('.opt.reveal').count() === 0, 'practice: no answer shown before a miss');
  let misses = 0;
  for (let k = 0; k < 4 && misses < 2; k++) {
    const b = page.locator('.opt').nth(k);
    await b.click();
    if (await page.locator('.good-fb').count()) break;
    misses++;
    if (misses === 1) ok(await page.locator('.opt.reveal').count() === 0, 'practice: no answer after one miss');
  }
  if (misses === 2) {
    ok(await page.locator('.opt.reveal').count() === 1, 'practice: answer shown after two misses');
    await page.locator('.opt.reveal').click();
    ok(await page.locator('.good-fb').count() === 1, 'practice: picking the shown answer moves on');
  }

  /* chapter test: wrong picks never reveal the answer */
  await page.goto(`${base}#/ch/17/test`);
  await page.click('[data-act="go"]');
  for (let i = 0; i < 20; i++) {
    await page.waitForSelector('.opt');
    ok(await page.locator('.opt.reveal, .opt.right, .reveal-fb, .hint').count() === 0, 'test: nothing revealed');
    await page.locator('.opt').first().click();
  }
  await page.waitForSelector('.test-intro h3');
  ok(/\d+\/20/.test(await page.textContent('.test-intro h3')), 'test: shows a score out of 20');

  /* step order: tap the laser printing steps in order */
  await page.goto(`${base}#/ch/12/order`);
  await page.waitForSelector('.pickcard');
  for (let s = 0; s < 7; s++) {
    if (s === 0) {
      const wrong = page.locator('.opt[data-i="1"]'); await wrong.click();
      ok((await page.textContent('#fb')).includes('later'), 'order: wrong tap says later');
      await page.locator('.opt[data-i="2"]').click();
      ok(await page.locator('.opt.reveal').count() === 1, 'order: next step shown after two misses');
    }
    await page.locator(`.opt[data-i="${s}"]`).click();
  }
  ok((await page.textContent('.empty h3')).includes('All 7 steps'), 'order: finishes all 7 laser steps');

  /* bench drills */
  for (const id of ['ohm', 'numbers', 'prefixes', 'rails']) {
    await page.goto(`${base}#/drills/${id}`);
    await page.waitForSelector('.q-text');
  }
  await page.goto(`${base}#/drills/rails`);
  await page.waitForSelector('.opt');
  ok(await page.locator('.opt.reveal').count() === 0, 'drill: nothing shown up front');

  /* search */
  await page.goto(base);
  await page.fill('#search', 'chkdsk');
  await page.waitForSelector('#searchres:not([hidden]) li');
  ok(await page.locator('#searchres li').count() >= 2, 'search finds chkdsk in several chapters');

  /* theme */
  await page.click('#themebtn');
  const t1 = await page.getAttribute('html', 'data-theme');
  await page.click('#themebtn');
  ok(t1 !== await page.getAttribute('html', 'data-theme'), 'theme button switches theme');

  /* progress */
  await page.goto(`${base}#/progress`);
  ok(await page.locator('table.prog tbody tr').count() === chapters, 'progress lists every chapter');

  /* phone width: no sideways scroll */
  await page.setViewportSize({ width: 375, height: 800 });
  for (const h of ['#/', '#/ch/10/sheet', '#/ch/12/practice', '#/drills/ohm', '#/progress']) {
    await page.goto(base + h); await page.waitForTimeout(150);
    ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `no sideways scroll at 375px on ${h}`);
  }

  ok(errors.length === 0, 'no console errors: ' + errors.join(' | '));
  await browser.close(); server.close();
  console.log(fails ? `${fails} problem(s)` : 'ui OK');
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
