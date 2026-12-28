import assert from 'node:assert/strict'
import {tag,version,releaseInfo} from '../scripts/version.mjs'

export async function checkHeaders(browser,url){
  const page=await browser.newPage({viewport:{width:329,height:771},hasTouch:true,reducedMotion:'reduce'})
  const errors=[]
  page.setDefaultTimeout(7000)
  page.on('pageerror',e=>errors.push(e.message))
  async function checkVersion(admin=false,back='',unread=false){
    const entry=page.locator((back?'dialog[open] ':'#app ')+'.versionInfo')
    assert.ok((await entry.innerText()).includes(tag))
    assert.equal(await entry.locator('.versionUnread').count(),Number(unread))
    await entry.tap()
    const info=page.locator('dialog[open]:has(.versionNotes)')
    await info.waitFor()
    assert.equal(await page.locator('dialog[open]').count(),1)
    assert.equal(await info.locator('h2 .versionTag').textContent(),tag)
    const notes=releaseInfo()
    const expected=admin&&notes.admin.length?notes.admin:notes.highlights
    assert.deepEqual(await info.locator('li').allTextContents(),expected.map(line=>line.replace(/^\*\*(.+?)\*\*\s+/,'$1')))
    assert.doesNotMatch(await info.innerText(),/建置|\*\*|\b[a-f0-9]{8,40}\b/)
    assert.ok(await info.evaluate(el=>el.scrollWidth<=el.clientWidth+1))
    if(back){
      const button=info.getByRole('button',{name:back})
      assert.ok(await button.evaluate(el=>el===document.activeElement))
      await button.press('Enter')
      await entry.waitFor()
      assert.ok(await entry.evaluate(el=>el===document.activeElement))
    }else{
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
    await checkVersion(false,'返回個人資訊',true)
    await page.keyboard.press('Escape')
    await page.locator('#profile').tap()
    await checkVersion(false,'返回個人資訊')
    await page.keyboard.press('Escape')
    await page.evaluate(()=>{authenticate('DemoStaff','DemoStaff');go(11)})
    await page.locator('#profile').tap()
    await checkVersion(true,'返回管理員選單',true)
    await page.keyboard.press('Escape')
    await checkVersion(true)
    await page.goto(url+'?demo=play&scene=full')
    const demo=page.getByRole('button',{name:/Demo 體驗中心.*完整體驗/})
    assert.equal((await demo.innerText()).trim(),'Demo')
    await demo.tap()
    await page.locator('dialog.playPanel').waitFor()
    await page.locator('#playScene').selectOption('empty')
    await checkVersion(true,'返回 Demo 體驗中心',true)
    assert.equal(await page.locator('#playScene').inputValue(),'empty')
    await page.keyboard.press('Escape')
    await page.locator('dialog.playPanel').waitFor({state:'hidden'})
    await page.evaluate(()=>go(4))
    await page.getByRole('button',{name:'新增投票',exact:true}).tap()
    await page.getByRole('heading',{name:'新增投票',level:1}).waitFor()
    await page.locator('#desk .editorFooter').getByText('取消').tap()
    await page.getByRole('heading',{name:'投票管理',level:1}).waitFor()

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
          [4,'新增投票',()=>newPoll()],[4,'編輯投票',()=>newPoll(poll)],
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
    for(const section of [0,1,7,3]){
      await page.evaluate(i=>go(i),section)
      assert.equal(await page.locator('#adminPage h1,.adminFab').count(),0)
    }
    assert.deepEqual(errors,[])
    console.log('PASS header titles, account layout and return from editors')
  }finally{await page.close()}
}
