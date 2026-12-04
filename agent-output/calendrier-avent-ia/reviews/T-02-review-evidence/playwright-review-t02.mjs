import { chromium } from "playwright";
const BASE = "http://localhost:5199";
const OUT = process.argv[2];
const browser = await chromium.launch({ channel: "chrome" });
const log = [];
// AC-005 : session vierge -> /calendrier -> /
{
  const ctx = await browser.newContext({ viewport: { width: 375, height: 667 } });
  const page = await ctx.newPage();
  let sawGrid = false;
  await page.exposeFunction("__grid", () => { sawGrid = true; });
  await page.addInitScript(() => {
    new MutationObserver(() => { if (document.querySelector(".advent-grid")) window.__grid(); })
      .observe(document, { childList: true, subtree: true });
  });
  await page.goto(BASE + "/calendrier");
  await page.waitForURL((u) => new URL(u).pathname === "/", { timeout: 15000 }).catch(() => {});
  await page.waitForTimeout(1500);
  const path = new URL(page.url()).pathname;
  log.push(`AC-005 URL finale = ${path} -> ${path === "/" ? "PASS" : "FAIL"} ; grille 24 cases affichée à un moment = ${sawGrid}`);
  await page.screenshot({ path: OUT + "/ac005-final.png" });
  await ctx.close();
}
// AC-001 étape email + état d'erreur
{
  const ctx = await browser.newContext({ viewport: { width: 375, height: 667 }, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  const sent = [];
  page.on("websocket", (ws) => ws.on("framesent", (f) => { const s = String(f.payload); if (s.includes("auth:signIn")) sent.push(s.match(/"email":"[^"]*"/)?.[0]); }));
  await page.goto(BASE + "/");
  await page.waitForTimeout(1500);
  const m = await page.evaluate(() => ({
    sh: document.documentElement.scrollHeight, ih: window.innerHeight,
    checked: document.querySelector('input[type=checkbox]').checked,
    label: document.querySelector('label.consent').textContent.trim(),
    emailType: document.querySelector('input[name=email]').type,
    ac: document.querySelector('input[name=email]').autocomplete,
  }));
  log.push(`AC-001 étape email : scrollHeight=${m.sh} innerHeight=${m.ih} -> ${m.sh <= m.ih ? "PASS sans scroll" : "FAIL scroll"} ; case cochée=${m.checked} ; libellé="${m.label}" ; type=${m.emailType} autocomplete=${m.ac}`);
  await page.screenshot({ path: OUT + "/ac001-email.png" });
  await page.fill('input[name=email]', "  Review.T02@Example.INVALID ");
  await page.click('button[type=submit]');
  await page.waitForSelector('.form-error', { timeout: 15000 }).catch(() => {});
  const e = await page.evaluate(() => ({
    err: document.querySelector('.form-error')?.textContent, sh: document.documentElement.scrollHeight, ih: window.innerHeight,
  }));
  log.push(`Envoi avec majuscules/espaces (clé Resend absente) : email envoyé au serveur = ${sent.join(",") || "(trame non capturée)"} ; message = "${e.err}" ; scrollHeight=${e.sh} innerHeight=${e.ih} -> ${e.sh <= e.ih ? "sans scroll" : "SCROLL"}`);
  await page.screenshot({ path: OUT + "/ac001-email-erreur.png" });
  await ctx.close();
}
await browser.close();
console.log(log.join("\n"));
