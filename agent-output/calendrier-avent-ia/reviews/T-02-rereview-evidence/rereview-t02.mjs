// Re-revue T-02 : messages d'erreur réels dans le bundle de prod (vite preview) contre le DEV.
// Usage : node rereview-t02.mjs <OUT> <mode> <email> [n]
//   mode = "once"  : 1 envoi, relève le message (cas clé Resend absente)
//   mode = "burst" : n envois successifs du même email, relève chaque message
//   mode = "ac"    : AC-005 + AC-001 étape email (375x667)
import { chromium } from "playwright";
const BASE = "http://localhost:5198";
const [OUT, mode, email, nStr] = process.argv.slice(2);
const browser = await chromium.launch({ channel: "chrome" });
const log = [];

async function envoi(page) {
  await page.fill("input[name=email]", email);
  await page.click("button[type=submit]");
  await page.waitForFunction(
    () => document.querySelector(".form-error") || document.querySelector("input[name=code]"),
    null,
    { timeout: 20000 },
  ).catch(() => {});
  const r = await page.evaluate(() => ({
    err: document.querySelector(".form-error")?.textContent ?? null,
    code: !!document.querySelector("input[name=code]"),
  }));
  // remet le formulaire à zéro pour l'essai suivant
  await page.waitForFunction(() => !document.querySelector("button[type=submit]")?.disabled, null, { timeout: 5000 }).catch(() => {});
  return r;
}

if (mode === "ac") {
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
    log.push(`AC-005 URL finale = ${path} -> ${path === "/" ? "PASS" : "FAIL"} ; grille affichée à un moment = ${sawGrid}`);
    await page.screenshot({ path: OUT + "/ac005-final.png" });
    await ctx.close();
  }
  {
    const ctx = await browser.newContext({ viewport: { width: 375, height: 667 }, isMobile: true, hasTouch: true });
    const page = await ctx.newPage();
    await page.goto(BASE + "/");
    await page.waitForTimeout(1500);
    const m = await page.evaluate(() => ({
      sh: document.documentElement.scrollHeight, ih: window.innerHeight,
      checked: document.querySelector("input[type=checkbox]").checked,
      label: document.querySelector("label.consent")?.textContent.trim(),
    }));
    log.push(`AC-001 étape email : scrollHeight=${m.sh} innerHeight=${m.ih} -> ${m.sh <= m.ih ? "PASS sans scroll" : "FAIL scroll"} ; case cochée=${m.checked} ; libellé="${m.label}"`);
    await page.screenshot({ path: OUT + "/ac001-email.png" });
    await ctx.close();
  }
} else {
  const ctx = await browser.newContext({ viewport: { width: 375, height: 667 }, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  const consoleErr = [];
  page.on("console", (m) => { if (m.type() === "error") consoleErr.push(m.text().slice(0, 160)); });
  await page.goto(BASE + "/");
  await page.waitForTimeout(1500);
  const n = mode === "burst" ? Number(nStr) : 1;
  for (let i = 1; i <= n; i++) {
    const r = await envoi(page);
    log.push(`envoi ${i} : message affiché = ${JSON.stringify(r.err)} ; étape code atteinte = ${r.code}`);
    if (i === n) {
      const sh = await page.evaluate(() => [document.documentElement.scrollHeight, window.innerHeight]);
      log.push(`  après envoi ${i} : scrollHeight=${sh[0]} innerHeight=${sh[1]} -> ${sh[0] <= sh[1] ? "sans scroll" : "SCROLL"}`);
      await page.screenshot({ path: `${OUT}/${mode}-envoi-${i}.png` });
    }
  }
  await ctx.close();
}
await browser.close();
console.log(log.join("\n"));
