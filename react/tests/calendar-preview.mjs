import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const output = await mkdtemp(join(tmpdir(), 'asusing-calendar-'))
console.log(output)
const browser = await chromium.launch()
try {
  const page = await browser.newPage({
    viewport: {width: 390, height: 844}, hasTouch: true, reducedMotion: 'reduce'
  })
  page.setDefaultTimeout(5000)
  await page.clock.install({time:new Date('2026-12-19T12:00:00+08:00')})
  await page.goto('http://127.0.0.1:5173/')
  await page.locator('form input:visible').first().fill('Demo01')
  await page.locator('input[type=password]').fill('Demo01')
  await page.locator('.signSubmit').click()
  await page.locator('#nav button').nth(1).click()
  const day = page.locator('.day[data-day="25"]')
  assert.equal(await day.locator('.calMore').innerText(), '+2')
  const styles = await day.locator('.calPill:visible').evaluateAll(nodes => nodes.map(node => {
    const css = getComputedStyle(node)
    return [css.width, css.height, css.borderRadius, css.paddingLeft, css.backgroundColor, css.color]
  }))
  assert.equal(styles.length, 2)
  assert.deepEqual(styles[0], styles[1])
  await page.screenshot({path: join(output,'month.png')})
  await day.click()
  const sheet = page.locator('dialog[open]')
  const title = sheet.locator('.calendarEvent > h3')
  const next = sheet.locator('.dayPager button').last()
  assert.equal(await title.innerText(), '晨間暖聲')
  await page.screenshot({path: join(output,'details.png')})
  await next.click()
  assert.equal(await title.innerText(), '午後合唱排練')
  const client = await page.context().newCDPSession(page)
  async function swipe(from,to){
    const {y} = await title.boundingBox()
    for(const x of [from, (from+to)/2, to]){
      await client.send('Input.dispatchTouchEvent',{type:x===from?'touchStart':'touchMove',touchPoints:[{x,y:y+8}]})
    }
    await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
  }
  await swipe(300,80)
  assert.equal(await title.innerText(), '冬日小唱會')
  assert.ok(await next.isDisabled())
  await page.screenshot({path: join(output,'evening.png')})
  await swipe(80,300)
  assert.equal(await title.innerText(), '午後合唱排練')
  await next.focus()
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('ArrowLeft')
  assert.equal(await title.innerText(), '午後合唱排練')
  await sheet.locator('.dayPager button').first().click()
  await sheet.locator('.songLink button').click()
  await page.locator('#songForm input[name=title]').fill('晨間測試曲')
  await page.locator('#songForm button').first().click()
  assert.match(await sheet.innerText(), /晨間測試曲/)
  await page.keyboard.press('Escape')
  await day.click()
  await next.click()
  await sheet.locator('.songLink button').click()
  assert.doesNotMatch(await sheet.innerText(), /晨間測試曲/)
  await page.keyboard.press('Escape')
  await sheet.waitFor({state:'hidden'})
  await page.emulateMedia({reducedMotion:'no-preference'})
  await page.setViewportSize({width:1440,height:900})
  await page.evaluate(()=>{
    shows.push(['2026-12-23','課前暖聲','all',null,2,'','16:00','17:00','教室','練習'])
  })
  await page.locator('.day[data-day="23"]').click()
  assert.equal(await title.innerText(), '課前暖聲')
  await next.click()
  await sheet.locator('.dayContent .card').waitFor()
  assert.ok(await next.isDisabled())
  await page.keyboard.press('Escape')
  await sheet.waitFor({state:'hidden'})
} finally {
  await browser.close()
}
