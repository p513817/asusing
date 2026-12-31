import assert from 'node:assert/strict'
import {tag,version,releaseInfo} from '../scripts/version.mjs'

export async function checkHeaders(browser,url){
  const page=await browser.newPage({viewport:{width:329,height:771},hasTouch:true,reducedMotion:'reduce'})
  const errors=[]
  page.setDefaultTimeout(7000)
  page.on('pageerror',e=>errors.push(e.message))
  const [number,beta]=tag.split('-beta.')
  async function checkTag(node){
    assert.equal(await node.textContent(),number+(beta?'Beta':''))
    assert.equal(await node.locator('.betaPill').count(),Number(!!beta))
    assert.ok(await node.evaluate(el=>el.scrollWidth<=el.clientWidth+1&&el.offsetHeight<38))
  }
  async function checkVersion(admin=false,menu=false,unread=false){
    const entry=page.locator((menu?'dialog[open] ':'#app ')+'.versionInfo')
    await checkTag(entry.locator('.versionTag'))
    assert.equal(await entry.locator('.versionUnread').count(),Number(unread))
    await entry.tap()
    const notes=releaseInfo()
    if(menu||admin){
      const view=page.locator('#versionPage')
      await view.waitFor()
      assert.equal(await page.locator('dialog[open]').count(),0)
      assert.equal(await view.locator('h1').textContent(),'版本資訊')
      await checkTag(view.locator('.releaseItem .versionTag').first())
      assert.doesNotMatch(await view.innerText(),/-beta\./)
      assert.ok(await view.evaluate(el=>el.scrollWidth<=el.clientWidth+1))
      assert.doesNotMatch(await view.innerText(),/建置編號|\*\*|\b[a-f0-9]{8,40}\b/)
      const first=view.locator('.releaseItem').first()
      assert.equal(await view.locator('.releasePreview').count(),0)
      assert.equal(await view.locator('.releaseTools').count(),Number(notes.history.length>1))
      if(notes.history.length===1)assert.equal(await first.evaluate(el=>getComputedStyle(el,'::after').display),'none')
      const editions=notes.history.filter(r=>beta?r.tag.startsWith(number+'-beta.'):r.tag===tag)
      const expected=editions.flatMap(r=>admin?r.staff:r.members)
      assert.deepEqual((await first.locator('li p').allTextContents()).sort(),expected.map(item=>item.text).sort())
      assert.equal(await first.locator('.betaEarlier').count(),editions.length-1)
      assert.equal(await first.locator('.betaEarlier [aria-expanded=true]').count(),0)
      if(beta)assert.deepEqual(await first.locator('.releaseBody .betaPill').allTextContents(),
        editions.map(r=>'Beta '+r.tag.split('-beta.')[1]))
      const toggle=first.locator('h2 button')
      await toggle.press('Enter')
      assert.equal(await toggle.getAttribute('aria-expanded'),'false')
      await toggle.press('Space')
      assert.equal(await toggle.getAttribute('aria-expanded'),'true')
      await view.getByRole('button',{name:'返回上一頁'}).click()
      await view.waitFor({state:'detached'})
      await entry.waitFor()
      assert.ok(await entry.evaluate(el=>el===document.activeElement))
    }else{
      const info=page.locator('dialog[open]:has(.versionNotes)')
      await info.waitFor()
      await checkTag(info.locator('h2 .versionTag'))
      assert.deepEqual(await info.locator('li').allTextContents(),notes.highlights.map(item=>item.title+item.text))
      await page.keyboard.press('Escape')
      await info.waitFor({state:'hidden'})
    }
    assert.equal(await entry.locator('.versionUnread').count(),0)
  }
  try{
    await page.goto(url)
    assert.equal(await page.locator('meta[name=app-version]').getAttribute('content'),version)
    await page.locator('#loginUser').fill('Demo01')
    await checkVersion()
    assert.equal(await page.locator('#loginUser').inputValue(),'Demo01')
    await page.evaluate(()=>authenticate('Demo01','Demo01'))
    await page.locator('#profile').tap()
    await checkVersion(false,true,true)
    await page.keyboard.press('Escape')
    await page.locator('#profile').tap()
    await checkVersion(false,true)
    await page.keyboard.press('Escape')
    await page.evaluate(()=>{authenticate('DemoStaff','DemoStaff');go(11)})
    await page.locator('#profile').tap()
    await checkVersion(true,true,true)
    await page.keyboard.press('Escape')
    await checkVersion(true)
    await page.goto(url+'?demo=play&scene=full')
    const menu=page.locator('#mobile')
    const main=page.locator('#app')
    await menu.tap()
    await page.locator('#nav').getByRole('button',{name:'課程管理'}).tap()
    await page.locator('#query').waitFor()
    assert.ok(await main.evaluate(el=>document.activeElement===el))
    assert.equal(await main.evaluate(el=>getComputedStyle(el).outlineStyle),'none')
    await menu.press('Enter')
    await page.locator('#collapse:focus').waitFor()
    await page.keyboard.press('Escape')
    await page.locator('#mobile:focus').waitFor()
    assert.equal(await menu.evaluate(el=>getComputedStyle(el).outlineWidth),'2px')
    await page.setViewportSize({width:1280,height:771})
    await page.locator('#nav').getByRole('button',{name:'學員管理'}).press('Enter')
    await page.locator('#app:focus').waitFor()
    await page.locator('#memberQuery').focus()
    await page.setViewportSize({width:329,height:771})
    await menu.waitFor()
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))
    assert.ok(await page.locator('#memberQuery').evaluate(el=>document.activeElement===el))
    await page.evaluate(()=>go(6))
    const range=await page.locator('.termHeading span').innerText()
    const demo=page.getByRole('button',{name:/Demo 體驗中心.*完整體驗/})
    assert.equal((await demo.innerText()).trim(),'Demo')
    await demo.tap()
    await page.locator('dialog.playPanel').waitFor()
    assert.equal(await page.locator('.playPanel .versionInfo').count(),0)
    await page.keyboard.press('Escape')
    await page.locator('dialog.playPanel').waitFor({state:'hidden'})
    await page.locator('#profile').tap()
    await page.getByRole('dialog',{name:'管理員',exact:true}).waitFor()
    await checkVersion(true,true,true)
    await page.locator('.profilePanel .settings').tap()
    await page.locator('.aboutClub .versionInfo').waitFor()
    assert.equal(await page.locator('.aboutClub h3').innerText(),'關於 ASUSING')
    assert.equal(await page.locator('.card:has(.settingList) .versionInfo').count(),0)
    assert.equal(await page.locator('.termHelp').innerText(),range)
    await page.locator('.settingList').getByText('Demo 體驗中心').click()
    await page.locator('dialog.playPanel').waitFor()
    await page.keyboard.press('Escape')
    await page.locator('dialog.playPanel').waitFor({state:'hidden'})
    await page.locator('.settingList').getByText('重設體驗').click()
    await page.getByText('重設體驗？',{exact:true}).waitFor()
    await page.keyboard.press('Escape')
    await page.locator('dialog[open]').waitFor({state:'hidden'})
    await checkVersion(true)
    assert.equal(await page.locator('#nav').getByText('投票管理').count(),0)
    await page.evaluate(()=>go(4))
    await page.getByRole('button',{name:'新增表單',exact:true}).tap()
    await page.getByRole('heading',{name:'新增表單',level:1}).waitFor()
    assert.ok(await main.evaluate(el=>document.activeElement===el))
    await page.locator('#desk .editorFooter').getByText('取消').tap()
    await page.getByRole('heading',{name:'表單管理',level:1}).waitFor()

    for(const width of [320,390,761,1440]){
      await page.setViewportSize({width,height:800})
      const failures=await page.evaluate(()=>{
        const issues=[]
        const bar=document.querySelector('body>header .wrap')
        const profile=document.querySelector('#profile')
        const trigger=document.querySelector('#playTrigger')
        if(trigger.offsetWidth<44||trigger.offsetHeight<44||trigger.innerText.trim()!=='Demo')issues.push('Demo button')
        const check=title=>{
          const heading=bar.querySelector('#adminPage h1')
          if(heading?.textContent!==title||document.querySelector('#app .adminHeading')||
             document.querySelector('#app').getAttribute('aria-label')!==title||!document.title.startsWith(title+' · ')){
            issues.push(title+' title')
          }
          const mobile=innerWidth<=760
          if((profile.querySelector('span').offsetWidth<=1)!==mobile||profile.offsetWidth<44||
             profile.offsetHeight<44||bar.scrollWidth>bar.clientWidth+1||bar.offsetHeight>66||
             (heading&&heading.getBoundingClientRect().right>trigger.getBoundingClientRect().left)){
            issues.push(title+' layout')
          }
        }
        for(const i of adminRoutes){
          go(i)
          check(i===0?'管理總覽':i===11?'系統設定':adminNames[i])
        }
        const form=ids().find(i=>meta(i).standalone)
        const poll=db.polls.push(['測試投票',1,['甲','乙'],[0,0],'2099-01-01','all'])-1
        for(const [section,title,open] of [
          [7,'新增課程',()=>build()],[7,'編輯課程',()=>build(0)],[7,'複製課程',()=>build(0,true)],
          [9,'新增表單',()=>build(-1,false,true)],[9,'編輯表單',()=>build(form)],[9,'複製表單',()=>build(form,true)],
          [9,'編輯投票',()=>editLegacyPoll(poll)],
          [3,'新增活動',()=>eventEdit()],[3,'編輯活動',()=>eventEdit(0)],[3,'複製活動',()=>eventEdit(0,undefined,true)],
          [5,'發布公告',()=>edit()],[5,'編輯公告',()=>edit(false,0)],
          [12,'新增老師',()=>editTeacher()],[12,'編輯老師',()=>editTeacher(0)],[8,'批次新增學員',()=>bulkAdd()]
        ]){
          go(section)
          open()
          check(title)
          if(!document.querySelector('#desk.editorPage')||document.querySelector('.adminFab'))issues.push(title+' editor')
          closeEditor()
          check(adminNames[section])
        }
        db.polls.pop()
        return issues
      })
      assert.deepEqual(failures,[],'Header at '+width+'px '+failures.join(', '))
    }
    await page.evaluate(()=>switchPlayUser('Demo01'))
    await page.evaluate(()=>{
      const older={tag:'v0.0.0',date:'2025-01-01',members:[{category:'問題修正',title:'測試',text:'僅供驗證'}],staff:[]}
      demoConfig.release.history.push(older,{...older,tag:'v0.0.0-beta.10'},{...older,tag:'v0.0.0-beta.2'})
    })
    await page.locator('#profile').tap()
    await page.locator('.profileLink.versionInfo').tap()
    const earlier=page.locator('.releaseItem').nth(-2)
    const expand=earlier.getByRole('button')
    assert.equal(await expand.getAttribute('aria-expanded'),'false')
    await expand.press('Enter')
    await earlier.getByText('僅供驗證').waitFor()
    assert.equal(await earlier.locator('h3').innerText(),'問題修正')
    const betaGroup=page.locator('.releaseItem').last()
    const picker=page.getByRole('combobox',{name:'跳至版本'})
    assert.deepEqual((await picker.locator('option').allTextContents()).slice(-3),['v0.0.0','v0.0.0 Beta 10','v0.0.0 Beta 2'])
    await picker.selectOption({label:'v0.0.0 Beta 2'})
    assert.equal(await betaGroup.locator('.betaHeading .betaPill').innerText(),'Beta 10')
    const prior=betaGroup.locator('.betaEarlier button')
    assert.ok(await prior.evaluate(el=>el===document.activeElement))
    assert.ok(await prior.evaluate(el=>{
      const rect=el.getBoundingClientRect()
      return rect.top>=document.querySelector('.releaseBar').getBoundingClientRect().bottom&&rect.bottom<=innerHeight
    }))
    assert.equal(await prior.getAttribute('aria-expanded'),'true')
    await prior.press('Enter')
    assert.equal(await prior.getAttribute('aria-expanded'),'false')
    await page.getByRole('button',{name:'全部收合'}).tap()
    assert.equal(await page.locator('.releaseItem [aria-expanded=true]').count(),0)
    await page.getByRole('button',{name:'全部展開'}).tap()
    assert.equal(await page.locator('.releaseItem [aria-expanded=false]').count(),0)
    await page.goBack()
    await page.locator('.profileLink.versionInfo').waitFor()
    await page.goForward()
    await earlier.waitFor()
    await page.keyboard.press('Escape')
    await page.locator('.profileLink.versionInfo').waitFor()
    await page.keyboard.press('Escape')
    for(const section of [0,1,7,3]){
      await page.evaluate(i=>go(i),section)
      assert.equal(await page.locator('#adminPage h1,.adminFab').count(),0)
    }
    await demo.tap()
    await page.locator('#playScene').selectOption({label:'多版本展示'})
    await page.locator('.playPanel .btn').tap()
    await page.locator('.scheduleConfirm .btn').tap()
    await page.locator('.releasePreview').waitFor()
    const headings=page.locator('.releaseItem h2 button')
    const expanded=()=>headings.evaluateAll(nodes=>nodes.map(n=>n.getAttribute('aria-expanded')))
    assert.deepEqual(await expanded(),['true','false','false'])
    assert.deepEqual(await page.evaluate(()=>demoConfig.release.history.map(r=>r.tag)),releaseInfo().history.map(r=>r.tag))
    assert.equal(await page.evaluate(()=>services.state.seenVersion(db.user)),null)
    await page.getByRole('combobox',{name:'跳至版本'}).selectOption('v1.0.0')
    assert.deepEqual(await expanded(),['true','false','true'])
    assert.ok(await headings.last().evaluate(el=>el===document.activeElement))
    await page.getByRole('button',{name:'全部展開'}).tap()
    assert.deepEqual(await expanded(),['true','true','true'])
    await page.getByRole('button',{name:'全部收合'}).tap()
    assert.deepEqual(await expanded(),['false','false','false'])
    await headings.nth(1).press('Enter')
    assert.deepEqual(await expanded(),['false','true','false'])
    await page.keyboard.press('Escape')
    await page.locator('#versionPage').waitFor({state:'hidden'})
    assert.deepEqual(errors,[])
    console.log('PASS header titles, account layout and return from editors')
  }finally{await page.close()}
}
