const { chromium } = require(process.env.PWDIR + '/node_modules/playwright');
const fs = require('fs');
const B = 'http://localhost:4318', OUT = process.argv[2];
(async () => {
  const b = await chromium.launch({ channel: 'chrome' });
  const res = { version: b.version(), viewports: {} };
  for (const [w, h] of [[375, 667], [320, 568]]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
    const p = await ctx.newPage();
    const origins = new Set(), errors = [], bad = [], posts = [];
    p.on('request', r => { origins.add(new URL(r.url()).origin); if (r.method() !== 'GET') posts.push(r.method() + ' ' + r.url()); });
    p.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    p.on('pageerror', e => errors.push('pageerror ' + e));
    p.on('response', r => { if (r.status() >= 400) bad.push(r.status() + ' ' + r.url()); });
    await p.goto(B + '/', { waitUntil: 'networkidle' });
    const d = await p.evaluate(() => {
      const vis = el => { if (!el) return null; const r = el.getBoundingClientRect(); return { top: Math.round(r.top), bottom: Math.round(r.bottom), inViewport: r.top >= 0 && r.bottom <= innerHeight && r.width > 0 }; };
      const i = document.querySelector('input[type=email]'), c = document.querySelector('input[type=checkbox]'), bt = document.querySelector('form button, button'), h1 = document.querySelector('h1'), m = document.querySelector('a[href="/mentions"]');
      const lbl = c && (c.labels[0] || c.closest('label'));
      return { scrollHeight: document.documentElement.scrollHeight, innerHeight, h1: h1 && h1.textContent, h1Vis: vis(h1), email: i && { type: i.type, autocomplete: i.autocomplete, vis: vis(i), border: getComputedStyle(i).borderTopColor }, checkbox: c && { checked: c.checked, defaultChecked: c.defaultChecked, label: lbl && lbl.textContent.trim(), vis: vis(c) }, button: bt && { disabled: bt.disabled, text: bt.textContent, vis: vis(bt) }, mentionsLink: m && vis(m), icon: document.querySelector('link[rel=icon]')?.getAttribute('href') };
    });
    await p.screenshot({ path: `${OUT}/landing-${w}x${h}.png` });
    const urlBefore = p.url();
    let pressErr = null, clickErr = null;
    try { await p.fill('input[type=email]', 'test@example.org'); await p.press('input[type=email]', 'Enter'); } catch (e) { pressErr = String(e).slice(0, 200); }
    await p.waitForTimeout(500);
    try { await p.click('form button, button', { force: true, timeout: 2000 }); } catch (e) { clickErr = String(e).slice(0, 200); }
    await p.waitForTimeout(500);
    const after = await p.evaluate(() => ({ url: location.href, email: document.querySelector('input[type=email]').value, checked: document.querySelector('input[type=checkbox]').checked }));
    d.interaction = { urlBefore, after, pressErr, clickErr, nonGetRequests: [...posts] };
    d.pass = d.scrollHeight <= h && d.checkbox.checked === false && d.button.disabled === true && after.url === urlBefore && posts.length === 0 && [d.h1Vis, d.email.vis, d.checkbox.vis, d.button.vis, d.mentionsLink].every(v => v && v.inViewport);
    if (w === 375) {
      await p.goto(B + '/mentions', { waitUntil: 'networkidle' });
      d.mentionsText = await p.evaluate(() => document.querySelector('main').innerText);
      await p.screenshot({ path: `${OUT}/mentions-375.png`, fullPage: true });
      const n = errors.length;
      const r404 = await p.goto(B + '/nexiste-pas', { waitUntil: 'networkidle' });
      d.notFound = { status: r404.status(), ...(await p.evaluate(() => ({ lang: document.documentElement.lang, h1: document.querySelector('h1')?.textContent, link: document.querySelector('main a')?.textContent, href: document.querySelector('main a')?.getAttribute('href') }))) };
      await p.screenshot({ path: `${OUT}/notfound-375.png` });
      d.consoleErrorsOn404 = errors.slice(n);
      await p.click('main a'); await p.waitForLoadState('networkidle');
      d.notFound.afterClickUrl = p.url();
      d.consoleErrorsLandingMentions = errors.slice(0, n);
    } else d.consoleErrors = errors;
    d.httpErrors = bad; d.origins = [...origins];
    res.viewports[`${w}x${h}`] = d;
    await ctx.close();
  }
  await b.close();
  fs.writeFileSync(OUT + '/playwright-results.json', JSON.stringify(res, null, 2));
  console.log(JSON.stringify(res, null, 2));
})().catch(e => { console.error(e); process.exit(1); });
