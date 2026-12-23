function voted(i){return !auth&&!!db.votes[db.user+':'+i]}
function actionFor(i){return auth||ended(i)||voted(i)?'查看結果':'前往投票'}
function openPoll(i){pop(actionFor(i),poll(i)+relationSection('poll',i));modal.scrollTop=0}
function eventVote(i){
 const state=ended(i)?'已截止':voted(i)?'已投票':deadlineFor(i)?deadlineFor(i).slice(5).replace('-','/')+' 截止':'開放中'
 return '<div class="eventVote"><small>'+esc(pollLabel(i))+' · '+state+'</small><button class="btn" onclick="openPoll('+i+')">'+actionFor(i)+'</button></div>'
}
function pollGroup(title,ids,desc){
 ids.sort((a,b)=>{const x=deadlineFor(a),y=deadlineFor(b);return !x||!y?Number(!!y)-Number(!!x):(desc?-1:1)*x.localeCompare(y)})
 return '<section class="pollGroup"><h3>'+title+'<span class="tag">'+ids.length+'</span><small>'+(desc?'截止日由新到舊':'最早截止優先')+'</small></h3><div class="pollList">'+(ids.map(i=>'<button onclick="openPoll('+i+')"><small>'+(deadlineFor(i)?deadlineFor(i).replaceAll('-','/')+(ended(i)?' 已截止':' 截止'):'無期限')+'</small><strong>'+esc(db.polls[i][0])+'</strong><span>'+actionFor(i)+'</span></button>').join('')||'<p>目前沒有符合的投票。</p>')+'</div></section>'
}
function polls(){
 const ids=db.polls.map((_,i)=>i).filter(canPoll),open=ids.filter(i=>!voted(i)&&!ended(i)),past=ids.filter(i=>!voted(i)&&ended(i))
 return (auth?adminHeading('投票結果',btn('＋ 新增投票','newPoll()','btn')):heading('POLLS','投票中心'))+pollGroup(auth?'進行中':'尚未投票',open,false)+(auth?'':pollGroup('已經投票',ids.filter(voted),true))+(past.length?pollGroup(auth?'已截止':'已截止未投',past,true):'')
}
function deadlineFor(i){return db.polls[i][4]||''}
function pollLabel(i){return db.polls[i][6]||db.polls[i][0]}
function ended(i){const d=deadlineFor(i);return !!d&&Date.now()>=Date.parse(d+'T00:00:00+08:00')+86400000}
function poll(i,adminView=false,inner=false){if(!canPoll(i))return '';adminView=adminView||auth;
 const [q,max,opts,counts]=db.polls[i],v=auth?null:db.votes[db.user+':'+i],done=ended(i),show=adminView||v||done
 const users=[...new Set(db.groups.flat())].filter(u=>db.votes[u+':'+i]),total=(db.polls[i][7]||0)+users.length
 const deadline=deadlineFor(i)
 let s=(inner?'':'<div class="card ballot" tabindex="-1" data-poll="'+i+'">')+'<span class="tag">'+(done?'已截止':v?'已投票':max===1?'單選':'最多選 '+max+' 項')+'</span>　<small>'+(deadline?deadline.slice(5).replace('-','/')+' 23:59 截止':'開放中')+'</small><h3>'+esc(q)+'</h3><p>'+esc(shows.find(s=>s[3]===i)?.[1]||db.polls[i][6]||'社團投票')+' · '+total+' 人已投</p>'
 if(v&&!adminView)s+='<p class="feedback">你的選擇　'+v.map(j=>esc(opts[j])).join('、')+'</p>'
 s+=opts.map((o,j)=>{
 const n=counts[j]+users.filter(u=>db.votes[u+':'+i].includes(j)).length,mine=!adminView&&v?.includes(j)
 return show?'<div class="flex"><span>'+esc(o)+(mine?' ✓':'')+'</span><b>'+n+' 票 · '+Math.round(n/Math.max(1,total)*100)+'%</b></div><div class="bar '+(mine?'mine':'')+'"><div style="width:'+Math.min(100,n/Math.max(1,total)*100)+'%"></div></div>':'<label class="option"><input onchange="reviewReset(this)" type="'+(max===1?'radio':'checkbox')+'" name="p'+i+'" value="'+j+'">'+esc(o)+'</label>'
 }).join('')
 return s+(show?'<small>'+(done?'最終結果':'目前結果')+' · 比例依投票人數計算</small>':'<div class="feedback" role="status"></div><button class="btn" onclick="vote('+i+',this)">送出投票</button><button hidden onclick="reviewReset(this)">返回修改</button>')+(inner?'':'</div>')
}
function reviewReset(el){
 const card=el.closest('.ballot'),b=card.querySelector('.btn')
 b.textContent='送出投票';delete b.dataset.confirm;b.nextElementSibling.hidden=true
 const msg=card.querySelector('.feedback')
 const inputs=Array.from(card.querySelectorAll('input'))
 const max=db.polls[Number(card.dataset.poll)][1]
 const count=inputs.filter(input=>input.checked).length
 if(max>1){
  for(const input of inputs)input.disabled=!input.checked&&count>=max
  msg.textContent='已選 '+count+' / '+max+' 項'+(count>=max?'，取消一項即可改選。':'。')
 }else msg.textContent=''
 if(el.tagName==='BUTTON')inputs.find(input=>input.checked)?.focus()
}
function vote(i,b){if(auth||!canPoll(i))return;
 const card=b.closest('.ballot'),msg=card.querySelector('.feedback'),a=Array.from(card.querySelectorAll('input:checked'),x=>+x.value),k=db.user+':'+i
 if(ended(i)||db.votes[k]){card.outerHTML=poll(i);if(modal.open)modal.querySelector('h2').textContent='投票結果';return}
 if(!a.length||a.length>db.polls[i][1]){msg.textContent=!a.length?'請先選擇一個項目。':'最多可選 '+db.polls[i][1]+' 項，請調整選擇。';return}
 if(b.dataset.confirm!==a.join(',')){
 b.dataset.confirm=a.join(',');msg.textContent='確認投給「'+a.map(j=>db.polls[i][2][j]).join('、')+'」？送出後無法修改。'
 b.textContent='確認送出';b.nextElementSibling.hidden=false;return
 }
 db.votes[k]=a
 let note='投票成功，已儲存在此瀏覽器。'
 if(!save())note='已計入本次示範，瀏覽器無法儲存，重新整理後會遺失。'
 if(modal.open){
 const pos=$('rail')?.scrollLeft||0
 render()
 restoreRail(pos)
 modal.querySelector('h2').textContent='投票結果'
 }
 card.innerHTML='<p role="status" class="feedback">'+note+'</p>'+poll(i,false,true)
 card.focus({preventScroll:true});card.scrollIntoView({block:'nearest',inline:'nearest'})
}

