import { chromium } from 'playwright-core'
import { readdirSync, existsSync } from 'node:fs'
const base = process.env.HOME + '/Library/Caches/ms-playwright/'
let exe
for (const d of readdirSync(base).filter((d) => d.startsWith('chromium-')).sort().reverse()) {
  for (const sub of ['chrome-mac-arm64/Chromium.app/Contents/MacOS/Chromium', 'chrome-mac/Chromium.app/Contents/MacOS/Chromium']) {
    if (!exe && existsSync(base + d + '/' + sub)) exe = base + d + '/' + sub
  }
}
const browser = await chromium.launch({ executablePath: exe })
const ctx = await browser.newContext({ viewport: { width: 375, height: 667 } })
const page = await ctx.newPage()
await page.goto('http://localhost:5173/calendrier')
await page.waitForURL((u) => u.pathname === '/', { timeout: 10000 })
console.log('AC-005 URL finale :', page.url())
const noScroll = await page.evaluate(() => document.documentElement.scrollHeight <= window.innerHeight)
console.log('AC-001 (etape email, 375x667) sans scroll :', noScroll, await page.evaluate(() => [document.documentElement.scrollHeight, window.innerHeight]))
await browser.close()
