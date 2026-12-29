import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { once } from 'node:events'

const output = await mkdtemp(join(tmpdir(), 'asusing-calendar-'))
console.log(output)
const browser = await chromium.launch()
let server
try {
  if(process.argv[2]==='--demo'){
    process.env.PORT='0'
    server=(await import('../scripts/serve.mjs')).server
    if(!server.listening)await once(server,'listening')
  }
  const page = await browser.newPage({
    viewport: {width: 390, height: 844}, hasTouch: true, reducedMotion: 'reduce'
  })
  page.setDefaultTimeout(5000)
  await page.clock.install({time:new Date('2026-12-19T12:00:00+08:00')})
  await page.goto('http://127.0.0.1:'+(server?.address().port||Number(process.env.PORT)||5173)+'/')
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
  const past = page.locator('.day.expired.active').first()
  const empty = page.locator('.day.expired:not(.active)').first()
  const background = locator => locator.evaluate(el => getComputedStyle(el).backgroundColor)
  assert.equal(await background(empty), await background(page.locator('.day:not(.expired,.active,[aria-current])').first()))
  assert.equal(await empty.locator('.dayEnded').count(), 0)
  assert.equal(await day.locator('.dayEnded').count(), 0)
  assert.ok(await past.locator('.dayEnded svg').isVisible())
  assert.ok(await past.locator('.dayEnded span').isHidden())
  assert.match(await past.ariaSnapshot(), /已結束/)
  assert.equal(await background(past.locator('.calPill').first()), 'rgba(0, 0, 0, 0)')
  await page.screenshot({path: join(output,'month.png')})
  await page.setViewportSize({width:1440,height:900})
  assert.equal(await past.locator('.dayEnded:visible').innerText(), '已結束')
  assert.equal(await day.locator('.calPill:visible').count(), 3)
  await page.setViewportSize({width:390,height:844})
  await day.click()
  const sheet = page.locator('dialog[open]')
  async function checkCentered(){
    const box = await sheet.boundingBox()
    const {width,height} = page.viewportSize()
    assert.ok(box.x >= 15 && box.y >= 15)
    assert.ok(Math.abs(box.x + box.width / 2 - width / 2) < 1)
    assert.ok(Math.abs(box.y + box.height / 2 - height / 2) < 1)
  }
  await checkCentered()
  const title = sheet.locator('#dialogTitle')
  const dots = sheet.locator('.dayPager button')
  const next = dots.nth(1)
  assert.equal(await dots.count(), 3)
  await sheet.locator('.dayTags .tagPair').waitFor()
  assert.equal(await title.innerText(), '晨間暖聲')
  await page.screenshot({path: join(output,'details.png')})
  assert.match(await sheet.locator('.detailMeta').innerText(), /2026\/12\/25/)
  assert.deepEqual(await sheet.locator('.detailMeta dt').allTextContents(), ['時間','地點','說明'])
  const content = sheet.locator('.dayContent')
  const pager = sheet.locator('.dayPager')
  async function checkFooterDots(){
    const card = await sheet.boundingBox(), bar = await pager.boundingBox()
    assert.ok(bar.y >= card.y && bar.y + bar.height <= card.y + card.height + 1)
    assert.ok(bar.y + bar.height <= page.viewportSize().height)
    assert.ok(Math.abs(bar.x + bar.width/2 - page.viewportSize().width/2) < 1)
  }
  await checkFooterDots()
  const worm = pager.locator('.paginationWorm')
  async function checkIndicator(index){
    const button = await dots.nth(index).boundingBox()
    const marker = await worm.boundingBox()
    assert.ok(Math.abs(marker.x - button.x) < 1)
    assert.equal(await worm.evaluate(el=>el.style.getPropertyValue('--inset')),'5px')
  }
  await checkIndicator(0)
  const top = (await title.boundingBox()).y
  const bottom = (await pager.boundingBox()).y
  const body = await content.boundingBox()
  assert.ok(top < body.y && body.y + body.height <= bottom + 1)
  await next.click()
  assert.equal((await title.boundingBox()).y, top)
  assert.equal((await pager.boundingBox()).y, bottom)
  assert.equal(await title.innerText(), '午後合唱排練')
  await page.setViewportSize({width:390,height:360})
  await checkCentered()
  await checkFooterDots()
  const fixedPositions = async () => [(await title.boundingBox()).y, (await pager.boundingBox()).y]
  const beforeScroll = await fixedPositions()
  assert.ok(await content.evaluate(el => {
    el.scrollTop = el.scrollHeight
    return el.scrollTop > 0
  }))
  await sheet.locator('.dayContent.scrolling').waitFor()
  assert.equal(await content.evaluate(el=>getComputedStyle(el,'::-webkit-scrollbar').width),'8px')
  assert.equal(await content.evaluate(el=>getComputedStyle(el,'::-webkit-scrollbar-thumb').backgroundColor),'rgb(120, 139, 131)')
  await sheet.locator('.dayContent.scrolling').waitFor({state:'detached'})
  assert.deepEqual(await fixedPositions(), beforeScroll)
  await page.setViewportSize({width:390,height:844})
  await content.evaluate(el => { el.scrollTop = 0 })
  const client = await page.context().newCDPSession(page)
  async function swipe(from,to){
    const {y} = await content.boundingBox()
    for(const x of [from, (from+to)/2, to]){
      await client.send('Input.dispatchTouchEvent',{type:x===from?'touchStart':'touchMove',touchPoints:[{x,y:y+8}]})
    }
    await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
  }
  await swipe(300,80)
  assert.equal(await title.innerText(), '冬日小唱會')
  assert.equal(await dots.last().getAttribute('aria-current'), 'true')
  await checkIndicator(2)
  await page.screenshot({path: join(output,'evening.png')})
  await swipe(80,300)
  assert.equal(await title.innerText(), '午後合唱排練')
  assert.equal(await content.locator('section').evaluate(el=>getComputedStyle(el).transform),'none')
  await page.emulateMedia({reducedMotion:'no-preference'})
  const point = await content.boundingBox()
  const y = point.y + 16
  await page.mouse.move(180,y)
  await page.mouse.down()
  await page.mouse.move(156,y,{steps:3})
  const dragged = await worm.boundingBox()
  assert.ok(dragged.x > (await next.boundingBox()).x)
  assert.ok(await worm.evaluate(el=>parseFloat(el.style.getPropertyValue('--inset')) < 5))
  const moving = content.locator('section')
  assert.notEqual(await moving.evaluate(el=>getComputedStyle(el).transform),'none')
  await page.mouse.up()
  await page.waitForFunction(()=>getComputedStyle(document.querySelector('.dayContent section')).transform==='none')
  await checkFooterDots()
  await checkIndicator(1)
  // Drag across the registration label far enough to overflow the card's padding.
  const register=content.getByRole('button',{name:'我要報名'})
  const box=await register.boundingBox()
  const startX=box.x+box.width/2-24,midY=box.y+box.height/2
  await page.mouse.move(startX,midY)
  await page.mouse.down()
  await page.mouse.move(startX+102,midY,{steps:12})
  assert.deepEqual(await content.evaluate(el=>[
    window.getSelection().toString(),getComputedStyle(el).overflowX,
    getComputedStyle(el).overflowY,el.scrollLeft,el.offsetHeight-el.clientHeight
  ]),['','hidden','auto',0,0])
  await page.mouse.up()
  assert.equal(await title.innerText(),'晨間暖聲')
  await next.click()
  assert.equal(await title.innerText(),'午後合唱排練')
  assert.ok(await register.isVisible())
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('ArrowLeft')
  await page.waitForFunction(()=>document.querySelector('.paginationWorm').style.getPropertyValue('--inset')==='5px')
  await checkIndicator(1)
  await swipe(300,80)
  await swipe(80,300)
  await page.emulateMedia({reducedMotion:'reduce'})
  await next.focus()
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('ArrowLeft')
  assert.equal(await title.innerText(), '午後合唱排練')
  await sheet.locator('.dayPager button').first().click()
  assert.equal(await sheet.locator('.songLink').count(), 0)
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
  await sheet.locator('.dayContent .courseDetails').waitFor()
  assert.equal(await title.innerText(),'和聲練習與舞台走位')
  assert.equal(await content.evaluate(el=>getComputedStyle(el,'::-webkit-scrollbar').width),'10px')
  assert.equal(await next.getAttribute('aria-current'), 'true')
  await page.keyboard.press('Escape')
  await sheet.waitFor({state:'hidden'})
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.evaluate(()=>{
    for(const event of shows)if(event[0]==='2026-12-25'&&event[1]!=='晨間暖聲')event[10]=true
  })
  for(const width of [390,1440]){
    await page.setViewportSize({width,height:844})
    await day.click()
    await sheet.locator('.dayTags .tagPair').waitFor()
    assert.equal(await title.innerText(),'晨間暖聲')
    assert.equal(await pager.count(),0)
    await checkCentered()
    await sheet.screenshot({path:join(output,'single-'+width+'.png')})
    await page.keyboard.press('Escape')
    await sheet.waitFor({state:'hidden'})
  }
} finally {
  server?.close()
  await browser.close()
}
