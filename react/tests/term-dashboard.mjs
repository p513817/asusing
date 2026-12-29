import assert from 'node:assert/strict'

async function checkPlotMotion(p){
 const ready=selector=>p.locator(selector+'[data-motion=ready]').first().waitFor()
 const panel=name=>p.getByRole('button',{name,exact:true})
 assert.equal(await p.locator('.plot[data-motion]').count(),0)
 assert.ok(await p.locator('.participation').isVisible())
 assert.equal(await panel('日常追蹤').getAttribute('aria-pressed'),'true')
 await panel('學期進度').click()
 assert.equal(await p.locator('.termRing strong').innerText(),'28%')
 // Slow the GSAP clock so we can inspect an intermediate frame even on busy runners.
 await p.evaluate(()=>{window.gsap.globalTimeline.timeScale(.1)})
 try{
  await p.emulateMedia({reducedMotion:'no-preference'})
  await ready('.progressPlot')
  await p.waitForFunction(()=>parseInt(document.querySelector('.termRing strong').dataset.frame)>0)
  const [label,arc]=await p.evaluate(()=>[
   parseInt(document.querySelector('.termRing strong').dataset.frame),
   parseFloat(document.querySelector('.termRing circle+circle').style.strokeDasharray)
  ])
  assert.equal(label,Math.floor(arc))
  assert.ok(arc>0&&arc<28)
  assert.equal(await p.locator('.monthPlot').getAttribute('data-motion'),'waiting')
  await p.locator('.monthPlot').scrollIntoViewIfNeeded()
  await ready('.monthPlot')
  assert.equal(await p.locator('.comparison[data-motion=ready]').count(),0)
  await panel('班級師資').press('Enter')
  await ready('.comparison')
  await panel('日常追蹤').click()
  await panel('學期進度').click()
  await panel('日常追蹤').click()
  await ready('.participation')
  assert.equal(await p.locator('.comparison[data-motion=ready]').count(),0)
  await p.locator('.issuePlot').scrollIntoViewIfNeeded()
  await ready('.issuePlot')
 }finally{
  await p.evaluate(()=>{window.gsap.globalTimeline.timeScale(1)})
  await p.emulateMedia({reducedMotion:'reduce'})
 }
 await p.waitForFunction(()=>!document.querySelector('.plot[data-motion],.termRing [data-frame]'))
 await panel('學期進度').click()
 assert.equal(await p.locator('.termRing circle+circle').evaluate(el=>el.style.strokeDasharray),'')
 assert.equal(await p.locator('.termGrid').evaluate(el=>el.getAnimations({subtree:true}).length),0)
}

