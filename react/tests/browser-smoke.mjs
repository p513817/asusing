import {demoFiles} from '../scripts/demo.mjs'
import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { once } from 'node:events'
import { chromium, webkit } from 'playwright'
import assert from 'node:assert/strict'

const read = path => readFile(new URL('../' + path, import.meta.url))
const config = JSON.parse(await read('data/settings.json'))
// Mirror the three build outputs under a subpath to catch missing relative assets.
config.admin ??= {user:'DemoStaff',password:'DemoStaff'}
const files = await demoFiles()
const assets = new Map([
  ['/club/', ['text/html', files['index.html']]],
  ['/club/ui.js', ['text/javascript', files['ui.js']]],
  ['/club/club.js', ['text/javascript', files['club.js']]]
])
const server = createServer((req, res) => {
  const asset = assets.get(req.url.split('?')[0])
  if (!asset) return res.writeHead(404).end()
  res.writeHead(200, { 'Content-Type': asset[0] + '; charset=utf-8' }).end(asset[1])
})
server.listen(0, '127.0.0.1')
await once(server, 'listening')
let browser
try {
  const engine = process.env.BROWSER === 'webkit' ? webkit : chromium
  browser = await engine.launch()
  const url = 'http://127.0.0.1:' + server.address().port + '/club/'
  await checkScheduling(browser,url)
  await checkPlayground(browser,url)
  for (const [width, reducedMotion] of [[390, 'no-preference'], [390, 'reduce'], [1366, 'no-preference'], [1440, 'no-preference']]) {
    let memberCalendarStyle
    for (const admin of [false, true]) {
      const page = await browser.newPage({
        viewport: { width, height: 844 },
        hasTouch: width === 390, reducedMotion
      })
      const errors = []
      page.setDefaultTimeout(7000)
      page.on('pageerror', error => errors.push(error.message))
      page.on('response', response => {
        if (response.url().startsWith(url) && response.status() >= 400)
          errors.push(response.url())
      })
      // Keep demo deadlines stable across calendar dates.
      await page.clock.install({time:new Date('2026-12-18T16:00:00+08:00')})
      await page.goto(url, { waitUntil: 'domcontentloaded' })
      async function checkCenteredDialog() {
        await page.waitForFunction(() => {
          const box = document.querySelector('dialog[open]').getBoundingClientRect()
          return box.left > 0 && box.top > 0 && Math.abs(box.left + box.right - innerWidth) < 2 &&
            Math.abs(box.top + box.bottom - innerHeight) < 2
        })
      }
      const form = page.locator('form:visible').filter({ has: page.locator('input[type=password]') }).first()
      await form.locator('input:not([type=password]):not([type=hidden])').first().fill(admin ? config.admin.user : config.demoUser)
      let nextLessonSchedule
      if (!admin) {
        await form.locator('input[type=password]').fill('incorrect')
        await form.locator('.signSubmit').click()
        await page.locator('#signError:not(:empty)').waitFor()
        assert.equal(await page.locator('#signError').evaluate(el => getComputedStyle(el).animationName),
          reducedMotion === 'reduce' ? 'none' : 'errorNudge')
      }
      await form.locator('input[type=password]').fill(admin ? config.admin.password : config.demoUser)
      await form.getByRole('button', { name: /登入/ }).click()
      await form.waitFor({ state: 'hidden' })
      assert.equal(await page.locator('body > footer').count(), 0)
      if (!admin) {
        const greeting = page.locator('.homeGreeting')
        await greeting.waitFor()
        assert.match(await greeting.innerText(), /嗨，/)
        assert.equal(await page.locator('dialog[open], :popover-open').count(), 0)
        await page.locator('.flowSummary > button:first-child').click()
        await page.locator('dialog[open] #dialogTitle .cardTitle').waitFor()
        await page.locator('dialog[open] .dayTags .tagPair').waitFor()
        nextLessonSchedule = await page.locator('dialog[open] .detailMeta').innerHTML()
        assert.equal(await page.locator('dialog[open] .dayPager').count(), 0)
        await checkCenteredDialog()
        if (reducedMotion !== 'reduce') {
          const lessonSummary = page.locator('.flowSummary > button:first-child')
          assert.ok(await lessonSummary.evaluate(opener => {
            const dialog = document.querySelector('dialog[open]')
            dialog.querySelector('button[aria-label="關閉"]').click()
            const exit = dialog.getAnimations().find(animation => animation.effect?.getTiming().fill === 'forwards')
            if (!exit) return false
            opener.click()
            return exit.playState === 'idle' && dialog.open && dialog.contains(document.activeElement)
          }))
          await page.waitForFunction(() => getComputedStyle(document.querySelector('dialog[open]')).opacity === '1')
        }
        const outline = page.locator('.lessonOutline')
        const outlineToggle = outline.locator('summary')
        assert.equal(await outline.evaluate(el => el.open), false)
        assert.ok(await page.getByRole('heading', {name:'回家作業',exact:true}).isVisible())
        await outlineToggle.press('Enter')
        assert.equal(await outline.evaluate(el => el.open), true)
        assert.ok(await outlineToggle.evaluate(el => el === document.activeElement))
        assert.equal(await outlineToggle.evaluate(el => getComputedStyle(el, '::after').transitionDuration),
          reducedMotion === 'reduce' ? '0s' : '0.16s')
        await outlineToggle.press('Space')
        assert.equal(await outline.evaluate(el => el.open), false)
        await page.getByRole('button', {name:'申請請假',exact:true}).click()
        await page.locator('#lf [name=why]').fill('示範請假')
        await page.locator('#lf [name=contact]').fill('Demo')
        await page.getByRole('button', {name:'確認送出',exact:true}).click()
        const confirmation = page.locator('#leaveConfirmation')
        assert.match(await confirmation.innerText(), /等待管理員確認/)
        assert.ok(await confirmation.evaluate(el => el === document.activeElement))
        assert.equal(await confirmation.evaluate(el => getComputedStyle(el, '::before').animationName),
          reducedMotion === 'reduce' ? 'none' : 'confirmIn')
        await page.keyboard.press('Escape')
        await page.locator('dialog[open]').waitFor({state:'hidden'})
        await page.locator('.flowSummary > button:first-child').click()
        assert.match(await page.locator('.leaveStatus').innerText(), /等待管理員確認/)
        assert.equal(await confirmation.count(), 0)
        await page.getByRole('button', {name:'撤回請假',exact:true}).click()
        await page.getByRole('button', {name:'確認撤回',exact:true}).click()
        await page.getByRole('button', {name:'申請請假',exact:true}).waitFor()
        await page.keyboard.press('Escape')
        await page.locator('dialog[open]').waitFor({state:'hidden'})
        await page.locator('.updates .row').first().click()
        await page.locator('.noticeDetail').waitFor()
        await checkCenteredDialog()
        await page.locator('.noticeLink').click()
        await page.locator('dialog .ballot[data-poll="0"]').waitFor()
        await checkCenteredDialog()
        await page.keyboard.press('Escape')
        await page.locator('dialog[open]').waitFor({state:'hidden'})
        await page.locator('.updates .row').filter({hasText:'冬季班分組名單已公布'}).click()
        await page.locator('.noticeLink').click()
        await page.getByRole('button',{name:'返回公告'}).click()
        assert.match(await page.locator('#dialogTitle').innerText(), /冬季班分組名單已公布/)
        assert.ok(await page.locator('.noticeLink').evaluate(el=>el===document.activeElement))
        await page.keyboard.press('Escape')
        await page.locator('dialog[open]').waitFor({state:'hidden'})
        await page.locator('#profile').click()
        await checkCenteredDialog()
        const panel = page.locator('.profilePanel')
        assert.doesNotMatch(await panel.innerText(), /切換帳號/)
        assert.ok(await panel.evaluate(el => el.scrollWidth <= el.clientWidth))
        for (const label of ['我的班級','請假紀錄']) {
          const link = panel.getByRole('button', {name:new RegExp(label)})
          await link.click()
          await checkCenteredDialog()
          const back = page.getByRole('button', {name:'返回個人資訊'})
          assert.ok(await back.evaluate(el => el === document.activeElement))
          await back.press('Enter')
          await checkCenteredDialog()
          assert.ok(await link.evaluate(el => el === document.activeElement))
        }
        await page.keyboard.press('Escape')
        await page.locator('dialog[open]').waitFor({state:'hidden'})
      }
      const checkSchedule = async (selector, labels) => {
        const info = page.locator(selector + ' .detailMeta').first()
        await info.waitFor()
        assert.deepEqual(await info.locator('dt').allTextContents(), labels)
        assert.match(await info.locator('time').innerText(), /^\d{4}\/\d{2}\/\d{2}（[日一二三四五六]）$/)
        assert.match(await info.locator('dd:first-of-type span').innerText(), /^\d{2}:\d{2} – \d{2}:\d{2}$/)
        assert.ok(await info.evaluate(el => el.scrollWidth <= el.clientWidth + 1))
      }
      const shell = () => page.evaluate(() => {
        const bounds = selector => {
          const {top, bottom} = document.querySelector(selector).getBoundingClientRect()
          return [top, bottom]
        }
        return [window.scrollY, bounds('header'), bounds('#side')]
      })
      const initialShell = await shell()
      const main = page.locator('#app')
      await main.evaluate(el => { el.scrollTop = el.scrollHeight })
      assert.deepEqual(await shell(), initialShell)
      await main.evaluate(el => { el.scrollTop = 0 })
      if (width === 390 && !admin) {
        assert.equal(initialShell[2][1], 844)
        assert.equal(await main.evaluate(el => el.getBoundingClientRect().bottom), initialShell[2][0])
      }
      async function navigate(label) {
        const link = page.locator('#nav,nav').getByText(label, { exact: true }).first()
        const menu = page.locator('#mobile:visible')
        if (admin && await menu.count() && await menu.getAttribute('aria-expanded') !== 'true')
          await menu.click()
        await link.click()
        assert.equal(await main.evaluate(el => el.scrollTop), 0)
      }
      async function checkDeck() {
        if (width === 390) {
          const marker = page.locator('.eventDots .paginationWorm')
          await marker.waitFor()
          const rail = page.locator('#rail')
          const start = (await marker.boundingBox()).x
          await rail.evaluate(el=>{
            el.style.scrollSnapType='none'
            el.style.scrollBehavior='auto'
            el.scrollLeft=(el.scrollWidth-el.clientWidth)/(el.children.length-1)*.4
          })
          if(reducedMotion==='reduce'){
            await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))
            assert.equal((await marker.boundingBox()).x,start)
          }else{
            await page.waitForFunction(()=>parseFloat(document.querySelector('.paginationWorm').style.getPropertyValue('--inset'))<5)
            assert.ok((await marker.boundingBox()).x>start)
          }
          await rail.evaluate(el=>{
            el.scrollLeft=0
            el.style.scrollSnapType=''
            el.style.scrollBehavior=''
          })
          await page.waitForFunction(()=>document.querySelector('.paginationWorm').style.getPropertyValue('--inset')==='5px')
          const bottom = await page.locator('.eventDots').evaluate(el => el.getBoundingClientRect().bottom)
          assert.ok(Math.abs(bottom - initialShell[2][0]) < 1)
        }
        const title = page.locator('#rail .cardTitle').first()
        const original = await title.textContent()
        await title.evaluate(el => { el.textContent = '超長標題測試'.repeat(30) })
        assert.ok(await title.evaluate(el => {
          const style = getComputedStyle(el)
          return el.clientHeight <= 2 * parseFloat(style.lineHeight) + 1 &&
            el.scrollHeight > el.clientHeight && style.animationName === 'none' && el.tabIndex === -1
        }))
        await title.evaluate((el, value) => { el.textContent = value }, original)
      }
      async function checkTabs(name) {
        const title = page.getByRole('heading', { name, exact: true, level: 2 })
        await title.waitFor()
        assert.equal(await title.evaluate(el => getComputedStyle(el).clipPath !== 'none'), true)
        const tabs = await page.locator('.eventTabs').boundingBox()
        const rail = await page.locator('#rail').boundingBox()
        assert.ok(Math.abs(tabs.x - rail.x) < 1 && Math.abs(tabs.width - rail.width) < 1)
      }
      if (!admin) {
        await navigate('課程')
        await checkTabs('課程')
        await checkSchedule('#rail .courseCard', ['時間','地點','講師'])
        assert.equal(await page.locator('#rail .courseCard .detailMeta').first().innerHTML(), nextLessonSchedule)
        await checkDeck()
        const lesson = page.getByRole('button', {name:/^查看課程：/}).first()
        await lesson.waitFor()
        assert.ok(await main.evaluate(el => Math.abs(el.getBoundingClientRect().right - innerWidth) < 1))
        const before = await lesson.evaluate(el => el.getBoundingClientRect().right)
        const card = page.locator('#rail .courseCard').first()
        const [bounds,hit] = await card.evaluate(el=>[el.getBoundingClientRect(),el.querySelector('.cardOpen').getBoundingClientRect()])
        assert.ok(Math.abs(bounds.width-hit.width)<=2 && Math.abs(bounds.height-hit.height)<=2)
        await lesson.click({position:{x:24,y:24}})
        await page.locator('dialog .courseDetails').waitFor()
        await page.keyboard.press('Escape')
        await page.locator('dialog[open]').waitFor({state:'hidden'})
        await lesson.press('Enter')
        await page.locator('dialog .courseDetails').waitFor()
        await page.keyboard.press('Escape')
        await page.locator('dialog[open]').waitFor({state:'hidden'})
        if (width === 390) {
          await main.evaluate(el => { el.style.maxHeight = '240px'; el.scrollTop = 100 })
          await page.locator('#app.scrolling').waitFor({state:'attached'})
          await page.locator('#app.scrolling').waitFor({state:'detached'})
          await main.evaluate(el => { el.style.maxHeight = '' })
          await page.locator('.eventDots button').last().click()
          await page.locator('.eventDots button:last-of-type[aria-current=true]').waitFor()
          await page.locator('.eventTabs button').last().click()
          await page.locator('.eventDots button:first-child[aria-current=true]').waitFor()
          await page.locator('.eventTabs button').first().click()
          assert.equal(await lesson.evaluate(el => el.getBoundingClientRect().right), before)
          assert.deepEqual(await shell(), initialShell)
        }
      }
      if (admin) {
        const tracks = await page.locator('.formTrack').evaluateAll(nodes => nodes.map(node => {
          const {left,width} = node.getBoundingClientRect()
          return {left,width,row:node.parentElement.clientWidth}
        }))
        assert.ok(tracks.length > 1)
        for (const track of tracks) {
          assert.ok(track.width > track.row / 2)
          assert.ok(Math.abs(track.left - tracks[0].left) < 1)
          assert.ok(Math.abs(track.width - tracks[0].width) < 1)
        }
        await navigate('公告管理')
        await page.getByRole('button', {name:/發布公告/}).first().click()
        await page.locator('#desk [name=t]').fill('活動連結測試')
        await page.locator('#desk [name=b]').fill('請查看活動內容')
        await page.locator('#desk [name=link]').selectOption('event:0')
        await page.locator('#desk [type=submit]').click()
        await navigate('總覽')
        await page.locator('.pair .row').filter({hasText:'活動連結測試'}).click()
        await page.locator('.noticeLink').click()
        await page.locator('dialog .calendarEvent').waitFor()
        await page.keyboard.press('Escape')
        await page.locator('dialog[open]').waitFor({state:'hidden'})
        await navigate('課程管理')
        await page.locator('#courseTable .rowOpen').first().click()
        const coursePreview = page.locator('dialog[open].memberDetail.studentPreview')
        await coursePreview.locator('.previewNote').waitFor()
        assert.equal(await coursePreview.locator(':scope > .flex').evaluate(el => getComputedStyle(el).display), 'grid')
        const previewOutline = coursePreview.locator('.lessonOutline')
        assert.equal(await previewOutline.evaluate(el => el.open), false)
        await previewOutline.locator('summary').press('Enter')
        assert.equal(await previewOutline.evaluate(el => el.open), true)
        assert.equal(await coursePreview.locator('a[download]').evaluate(el => el.inert), true)
        await page.keyboard.press('Escape')
        await coursePreview.waitFor({state:'hidden'})
        await page.getByRole('button', {name:/新增課程/}).first().click()
        await page.locator('#desk [name=day]').fill('2026-12-23')
        await page.locator('#desk [name=a]').fill('18:30')
        await page.locator('#desk [name=b]').fill('20:15')
        assert.match(await page.locator('#lessonPreview').innerText(),/18:30 – 20:15/)
        await page.getByRole('radio',{name:'大班課'}).check()
        assert.equal(await page.locator('#desk [name=kind]:checked').inputValue(),'大班課')
        const addResource = page.locator('#desk #resources + .addQ')
        await addResource.waitFor()
        await addResource.evaluate(el => el.scrollIntoView({block:'center',behavior:'instant'}))
        const footer = page.locator('#desk .editorFooter')
        assert.ok(await footer.evaluate(el => Math.abs(el.getBoundingClientRect().bottom - window.innerHeight) < 2))
        await addResource.click()
        await page.locator('#resources input').first().waitFor()
        await page.locator('#desk textarea[name=practice]').fill('練習第一段')
        // Lesson questionnaires moved into linked forms: the course editor owns no questions.
        assert.equal(await page.locator('#questions').count(), 0)
        assert.ok(await page.locator('#courseRelations').isVisible())
        page.once('dialog', async prompt => {
          assert.equal(prompt.type(), 'confirm')
          await prompt.accept()
        })
        await page.locator('#desk .editorFooter button:not(.btn)').click()
        await page.locator('#desk').waitFor({ state:'detached' })
        if (width === 390) await page.locator('#profile').click()
        await page.getByRole('button', { name: '學員視角', exact: true }).click()
        await page.locator('#previewBanner button').click()
        await navigate('老師管理')
        await page.locator('#teacherManager').getByRole('button',{name:/新增老師/}).waitFor()
        assert.equal(await page.locator('#nav [aria-current=page]').getAttribute('title'),'老師管理')
        await navigate('設定')
        assert.equal(await page.locator('#teacherManager').count(),0)
        await navigate('學員管理')
        const picks = page.locator('.sheet .pick')
        const second = await picks.nth(1).inputValue()
        assert.equal(await page.locator('#memberActions').isVisible(), false)
        await picks.first().check()
        await page.locator('#memberQuery').fill(second)
        await picks.nth(1).check()
        assert.match(await page.locator('#selection').innerText(), /已選 2 人.*未顯示 1 人/)
        await page.locator('#disableMembers').click()
        const undoNotice = page.locator('#flowNotice')
        const undoAction = undoNotice.getByRole('button',{name:'復原',exact:true})
        await undoAction.focus()
        await page.clock.fastForward(7100)
        assert.ok(await undoNotice.isVisible())
        await undoAction.press('Enter')
        await navigate('課程管理')
        await page.locator('#query').fill('test')
        await navigate('學員管理')
        assert.equal(await page.locator('#memberQuery').inputValue(), second)
        await navigate('課程管理')
        assert.equal(await page.locator('#query').inputValue(), 'test')
      }
      await navigate('行事曆')
      const month = page.locator('#chooseMonth')
      await month.selectOption('0')
      const controls = page.locator('#agendaControls')
      await controls.waitFor()
      assert.equal(await controls.locator('select').count(), 0)
      assert.ok(await controls.evaluate(el => el.offsetHeight <= 48), 'calendar controls fit one row')
      const pill = page.locator('.calendar:not(.monthLeaving) .calPill:visible').first()
      await pill.waitFor()
      assert.ok(await pill.evaluate(el => {
        const label = [...el.children].find(child => child.getClientRects().length)
        const offset = label.getBoundingClientRect().left - el.getBoundingClientRect().left
        const style = getComputedStyle(el)
        const dot = getComputedStyle(el, '::before')
        const prefix = dot.display === 'none' || dot.content === 'none' ? 0 : parseFloat(dot.width) + parseFloat(style.columnGap)
        return Math.abs(offset - parseFloat(style.paddingLeft) - prefix) < 1
      }), 'calendar labels start at the left padding')
      const calendarStyle = await page.evaluate(()=>{
        const selectors=['.monthNav','#agendaControls button','.weekRow','.calendar:not(.monthLeaving) .day[aria-current]']
        return selectors.map(selector=>{
          const style=getComputedStyle(document.querySelector(selector))
          return [style.backgroundColor,style.border,style.borderRadius,style.padding]
        })
      })
      if(admin)assert.deepEqual(calendarStyle,memberCalendarStyle)
      else memberCalendarStyle=calendarStyle
      const before = await month.inputValue()
      await page.locator('#nextMonth').click()
      await page.waitForFunction(value => document.querySelector('#chooseMonth')?.value === value, String(Number(before) + 1))
      await page.locator('#prevMonth').click()
      await page.waitForFunction(value => document.querySelector('#chooseMonth')?.value === value, before)
      if (width === 390 && !admin) {
        await page.waitForFunction(() => !document.querySelector('.monthLeaving'))
        const frame = page.locator('.monthFrame')
        const gesture = async (type, x, y) => frame.dispatchEvent(type, {
          pointerId: 11, pointerType: 'touch', isPrimary: true, button: 0, clientX: x, clientY: y
        })
        await gesture('pointerdown', 250, 150)
        await gesture('pointermove', 180, 152)
        const shifted = await frame.locator('.calendar').evaluate(el => !!el.style.translate)
        assert.equal(shifted, reducedMotion !== 'reduce')
        await gesture('pointercancel', 180, 152)
        await page.waitForFunction(() => !document.querySelector('.monthFrame .calendar').style.translate)
        assert.equal(await month.inputValue(), before)
        await gesture('pointerdown', 250, 150)
        await gesture('pointermove', 150, 152)
        await gesture('pointerup', 150, 152)
        await page.waitForFunction(() => document.querySelector('#chooseMonth').value === '1')
        await page.locator('#prevMonth').click()
        await page.waitForFunction(() => document.querySelector('#chooseMonth').value === '0' && !document.querySelector('.monthLeaving'))
        await page.locator('.monthFrame .day.active').first().click()
        const sheet = page.locator('dialog[open]')
        await sheet.waitFor()
        await checkCenteredDialog()
        await sheet.getByRole('button', { name: '關閉', exact: true }).first().click()
        await sheet.waitFor({ state: 'hidden' })
      }
      if (!admin) {
        await page.waitForFunction(() => !document.querySelector('.monthLeaving'))
        const date = page.locator('.monthFrame .day.active').first()
        await date.scrollIntoViewIfNeeded()
        await date.hover()
        await page.mouse.down()
        await page.waitForTimeout(100)
        assert.equal(await date.evaluate(el => getComputedStyle(el).scale !== 'none'), reducedMotion !== 'reduce')
        await page.mouse.up()
        assert.equal(await page.locator('.day.picked,.day[aria-pressed]').count(), 0)
        await page.locator('dialog[open]').waitFor()
        await page.keyboard.press('Escape')
        await page.locator('dialog[open]').waitFor({ state: 'hidden' })
        await page.locator('#nav button').first().click()
        await page.locator('.flowSummary').waitFor()
        assert.equal(await page.locator('#app .hero,dialog[open]').count(), 0)
        const lesson = page.locator('.flowSummary > button:first-child')
        if (await lesson.count()) {
          await lesson.click()
          await page.locator('dialog[open] .courseDetails').waitFor()
          assert.equal(await page.locator('#dialogTitle .cardTitle').count(), 1)
          await page.keyboard.press('Escape')
          await page.locator('dialog[open]').waitFor({state:'hidden'})
        }
      }
      await navigate(admin ? '活動管理' : '活動')
      await month.waitFor({ state: 'hidden' })
      await page.locator('#app,main').filter({ hasText: /活動/ }).first().waitFor({ state: 'visible' })
      if (admin) {
        const card = page.locator('.managedActivities article').first()
        await card.locator('.poster .cardTitle').waitFor()
        await checkSchedule('.managedActivities .gigInfo', ['時間','地點'])
        await card.locator('.pickRow').check()
        assert.equal(await page.locator('#bulkCount').innerText(), '已選 1 項')
        await page.getByRole('button',{name:'取消選取',exact:true}).click()
        assert.equal(await card.locator('.pickRow').isChecked(), false)
        await card.getByRole('button',{name:'學員預覽',exact:true}).click()
        const eventPreview = page.locator('dialog[open].memberDetail.studentPreview')
        await eventPreview.locator('.previewBody .daySlides .calendarEvent').waitFor()
        assert.equal(await eventPreview.locator('.previewBody').getAttribute('tabindex'), '0')
        assert.ok(await eventPreview.locator('.previewBody button').evaluateAll(nodes=>nodes.every(el=>el.inert)))
        assert.equal(await eventPreview.locator('.dayPager').count(), 0)
        await page.keyboard.press('Escape')
        await page.locator('dialog[open]').waitFor({state:'hidden'})
        await card.getByRole('button',{name:'名單',exact:true}).click()
        await page.getByRole('heading',{name:'報名名單',exact:true}).waitFor()
        await page.keyboard.press('Escape')
        await page.locator('dialog[open]').waitFor({state:'hidden'})
        await navigate('公告管理')
        await page.locator('#app .rowOpen').first().click()
        const noticePreview = page.locator('dialog[open].memberDetail.studentPreview')
        await noticePreview.locator('.previewBody .noticeDetail').waitFor()
        assert.ok(await noticePreview.locator('.previewBody button').evaluateAll(nodes=>nodes.every(el=>el.inert)))
        assert.equal(await noticePreview.locator(':scope > .flex').evaluate(el => getComputedStyle(el).display), 'grid')
        await page.keyboard.press('Escape')
        await noticePreview.waitFor({state:'hidden'})
        await navigate('表單管理')
        await page.locator('#app .rowOpen').first().click()
        const formPreview = page.locator('dialog[open] .previewBody[inert] #desk')
        await formPreview.locator('.qbox legend').first().waitFor()
        assert.match(await formPreview.locator('.qbox legend').first().innerText(), /^1．/)
        assert.match(await formPreview.locator('.qbox small').first().innerText(), /必填|選填/)
        assert.equal(await formPreview.locator('[type=submit]').innerText(), '送出回答')
        await page.keyboard.press('Escape')
        await page.locator('dialog[open]').waitFor({state:'hidden'})
      }
      if (!admin) {
        await checkTabs('社團活動')
        await checkSchedule('#rail .gigInfo', ['時間','地點'])
        await checkDeck()
        const ballot=page.locator('#rail .onlineCard').filter({hasText:'下期想加開'})
        await ballot.locator('.cardOpen').click()
        await page.locator('dialog[open] .ballot').waitFor()
        await page.keyboard.press('Escape')
        await page.locator('dialog[open]').waitFor({state:'hidden'})
        const concert=page.locator('#rail article').filter({has:page.getByRole('heading',{name:'冬日小唱會',exact:true})})
        assert.equal(await concert.locator('button').count(),1)
        const open=concert.locator('.cardOpen')
        await open.click({position:{x:24,y:24}})
        const event=page.locator('dialog[open] .calendarEvent')
        await event.locator('.eventVote').waitFor()
        await event.getByRole('button',{name:'我要報名'}).click()
        assert.match(await concert.locator('.cardStage').innerText(),/已報名/)
        await open.press('Enter')
        await event.getByRole('button',{name:'取消報名'}).click()
        assert.equal(await concert.locator('.cardStage').innerText(),'開放報名')
        const tabs = page.locator('.eventTabs button')
        const dots = page.locator('.eventDots button')
        const cards = page.locator('#rail article')
        assert.equal(await dots.count(), await cards.count())
        assert.equal(await dots.first().isVisible(), width <= 860)
        if (width <= 860) {
          await dots.last().click()
          await page.locator('.eventDots button:last-of-type[aria-current=true]').waitFor()
          await page.locator('#rail').press('ArrowLeft')
          await page.locator('.eventDots button:nth-last-of-type(2)[aria-current=true]').waitFor()
        }
        await tabs.last().click()
        if (await cards.count() < 2) assert.equal(await dots.count(), 0)
        await tabs.first().click()
        assert.equal(await dots.first().getAttribute('aria-current'), 'true')
        assert.equal(await tabs.first().getAttribute('aria-pressed'), 'true')
        assert.equal(await page.locator('#nav [aria-current=page]').count(), 1)
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
      }
      assert.deepEqual(errors, [])
      console.log('PASS', engine.name(), width, reducedMotion, admin ? 'admin' : 'member')
      await page.close()
    }
  }
} finally {
  server.close()
  await browser?.close()
}

