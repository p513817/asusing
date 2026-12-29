function voted(i){return !auth&&!!db.votes[db.user+':'+i]}
function actionFor(i){return auth||ended(i)||voted(i)?'查看結果':'填寫表單'}
function openPoll(i){
 const body=poll(i)+relationSection('poll',i)
 pop(actionFor(i),'<div class="dayContent">'+body+'</div>',null,{detail:'poll'})
}
function pollAudience(i){
 const scopes=[db.polls[i][5],shows.find(s=>s[3]===i)?.[2]]
 const excluded=new Set([...db.off,...db.retired])
 const eligible=new Set()
 db.groups.forEach((group,j)=>{
  if(scopes.every(g=>!g||g==='all'||g===db.codes[j])){
   for(const user of group)if(!excluded.has(user))eligible.add(user)
  }
 })
 return eligible
}
// Historical ballots survive roster changes. Only identifiable, eligible voters reduce today's backlog.
function pollBallots(i){
 const suffix=':'+i
 return Object.entries(db.votes).filter(([key,vote])=>key.endsWith(suffix)&&Array.isArray(vote)).map(([,vote])=>vote)
}
function pollTotal(i){return (db.polls[i][7]||0)+pollBallots(i).length}
function pollProgress(i){
 const audience=pollAudience(i)
 return {total:audience.size,count:[...audience].filter(user=>db.votes[user+':'+i]).length}
}
function deadlineFor(i){return db.polls[i][4]||''}
function pollLabel(i){return db.polls[i][6]||db.polls[i][0]}
function ended(i){const d=deadlineFor(i);return !!d&&clubNow()>=Date.parse(d+'T00:00:00+08:00')+86400000}
function pollCounts(i){
 const [,,options,counts]=db.polls[i],ballots=pollBallots(i)
 return options.map((option,j)=>[option,counts[j]+ballots.filter(vote=>vote.includes(j)).length])
}
function poll(i,adminView=false,inner=false){if(!canPoll(i))return '';adminView=adminView||auth;
 const [q,max,opts]=db.polls[i],v=auth?null:db.votes[db.user+':'+i],done=ended(i),show=adminView||v||done
 const totals=pollCounts(i),total=pollTotal(i)
 const deadline=deadlineFor(i)
 let s=(inner?'':'<div class="card ballot" tabindex="-1" data-poll="'+i+'">')+'<span class="tag">'+(done?'已截止':v?'已投票':max===1?'單選':'最多選 '+max+' 項')+'</span>　<small>'+(deadline?deadline.slice(5).replace('-','/')+' 23:59 截止':'開放中')+'</small><h3>'+esc(q)+'</h3><p>'+esc(shows.find(s=>s[3]===i)?.[1]||db.polls[i][6]||'社團投票')+' · '+total+' 人已投</p>'
 if(v&&!adminView)s+='<p class="feedback">你的選擇　'+v.map(j=>esc(opts[j])).join('、')+'</p>'
 s+=opts.map((o,j)=>{
 const n=totals[j][1],mine=!adminView&&v?.includes(j)
 return show?'<div class="flex"><span>'+esc(o)+(mine?' ✓':'')+'</span><b>'+n+' 票 · <span class="pollPercent">'+Math.round(n/Math.max(1,total)*100)+'</span>%</b></div><div class="bar '+(mine?'mine':'')+'"><div style="width:'+Math.min(100,n/Math.max(1,total)*100)+'%"></div></div>':'<label class="option"><input onchange="reviewReset(this)" type="'+(max===1?'radio':'checkbox')+'" name="p'+i+'" value="'+j+'">'+esc(o)+'</label>'
 }).join('')
 return s+(show?'<small>'+(done?'最終結果':'目前結果')+' · 比例依投票人數計算</small>':'<div class="feedback" role="status"></div><div class="dialogActions"><button type="button" hidden onclick="reviewReset(this)">返回修改</button><button type="button" class="btn" onclick="vote('+i+',this)">送出投票</button></div>')+(inner?'':'</div>')
}
function reviewReset(el){
 const card=el.closest('.ballot'),b=card.querySelector('.btn')
 b.textContent='送出投票';delete b.dataset.confirm;b.previousElementSibling.hidden=true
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
 b.textContent='確認送出';b.previousElementSibling.hidden=false;return
 }
 db.votes[k]=a
 if(!save()){
  delete db.votes[k]
  msg.textContent=services.state.isStale()?staleMessage:'投票尚未儲存，請再試一次。'
  return
 }
 const note=playMode?'投票成功，已記錄於本次體驗。':'投票成功，已儲存在此瀏覽器。'
 if(modal.open){
 render()
 modal.querySelector('h2').textContent='投票結果'
 }
 card.innerHTML='<p role="status" class="feedback voteSuccess"><i class="petalBurst" aria-hidden="true"></i>'+note+'</p>'+poll(i,false,true)
 const source=detailTrail.at(-1)?.source
 if(source?.startsWith('signup:')&&pendingSignupForms(Number(source.slice(7))).length){
  card.insertAdjacentHTML('beforeend','<button type="button" class="btn" onclick="returnDetail()">繼續填寫其他表單</button>')
 }
 studioMotion.pollResults(card)
 card.focus({preventScroll:true});card.scrollIntoView({block:'nearest',inline:'nearest'})
}