export async function checkTermDashboard(browser,url){
 const p=await browser.newPage({viewport:{width:320,height:568},hasTouch:true,reducedMotion:'reduce'})
 p.setDefaultTimeout(8000)
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 const click=name=>p.getByRole('button',{name,exact:true}).click()
 const submit=()=>p.locator('#desk button[type=submit]').click()
 const board=()=>p.evaluate(()=>{
  const {start,end,total,done,cancelled,minutes}=dashboard()
  return {start,end,total,done,cancelled,minutes}
 })
 try{
  await p.goto(url+'?demo=play&scene=full')
  const initial=await board()
  assert.equal(initial.total,40)
  assert.equal(initial.done,11)
  await checkPlotMotion(p)
  await click('班級師資')
  for(const name of ['老師下一頁','老師上一頁']){
   const button=p.getByRole('button',{name})
   await button.press('Enter')
   assert.equal(await button.getAttribute('aria-disabled'),'true')
   assert.ok(await button.evaluate(el=>el===document.activeElement))
   await p.keyboard.press('Enter')
   assert.equal(await p.locator('.comparison').last().locator('.plotPager span').innerText(),name==='老師下一頁'?'2 / 2':'1 / 2')
  }
  await click('學期進度')
  const shared=await p.evaluate(()=>{
   const i=ids().find(i=>canCourse(i)&&db.courses[i][3]==='all'&&db.courses[i][0]>=db.termRange.start)
   const previous=meta(i).teacherIds
   const before=dashboard()
   meta(i).teacherIds=db.teachers.slice(0,2).map(t=>t.id)
   const after=dashboard()
   meta(i).teacherIds=previous
   return [before.minutes,after.minutes,after.groups.every(g=>g.done>0),after.teachers.slice(0,2).every(t=>t.minutes>=120)]
  })
  assert.deepEqual(shared,[initial.minutes,initial.minutes,true,true])
  await click('本期課表')
  assert.equal(await p.locator('.gridPager [role=status]').innerText(),'40 筆')
  await p.evaluate(()=>go(6))
  await click('日常追蹤')
  const teacherIssue=p.locator('.issuePlot button').filter({hasText:'未指定老師'})
  const count=parseInt(await teacherIssue.locator('b').innerText())
  await teacherIssue.click()
  assert.equal(await p.locator('.gridPager [role=status]').innerText(),count+' 筆')
  await p.evaluate(()=>go(6))
  await click('學期設定')
  await p.locator('[name=start]').fill('2027-05-01')
  await p.locator('[name=end]').fill('2027-04-30')
  await submit()
  await p.locator('.fieldError').waitFor()
  assert.deepEqual(await board(),initial)
  await p.locator('[name=end]').fill('2027-05-31')
  await p.evaluate(()=>{window.oldSave=services.state.save;services.state.save=()=>false})
  await submit()
  await p.locator('#err').getByText(/儲存失敗/).waitFor()
  assert.deepEqual(await board(),initial)
  await p.evaluate(()=>{services.state.save=window.oldSave})
  await submit()
  assert.deepEqual(await board(),{start:'2027-05-01',end:'2027-05-31',total:5,done:1,cancelled:0,minutes:120})
  await p.evaluate(()=>{
   const first=ids().find(i=>canCourse(i)&&db.courses[i][0].startsWith('2027-05'))
   meta(first).cancel=true
   for(let n=1;n<=60;n++){
    db.groups.push([]);db.codes.push('test'+n);db.labels.push('相同前綴名稱的測試班級'+n)
    db.teachers.push({id:'person'+n,name:'測試老師'+n,active:true})
   }
   render()
  })
  assert.equal((await board()).cancelled,1)
  assert.equal((await board()).done,0)
  await click('班級師資')
  for(const name of ['班級','老師']){
   const area=p.locator('.comparison').filter({hasText:name})
   assert.equal(await area.locator('.plotRow').count(),4)
   const height=await area.evaluate(el=>el.offsetHeight)
   await click(name+'下一頁')
   if(name==='班級'){
    assert.ok(await area.locator('.plotRow>span:first-child').evaluateAll(labels=>labels.every(el=>el.scrollWidth<=el.clientWidth)))
    await area.getByRole('searchbox').fill('測試班級60')
    assert.equal(await area.locator('.plotRow').count(),1)
    await area.getByRole('searchbox').fill('')
   }else{
    assert.equal(await area.getByRole('searchbox').count(),0)
    assert.equal(await area.locator('.plotPager span').innerText(),'2 / 17')
   }
   assert.equal(await area.evaluate(el=>el.offsetHeight),height)
   await area.locator('.plotSwitch button').last().press('Enter')
   assert.ok(await area.evaluate(el=>el.scrollWidth<=el.clientWidth))
  }
  await p.goto(url+'?demo=play&scene=empty')
  assert.equal((await board()).total,0)
  assert.equal(await p.locator('.termRing strong').textContent(),'—')
  for(const [done,expected] of [[0,'0%'],[1,'<1%'],[201,'>99%'],[202,'100%']]){
   await p.evaluate(done=>{
    const model=present()
    Object.assign(model.view,{done,total:202})
    window.studio.paint(model,[])
   },done)
   assert.equal(await p.locator('.termRing strong').textContent(),expected)
  }
  await p.goto(url)
  await p.evaluate(()=>{authenticate('DemoStaff','DemoStaff');go(11)})
  await click('學期設定')
  await p.locator('[name=term]').fill('跨年班')
  await p.locator('[name=start]').fill('2026-12-31')
  await p.locator('[name=end]').fill('2027-01-01')
  await submit()
  await p.reload()
  await p.evaluate(()=>authenticate('DemoStaff','DemoStaff'))
  assert.equal(await p.locator('.termHeading h2').textContent(),'跨年班')
  assert.equal((await board()).start,'2026-12-31')
  assert.equal((await board()).end,'2027-01-01')
  await click('學期進度')
  await click('2027')
  assert.equal(await p.locator('.monthColumns small').innerText(),'1')
  assert.deepEqual(errors,[])
  console.log('PASS term ranges, rollback, persistence, course filters, large rosters and empty dashboard')
 }finally{await p.close()}
}