async function checkPlayground(browser,url){
  const page=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'})
  page.setDefaultTimeout(5000)
  const errors=[]
  page.on('pageerror',error=>errors.push(error.message))
  await page.goto(url)
  await page.evaluate(()=>{
    localStorage.setItem('asusing_public_demo_v1','untouched')
    sessionStorage.setItem('draft','untouched')
  })
  await page.locator('.playEntry').click()
  await page.waitForURL(url+'?demo=play')
  await page.goto(url+'?demo=play&scene=open')
  const trigger=page.locator('#playTrigger')
  const panel=page.locator('.playPanel')
  async function switchTo(user){
    await trigger.click()
    await panel.locator('select').selectOption(user)
    await panel.locator('.btn').click()
  }
  await switchTo('Demo01')
  await page.locator('.flowSummary button').first().click()
  await page.getByRole('button',{name:'申請請假'}).click()
  await page.locator('#lf [name=why]').fill('示範請假')
  await page.locator('#lf [name=contact]').fill('虛構聯絡人')
  await page.locator('#lf .btn').click()
  await page.locator('#leaveConfirmation').waitFor()
  await page.keyboard.press('Escape')
  await page.setViewportSize({width:1366,height:844})
  await switchTo('Demo10')
  assert.doesNotMatch(await page.locator('.flowSummary').innerText(),/已請假/)
  await switchTo('')
  await page.getByRole('button',{name:/待確認請假/}).click()
  await page.locator('.leaveReview').click()
  await switchTo('Demo01')
  await page.locator('.flowSummary button').first().click()
  assert.match(await page.locator('.leaveStatus').innerText(),/管理員已確認/)
  await page.reload()
  await switchTo('Demo01')
  assert.doesNotMatch(await page.locator('.flowSummary').innerText(),/已請假/)
  await page.setViewportSize({width:360,height:740})
  for(const [label,id] of [['投票結束','closed'],['全站空白','empty']]){
    await trigger.click()
    await panel.getByRole('button',{name:label}).click()
    page.once('dialog',dialog=>dialog.accept())
    await panel.locator('.btn').click()
    await page.waitForURL(url+'?demo=play&scene='+id)
    if(id==='closed')assert.match(await page.locator('.metrics').innerText(),/待確認請假\s*1/)
    await switchTo(id==='empty'?'#guest':'Demo01')
    if(id==='empty')assert.match(await page.locator('.flowSummary').innerText(),/尚未排課/)
    else{
      await page.locator('.updates .row').first().click()
      await page.locator('.noticeLink').click()
      assert.match(await page.locator('.ballot').innerText(),/已截止/)
      await page.keyboard.press('Escape')
    }
  }
  await trigger.click()
  page.once('dialog',dialog=>dialog.accept())
  await panel.getByRole('button',{name:'結束體驗'}).click()
  await page.locator('.playEntry').waitFor()
  assert.deepEqual(await page.evaluate(()=>[Object.entries(localStorage),Object.entries(sessionStorage)]),
    [[['asusing_public_demo_v1','untouched']],[['draft','untouched']]])
  assert.deepEqual(errors,[])
  await page.close()
  console.log('PASS playground role changes, scenarios and storage isolation')
}

