import assert from 'node:assert/strict'

export async function checkDialogs(browser,url){
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true})
  page.setDefaultTimeout(7000)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  try{
    await page.goto(url+'?demo=play&scene=full')
    await page.evaluate(()=>go(7))
    // Freeze GSAP to check geometry during the actual tween, independent of CPU speed.
    await page.locator('.fabTrigger').waitFor()
    await page.evaluate(()=>{gsap.globalTimeline.pause()})
    for(const [trigger,selector] of [
      ['.fabTrigger','.courseFilePage'],
      ['.gridMenuButton','dialog.gridDialog']
    ]){
      const button=page.locator(trigger)
      await button.focus()
      await page.keyboard.press('Enter')
      if(trigger==='.fabTrigger'){
        const menu=page.locator('.fabMenu:popover-open')
        await menu.waitFor()
        await menu.evaluate(async el=>{await Promise.allSettled(el.getAnimations().map(a=>a.finished))})
        const box=await menu.boundingBox(),anchor=await button.boundingBox()
        assert.ok(box.x<anchor.x&&box.y+box.height<=anchor.y)
        assert.equal(await page.locator('dialog[open]').count(),0)
        await menu.getByRole('menuitem',{name:'匯入 Excel'}).press('Enter')
        await menu.waitFor({state:'detached'})
        await page.locator(selector).waitFor()
        assert.equal(await page.locator('dialog[open]').count(),0)
        await page.keyboard.press('Escape')
        await page.locator(selector).waitFor({state:'detached'})
        await page.locator('.fabTrigger:focus').waitFor()
        continue
      }
      const dialog=page.locator(selector)
      await dialog.waitFor({state:'attached'})
      const state=await dialog.evaluate(el=>{
        const tween=gsap.getTweensOf(el)[0]
        tween.progress(.5)
        const b=el.getBoundingClientRect()
        return {duration:tween.duration(),opacity:Number(getComputedStyle(el).opacity),
          center:b.top+b.height/2,scale:b.width/el.offsetWidth}
      })
      assert.equal(state.duration,.4)
      assert.ok(state.opacity>0&&state.opacity<1)
      assert.ok(Math.abs(state.center-422)<1&&state.scale<1)
      await page.keyboard.press('Escape')
      await page.locator(selector+'[data-dismissing]').waitFor({state:'attached'})
      assert.equal(await dialog.evaluate(el=>{
        const exit=gsap.getTweensOf(el).at(-1)
        exit.progress(1)
        return exit.duration()
      }),.2)
      await dialog.waitFor({state:'detached'})
      assert.ok(await button.evaluate(el=>el===document.activeElement))
    }
    await page.evaluate(()=>termEdit())
    await page.keyboard.press('Escape')
    await page.locator('#modal[data-dismissing]').waitFor({state:'attached'})
    await page.emulateMedia({reducedMotion:'reduce'})
    await page.locator('#modal').waitFor({state:'hidden'})
    await page.evaluate(()=>{gsap.globalTimeline.resume();termEdit()})
    const modal=page.locator('#modal[open]')
    await modal.waitFor()
    assert.ok(await modal.evaluate(el=>!el.style.transform&&!el.style.opacity&&
      getComputedStyle(el,'::backdrop').animationName==='none'&&!gsap.getTweensOf(el).length))
    await page.keyboard.press('Escape')
    await modal.waitFor({state:'detached'})
    // Keep row actions clear of the fixed header and floating button on short screens.
    await page.setViewportSize({width:568,height:320})
    const row=page.locator('.rowMore').first()
    await row.tap()
    const actions=page.locator('.rowPopup')
    await actions.waitFor()
    const box=await actions.boundingBox(),anchor=await row.boundingBox()
    assert.ok(box.x>=0&&box.x+box.width<=anchor.x&&box.y>=64&&box.y+box.height<=250)
    assert.ok(await actions.evaluate(el=>el.scrollHeight<=el.clientHeight))
    await row.tap()
    await actions.waitFor({state:'detached'})
    await page.setViewportSize({width:390,height:844})
    await page.locator('#courseTable .rowOpen').filter({hasText:'森光創藝團隊'}).tap()
    const title=page.locator('#dialogTitle .cardTitle')
    assert.equal(await title.innerText(),'森光創藝團隊 · 饒舌主題')
    assert.equal(await page.locator('#modal .dayTags .tentativeTag').innerText(),'暫定')
    for(const width of [320,390,414,1366]){
      await page.setViewportSize({width,height:844})
      assert.ok(await title.evaluate(el=>el.scrollWidth<=el.clientWidth&&
        el.offsetHeight<=parseFloat(getComputedStyle(el).lineHeight)+1),'course title at '+width)
    }
    await page.keyboard.press('Escape')
    await title.waitFor({state:'hidden'})
    await page.setViewportSize({width:390,height:844})
    await page.evaluate(()=>go(1))
    await page.locator('.calendarActions .scheduleFab').click()
    const tools=await page.locator('.schedulePanel:popover-open').boundingBox()
    const fab=await page.locator('.calendarActions .scheduleFab').boundingBox()
    assert.ok(tools.x>=0&&tools.x<fab.x&&tools.y+tools.height<=fab.y)
    await page.locator('.filterIcon').click()
    const filter=page.locator('dialog.scheduleDialog[open]')
    await filter.waitFor()
    const teacher=filter.getByLabel('篩選老師')
    await teacher.locator('xpath=ancestor::*[contains(@class,"choice__control")]').click()
    const option=filter.locator('[role=option] [data-choice]').nth(1)
    const selection=await option.innerText()
    await option.click()
    for(const width of [390,760,761,1366,320]){
      await page.setViewportSize({width,height:844})
      const box=await filter.boundingBox()
      assert.ok(await filter.getByText(selection,{exact:true}).isVisible())
      assert.ok(Math.abs(box.y*2+box.height-844)<=1)
      assert.ok(box.x>=0&&box.x+box.width<=width+1)
    }
    await page.mouse.click(10,50)
    await filter.waitFor({state:'detached'})
    assert.deepEqual(errors,[])
    console.log('PASS dialog placement, focus, interrupted motion and reduced motion')
  }finally{await page.close()}
}
