import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { once } from 'node:events'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'

const read = path => readFile(new URL('../' + path, import.meta.url))
const config = JSON.parse(await read('data/settings.json'))
// Mirror the three build outputs under a subpath to catch missing relative assets.
config.admin ??= {user:'DemoStaff',password:'DemoStaff'}
const assets = new Map([
  ['/club/', ['text/html', await read('dist/index.html')]],
  ['/club/ui.js', ['text/javascript', await read('dist/ui.js')]],
  ['/club/club.js', ['text/javascript', await read('dist/club.js')]]
])
const server = createServer((req, res) => {
  const asset = assets.get(req.url)
  if (!asset) return res.writeHead(404).end()
  res.writeHead(200, { 'Content-Type': asset[0] + '; charset=utf-8' }).end(asset[1])
})
server.listen(0, '127.0.0.1')
await once(server, 'listening')
let browser
try {
  browser = await chromium.launch()
  const url = 'http://127.0.0.1:' + server.address().port + '/club/'
  for (const width of [390, 1366]) {
    for (const admin of [false, true]) {
      const page = await browser.newPage({
        viewport: { width, height: 844 },
        reducedMotion: width === 390 ? 'reduce' : 'no-preference'
      })
      const errors = []
      page.setDefaultTimeout(7000)
      page.on('pageerror', error => errors.push(error.message))
      page.on('response', response => {
        if (response.url().startsWith(url) && response.status() >= 400)
          errors.push(response.url())
      })
      await page.goto(url, { waitUntil: 'domcontentloaded' })
      const form = page.locator('form:visible').filter({ has: page.locator('input[type=password]') }).first()
      await form.locator('input:not([type=password]):not([type=hidden])').first().fill(admin ? config.admin.user : config.demoUser)
      await form.locator('input[type=password]').fill(admin ? config.admin.password : config.demoUser)
      await form.getByRole('button', { name: /登入/ }).click()
      await form.waitFor({ state: 'hidden' })
      async function navigate(label) {
        const link = page.locator('#nav,nav').getByText(label, { exact: true }).first()
        const menu = page.locator('#mobile:visible')
        if (admin && await menu.count() && await menu.getAttribute('aria-expanded') !== 'true')
          await menu.click()
        await link.click()
      }
      await navigate('行事曆')
      const month = page.locator('#chooseMonth')
      await month.selectOption('0')
      const before = await month.inputValue()
      await page.locator('#nextMonth').click()
      await page.waitForFunction(value => document.querySelector('#chooseMonth')?.value === value, String(Number(before) + 1))
      await page.locator('#prevMonth').click()
      await page.waitForFunction(value => document.querySelector('#chooseMonth')?.value === value, before)
      await navigate(admin ? '活動管理' : '活動')
      await month.waitFor({ state: 'hidden' })
      await page.locator('#app,main').filter({ hasText: /活動/ }).first().waitFor({ state: 'visible' })
      assert.deepEqual(errors, [])
      console.log('PASS', width, admin ? 'admin' : 'member')
      await page.close()
    }
  }
} finally {
  server.close()
  await browser?.close()
}
