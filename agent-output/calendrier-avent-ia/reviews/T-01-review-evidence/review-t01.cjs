// Revue indépendante T-01 — script hors repo.
const { chromium } = require('playwright');
const fs = require('fs');
const BASE = process.env.BASE || 'http://localhost:4317';
const OUT = process.argv[2];
fs.mkdirSync(OUT, { recursive: true });

function lum(hex) {
  const c = hex.match(/\w\w/g).map((x) => parseInt(x, 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
function ratio(a, b) { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return +((x + 0.05) / (y + 0.05)).toFixed(2); }

(async () => {
  const browser = await chromium.launch({ channel: 'chrome' });
  const result = { base: BASE, browserVersion: browser.version(), viewports: {}, negative: {}, a11y: {}, contrast: {} };

  for (const [w, h] of [[375, 667], [360, 640], [390, 844], [320, 568]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
    const page = await ctx.newPage();
    const reqs = [];
    page.on('request', (r) => reqs.push(r.url()));
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    await page.goto(BASE + '/', { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    const m = await page.evaluate(() => {
      const email = document.querySelector('input[type=email]');
      const cb = document.querySelector('input[type=checkbox]');
      const btn = document.querySelector('form button');
      const link = document.querySelector('a[href="/mentions"]');
      const inView = (el) => { if (!el) return false; const r = el.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight && r.width > 0; };
      return {
        scrollHeight: document.documentElement.scrollHeight,
        innerHeight,
        h1: document.querySelector('h1')?.textContent,
        h1InView: inView(document.querySelector('h1')),
        email: email && { type: email.type, autocomplete: email.autocomplete, inputMode: email.inputMode, required: email.required, inView: inView(email), labelText: email.labels?.[0]?.textContent?.trim() },
        checkbox: cb && { checked: cb.checked, defaultChecked: cb.defaultChecked, inView: inView(cb), labelText: cb.labels?.[0]?.textContent?.trim() },
        button: btn && { disabled: btn.disabled, text: btn.textContent, inView: inView(btn) },
        mentionsLink: link && { text: link.textContent, inView: inView(link) },
        fontsLoaded: [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family + ' ' + f.weight),
        checkboxBox: cb && cb.getBoundingClientRect().width,
        lang: document.documentElement.lang,
      };
    });
    m.requestOrigins = [...new Set(reqs.map((u) => new URL(u).origin))];
    m.errors = errors;
    m.pass = m.scrollHeight <= m.innerHeight && m.h1InView && m.email?.inView && m.checkbox?.checked === false && m.checkbox?.inView && m.button?.disabled === true && m.button?.inView && m.mentionsLink?.inView && m.requestOrigins.every((o) => /^http:\/\/localhost(:\d+)?$/.test(o));
    result.viewports[`${w}x${h}`] = m;
    await page.screenshot({ path: `${OUT}/landing-${w}x${h}.png` });

    if (w === 375) {
      // Négatif 1 : Entrée dans le champ email
      const before = reqs.length;
      const urlBefore = page.url();
      let navigated = false;
      page.on('framenavigated', (f) => { if (f === page.mainFrame()) navigated = true; });
      await page.fill('input[type=email]', 'test@example.com');
      await page.press('input[type=email]', 'Enter');
      await page.waitForTimeout(800);
      result.negative.enterInEmail = { navigated, urlBefore, urlAfter: page.url(), newRequests: reqs.slice(before) };
      // Négatif 2 : clic sur le bouton désactivé (force pour contourner l'actionnabilité)
      const b2 = reqs.length;
      await page.click('form button', { force: true, timeout: 2000 }).catch((e) => (result.negative.clickErr = String(e).slice(0, 200)));
      await page.waitForTimeout(500);
      result.negative.clickDisabled = { navigated, urlAfter: page.url(), newRequests: reqs.slice(b2) };
      // Submit programmatique : requestSubmit doit être intercepté par preventDefault
      const b3 = reqs.length;
      await page.evaluate(() => { const f = document.querySelector('form'); f.querySelector('button').disabled = false; f.requestSubmit(); });
      await page.waitForTimeout(500);
      result.negative.requestSubmitWithButtonEnabled = { navigated, urlAfter: page.url(), newRequests: reqs.slice(b3) };
      // Clic sur le label de la case : coche bien la case (label lié)
      await page.reload({ waitUntil: 'networkidle' });
      await page.click('label.consent', { position: { x: 120, y: 8 } });
      result.a11y.clickLabelTogglesCheckbox = await page.$eval('input[type=checkbox]', (c) => c.checked);
      // Focus visible
      await page.reload({ waitUntil: 'networkidle' });
      const focus = [];
      for (let i = 0; i < 4; i++) {
        await page.keyboard.press('Tab');
        focus.push(await page.evaluate(() => { const e = document.activeElement; const s = getComputedStyle(e); return { tag: e.tagName, type: e.type || null, text: (e.textContent || '').trim().slice(0, 30), outline: `${s.outlineStyle} ${s.outlineWidth} ${s.outlineColor}` }; }));
      }
      result.a11y.tabOrder = focus;
      await page.focus('input[type=email]');
      await page.screenshot({ path: `${OUT}/landing-375-focus-email.png` });
      // Navigation /mentions puis retour
      await page.click('a[href="/mentions"]');
      await page.waitForURL('**/mentions');
      result.mentions = { url: page.url(), h1: await page.textContent('h1'), h2: await page.$$eval('h2', (a) => a.map((x) => x.textContent)), html: await page.content().then((c) => c.includes('À compléter')) };
      await page.screenshot({ path: `${OUT}/mentions-375.png`, fullPage: true });
      await page.click('a[href="/"]');
      await page.waitForURL(BASE + '/');
      result.mentions.backUrl = page.url();
      result.mentions.backH1 = await page.textContent('h1');
      result.allOriginsAfterJourney = [...new Set(reqs.map((u) => new URL(u).origin))];
    }
    await ctx.close();
  }

  // Accès direct /mentions en session vierge + route inconnue
  const ctx = await browser.newContext({ viewport: { width: 375, height: 667 } });
  const page = await ctx.newPage();
  const r1 = await page.goto(BASE + '/mentions');
  result.directMentions = { status: r1.status(), h1: await page.textContent('h1') };
  const errs = [];
  page.on('pageerror', (e) => errs.push(String(e)));
  const r2 = await page.goto(BASE + '/nexiste-pas', { waitUntil: 'networkidle' });
  result.unknownRoute = { status: r2.status(), bodyText: (await page.textContent('body')).trim().slice(0, 300), title: await page.title(), lang: await page.getAttribute('html', 'lang'), pageErrors: errs, hasLinkHome: !!(await page.$('a[href="/"]')) };
  await page.screenshot({ path: `${OUT}/unknown-route-375.png` });
  await ctx.close();

  // Contraste (valeurs des variables D-023, opacité du bouton désactivé incluse)
  const blend = (fg, bg, a) => '#' + [0, 2, 4].map((i) => Math.round(parseInt(fg.slice(1 + i, 3 + i), 16) * a + parseInt(bg.slice(1 + i, 3 + i), 16) * (1 - a)).toString(16).padStart(2, '0')).join('');
  result.contrast = {
    ink_on_paper: ratio('#171619', '#f9f9f8'),
    clay_on_paper: ratio('#4a2d63', '#f9f9f8'),
    clay_on_lilac: ratio('#4a2d63', '#e9e2f7'),
    clay_on_lilac2: ratio('#4a2d63', '#d8cfe8'),
    paper_on_clay: ratio('#f9f9f8', '#4a2d63'),
    disabledButton_paper_on_clay_at_0_55: ratio(blend('#f9f9f8', '#f9f9f8', 0.55), blend('#4a2d63', '#f9f9f8', 0.55)),
    emailBorder_lilac2_vs_white: ratio('#d8cfe8', '#ffffff'),
    focusOutline_clay_vs_paper: ratio('#4a2d63', '#f9f9f8'),
  };
  await browser.close();
  fs.writeFileSync(`${OUT}/playwright-results.json`, JSON.stringify(result, null, 2));
  console.log(JSON.stringify(result, null, 2));
})().catch((e) => { console.error(e); process.exit(1); });