async function checkScheduling(browser,url){
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,reducedMotion:'reduce'})
  page.setDefaultTimeout(5000)
  const errors=[]
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  await page.goto(url+'?demo=play')
  await page.evaluate(()=>go(12))
  const manager=page.locator('#teacherManager')
  await manager.getByText('＋ 新增老師').click()
  await manager.getByLabel('老師姓名').fill('測試講師')
  await manager.getByText('儲存老師').click()
  await manager.getByText('測試講師',{exact:true}).waitFor()
  await page.evaluate(()=>{go(7);build()})
  const desk=page.locator('#desk')
  await desk.locator('[name=title]').fill('分班練習')
  await desk.locator('[name=day]').fill('2027-09-01')
  await desk.locator('[name=scope]').selectOption('A')
  await desk.getByLabel('測試講師').check()
  await desk.getByLabel('搜尋老師').fill('另一位老師')
  await desk.getByText(/立即新增/).click()
  assert.equal(await desk.locator('[name=teacherIds]:checked').count(),2)
  await desk.locator('[type=submit]').click()
  await desk.waitFor({state:'hidden'})
  const lesson=await page.evaluate(()=>db.courses.length-1)
  await page.evaluate(i=>build(i,true),lesson)
  await desk.locator('.scheduleWarnings').waitFor()
  await desk.locator('[type=submit]').click()
  const dialog=page.locator('.scheduleConfirm')
  await dialog.waitFor()
  assert.ok(await dialog.locator('.btn').isDisabled())
  assert.match(await dialog.innerText(),/同一老師/)
  await dialog.getByText('返回調整').click()
  await dialog.waitFor({state:'hidden'})
  assert.equal(await page.evaluate(()=>db.courses.length),lesson+1)
  page.once('dialog',prompt=>prompt.accept())
  await page.evaluate(()=>{closeEditor();eventEdit()})
  await desk.locator('[name=name]').fill('活動練習')
  await desk.locator('[name=d]').fill('2027-09-01')
  await desk.locator('[name=scope]').selectOption('en')
  assert.equal(await desk.locator('.scheduleWarnings').count(),0)
  await desk.getByLabel('測試講師').check()
  await desk.locator('.scheduleWarnings').waitFor()
  await desk.locator('[type=submit]').click()
  await dialog.locator('[type=checkbox]').check()
  await dialog.locator('.btn').click()
  await desk.waitFor({state:'hidden'})
  assert.match(await page.evaluate(()=>eventMeta(shows.at(-1))),/測試講師/)
  await page.evaluate(()=>eventEdit(shows.length-1))
  assert.equal(await desk.locator('[name=teacherIds]:checked').count(),1)
  await desk.getByLabel('測試講師').uncheck()
  await desk.locator('.scheduleWarnings').waitFor({state:'hidden'})
  await desk.locator('[name=b]').fill('22:15')
  await desk.locator('.rescheduleHint').waitFor()
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  await desk.locator('[type=submit]').click()
  await desk.waitFor({state:'hidden'})
  await page.evaluate(()=>go(12))
  await manager.getByRole('button',{name:'編輯 測試講師'}).click()
  await manager.getByLabel('啟用').uncheck()
  await manager.getByText('儲存老師').click()
  await manager.getByText(/測試講師/).first().waitFor()
  await page.evaluate(i=>{go(7);build(i)},lesson)
  assert.equal(await desk.locator('[name=teacherIds]:checked').count(),2)
  await page.evaluate(i=>{closeEditor();build(i,true)},lesson)
  assert.equal(await desk.locator('[name=teacherIds]:checked').count(),1)
  await desk.locator('[name=title]').fill('草稿課程')
  await page.evaluate(()=>{
    const draft=JSON.parse(services.drafts.read(lessonDraft.key))
    draft.version=2
    draft.values.splice(5,0,'另一位老師')
    draft.values[7]='16:10'
    services.drafts.write(lessonDraft.key,JSON.stringify(draft))
    build(db.courses.length-1,true)
  })
  await desk.locator('[data-resume]').click()
  assert.equal(await desk.locator('[name=a]').inputValue(),'16:10')
  assert.equal(await desk.locator('[name=teacherIds]:checked').count(),1)
  assert.deepEqual(errors,[])
  await page.close()
  console.log('PASS teacher management, co-teaching, copy and event conflict overrides')
}
