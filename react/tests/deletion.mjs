import assert from 'node:assert/strict'

export async function checkDeletion(browser,url,width=390,reducedMotion='reduce'){
  const page=await browser.newPage({viewport:{width,height:810},hasTouch:width<=390,reducedMotion})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.setDefaultTimeout(6500)
  const dialog=page.locator('.deletionDialog')
  const button=name=>dialog.getByRole('button',{name,exact:true})
  const event=dialog.getByRole('checkbox',{name:/^午後合唱排練/})
  const form=dialog.getByRole('checkbox',{name:/^合唱排練聲部調查/})
  const close=async()=>{
    await page.keyboard.press('Escape')
    await dialog.waitFor({state:'detached'})
  }
  const confirm=async()=>{
    await button('確認刪除').click()
    await dialog.waitFor({state:'detached'})
  }
  try{
    await page.goto(url+'?demo=play&scene=full')
    const data=await page.evaluate(()=>{
      go(7)
      const [course,other]=ids().filter(canCourse)
      const event=shows.findIndex(s=>s[1]==='午後合唱排練'),form=shows[event][11]
      db.relations.push(['course:'+course,'event:'+event],['form:'+form,'course:'+other])
      db.news.push(['2027-05-17','公告','請填聲部調查','調查',false,'form:'+form])
      return {course,other,event,form}
    })
    const snapshot=()=>page.evaluate(()=>JSON.stringify(db))
    const before=await snapshot()
    const start=()=>page.evaluate(i=>removeCourses([i]),data.course)
    await page.locator('#courseTable .pickRow[value="'+data.course+'"]').check()
    await page.locator('[data-fn=removeCourses]').click()
    await dialog.waitFor()
    assert.equal(await dialog.locator(':checked').count(),0)
    assert.equal(await form.count(),0)
    await event.focus()
    await page.keyboard.press('Space')
    await form.check()
    assert.match(await dialog.innerText(),/共用中/)
    await event.uncheck()
    assert.equal(await form.count(),0)
    await event.check()
    assert.equal(await form.isChecked(),false)
    await form.check()
    await button('查看影響').click()
    await button('上一步').waitFor()
    assert.match(await dialog.innerText(),/清除 3 份表單回覆/)
    assert.match(await dialog.innerText(),/請填聲部調查/)
    assert.equal(await dialog.evaluate(el=>el.scrollWidth<=el.clientWidth+1&&el.querySelector('h2')===document.activeElement),true)
    if(reducedMotion==='reduce')assert.equal(await dialog.evaluate(el=>getComputedStyle(el).transform),'none')
    await button('上一步').click()
    assert.ok(await event.isChecked()&&await form.isChecked())
    await close()
    assert.equal(await snapshot(),before)
    await page.evaluate(i=>removeForms([i]),data.form)
    await button('確認刪除').waitFor()
    assert.equal(await dialog.getByRole('checkbox').count(),0)
    assert.match(await dialog.innerText(),/午後合唱排練/)
    await close()
    await page.evaluate(i=>removeShows([i]),data.event)
    await button('查看影響').click()
    await button('確認刪除').waitFor()
    assert.match(await dialog.innerText(),/學員將無法開啟/)
    await close()
    await start()
    await event.check()
    await form.check()
    await button('查看影響').click()
    await confirm()
    assert.deepEqual(await page.evaluate(({course,other,event,form})=>[
      meta(course).removed,!!meta(other).removed,shows[event][10],meta(form).removed,
      submissions(form).length,db.news.at(-1)[5],db.rsvp[event].length,shows[event][11]
    ],data),[true,false,true,true,0,'',3,null])
    assert.deepEqual(errors,[])
    console.log('PASS deletion scope, shared form, navigation and cascade',width,reducedMotion)
  }finally{await page.close()}
}
