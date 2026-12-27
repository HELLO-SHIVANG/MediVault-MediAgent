import {landing,introBar,brand,orb,timelineEvents,tourSlides} from './flow.js'
import {questions,answer} from './assistant.js'
import QRCode from './qr.js'
import {extract} from './reader.js'
import {shift,pretty,clock,today,makeSeed,example,buildRecord,getDate} from './agent.js'
const $=id=>document.getElementById(id)
const modal=$('modal'), main=$('main'), header=$('top'), foot=$('foot')
const esc=v=>String(v??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]))
const i=(name,size=20)=>`<svg class="icon" style="--s:${size}px" aria-hidden="true"><use href="#${name}"></use></svg>`
const button=(action,label,icon='',style='btn',attr='')=>`<button type="button" class="${style}" data-action="${action}" ${attr}>${icon?i(icon,18):''}${label}</button>`
const iconBtn=(action,title,icon,size=20,style='')=>`<button type="button" class="iconbtn ${style}" aria-label="${esc(title)}" title="${esc(title)}" data-action="${action}">${i(icon,size)}</button>`
const tile=(icon,color='mint',size=22)=>`<span class="tile ${color}">${i(icon,size)}</span>`
const types={med:['Pill','violet','Medication'],lab:['FlaskConical','orange','Lab test'],visit:['Stethoscope','blue','Appointment'],other:['Bell','mint','Other'],allergy:['ShieldPlus','mint','VitaKey update']}
const records={'Prescription':['Pill','violet'],'Lab report':['FlaskConical','blue'],'Discharge summary':['ClipboardPlus','mint'],'Visit note':['Stethoscope','mint'],'Imaging':['ScanLine','orange'],'Other':['FileText','blue']}
const fieldNames={name:['Full name','UserRound'],blood:['Blood group','Droplet'],allergy:['Allergies','ShieldPlus'],contact:['Emergency contact','UserRoundCheck'],phone:['Contact number','Phone']}
const nav=[['home','AudioLines','MediAgent'],['records','FolderClosed','Records'],['reminders','CalendarDays','Reminders'],['vitakey','QrCode','VitaKey']]
const freshId=()=>crypto.randomUUID()
const empty=(icon,title,desc,cta='')=>`<div class="empty">${tile(icon)}<h3>${title}</h3><p>${desc}</p>${cta}</div>`
let state=makeSeed(),day=today(),page='intro',query='',filter='All',toastTimer,busy=0,reviewDraft=null
let activeTaskFilter='Day'
const files=new Map()
const taskBy=id=>state.tasks.find(t=>t.id===id)
const recBy=id=>state.records.find(r=>r.id===id)
const pending=r=>r.actions.filter(a=>a.state==='pending')
const waiting=()=>state.records.filter(r=>pending(r).length)
const datestr=d=>d===today()?'Today':d===shift(today(),1)?'Tomorrow':d===shift(today(),-1)?'Yesterday':pretty(d)
const link=(action,label)=>button(action,label,'','link')
const dlabel=d=>pretty(d,{day:'numeric',month:'short'})
function toast(txt){
  if(modal.open){let warn=modal.querySelector('.validation');if(!warn){warn=document.createElement('p');warn.className='notice validation';warn.setAttribute('role','alert');modal.querySelector('.dbody').prepend(warn)}warn.textContent=txt;warn.scrollIntoView({block:'nearest'});return}
  const el=$('toast'); el.textContent=txt; el.classList.add('show');clearTimeout(toastTimer)
  toastTimer=setTimeout(()=>el.classList.remove('show'),3500)
}
function close(){clearTimeout(tourTimer);busy++;endVoice();staged=null;modal.close();modal.innerHTML='';reviewDraft=null}
function show(title,content,actions='',size='',back=''){
  clearTimeout(tourTimer)
  busy++
  endVoice()
  modal.className=size
  modal.innerHTML=`<div class="dheader">${back?iconBtn(back,'Back','ArrowLeft'):''}<h2 id="dialogTitle">${title}</h2>${iconBtn('close','Close','X',21)}</div><div class="dbody">${content}</div>${actions?`<div class="dfoot">${actions}</div>`:''}`
  if(!modal.open)modal.showModal()
  modal.querySelector('.dbody').scrollTop=0
  modal.querySelector('button[aria-label="Close"]').focus({preventScroll:true})
}
modal.addEventListener('cancel',e=>{e.preventDefault();close()})
modal.addEventListener('click',e=>{if(e.target===modal){const r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close()}})
function identityData(){
  return ['VitaKey | DEMO ONLY','Fictional profile'].concat(state.enabled.filter(f=>state.person[f]).map(f=>fieldNames[f][0]+': '+state.person[f])).join('\n')
}
function qrSvg(){
  const code=new QRCode(0,0)
  code.addData(unescape(encodeURIComponent(identityData())))
  code.make()
  const n=code.getModuleCount()+8
  let path=''
  code.modules.forEach((row,y)=>row.forEach((v,x)=>{if(v)path+='M'+(x+4)+' '+(y+4)+'h1v1h-1z'}))
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n} ${n}" role="img" aria-label="VitaKey QR code for the fictional profile" class="qr" shape-rendering="crispEdges"><rect width="${n}" height="${n}" fill="white"/><path fill="#0e2933" d="${path}"/></svg>`
}
function route(){
  const pageId=location.hash.slice(1)
  return nav.some(([k])=>k===pageId)?pageId:'intro'
}
window.addEventListener('popstate',()=>openPage(route(),true,false))
function openPage(next,reset=true,push=true){
  if(push&&route()!==next)history.pushState(null,'',next==='intro'?location.pathname+location.search:'#'+next)
  close();page=next
  if(reset){day=today();query='';filter='All';activeTaskFilter='Day'}
  render();window.scrollTo(0,0)
}

let light=false
try{light=localStorage.getItem('mv-display')==='light'}catch{}
const picked=new Map()
function chosen(a){
  return picked.get(a.id)??(a.kind!=='allergy'&&!!a.date&&!!a.time&&a.date>=today())
}
function setDisplay(){
  light=!light
  try{localStorage.setItem('mv-display',light?'light':'dark')}catch{}
  const old=$('query')?.value
  render()
  if(old&&$('query'))$('query').value=old
}
const appContext=()=>({i,button,iconBtn,light,state,esc,qrSvg,pending,waiting,sortedTasks})
function render(){
  const root=document.documentElement
  root.classList.toggle('night',!light)
  root.classList.toggle('daylight',light)
  root.classList.toggle('landing',page==='intro')
  root.classList.toggle('start',page==='home')
  document.querySelector('meta[name=theme-color]').content=light?'#ffffff':'#091322'
  document.title=page==='intro'?'MediVault × MediAgent':nav.find(v=>v[0]===page)[2]+' · MediVault'
  header.innerHTML=page==='intro'?introBar(appContext()):`<div class="bar">${brand(i)}
    <nav aria-label="Main" class="nav">${nav.map(([key,ico,text])=>`<button data-action="go:${key}" class="${key===page?'active':''}" ${key===page?'aria-current="page"':''}>${i(ico,19)}${text}</button>`).join('')}</nav>
    <div class="end">${button('upload','<span>Upload</span>','Upload','headUpload','aria-label="Upload record"')}${iconBtn('notifications','Notifications','Bell',21,waiting().length?'indicator':'')}${iconBtn('display',light?'Switch to dark mode':'Switch to light mode',light?'Moon':'Sun',21,'switch')}<button class="identity" aria-label="Demo profile and settings" data-action="profile"><img src="aarav.webp" alt=""></button></div></div>`
  main.innerHTML=page==='intro'?landing(appContext()):({home:agentHome,records:recordsPage,reminders:reminderPage,vitakey:vitaPage})[page]()
  foot.innerHTML=`<button data-action="about">${i('Info',16)}Demo mode · Fictional data</button>${page==='intro'?button('go:home','Open MediAgent','Sparkles',''):button('go:intro','Overview','House','')}${button('reset','Reset demo','RotateCcw','')}`
}
function menuToggle(which,force){
  const el=$(which)
  if(!el)return
  const trigger=header.querySelector('[aria-controls="'+which+'"]')
  const open=force??trigger.getAttribute('aria-expanded')!=='true'
  trigger.setAttribute('aria-expanded',open)
  if(which==='landingNav'){
    el.classList.toggle('expanded',open)
    trigger.innerHTML=i(open?'X':'Menu',23)
  }else el.hidden=!open
}
document.addEventListener('click',e=>{
  if(!e.target.closest('.featureNav'))menuToggle('featureMenu',false)
  if(!e.target.closest('.menuBtn,.featureNav')||e.target.closest('#featureMenu button'))menuToggle('landingNav',false)
  if(e.target.closest('#featureMenu button'))menuToggle('featureMenu',false)
},true)
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'){menuToggle('featureMenu',false);menuToggle('landingNav',false)}
})
function timeline(){
  const rows=timelineEvents(state).reverse()
  const row=t=>`<button class="item" data-action="${t.action}">${tile(t.icon)}<span class="meta"><strong>${esc(t.label)}</strong><small>${pretty(t.date)} · ${esc(t.detail)}</small></span>${i('ChevronRight',17)}</button>`
  const upcoming=rows.filter(t=>t.date>today()).reverse()
  show('Medical timeline',`${upcoming.length?`<h3>Upcoming</h3><div class="list">${upcoming.map(row).join('')}</div>`:''}
    <h3 class="historyTitle">Today and earlier</h3><div class="list">${rows.filter(t=>t.date<=today()).map(row).join('')}</div>`,
    button('go:records','Records','FolderClosed')+button('go:reminders','Reminders','CalendarDays','btn primary'),'wide')
}
let tourTimer,tourIndex=0,playing=false
function tour(){
  show('How MediAgent works','<div id="slides"></div>',button('tourPrev','Previous','','btn','id="tourPrev"')+button('tourPlay','Pause','Pause','btn','id="tourPlay"')+button('tourNext','Next','','btn primary','id="tourNext"'),'wide')
  playing=!matchMedia('(prefers-reduced-motion: reduce)').matches
  slide(0)
}
function slide(index){
  clearTimeout(tourTimer)
  const slides=tourSlides(appContext())
  if(index===slides.length)return openPage('home')
  tourIndex=index
  const [title,desc,media]=slides[index],end=index===slides.length-1
  if(end)playing=false
  $('slides').innerHTML=`<div class="tourArt" aria-hidden="true">${media}</div>
    <div class="tourSteps">${slides.map(([t],n)=>`<button type="button" data-action="step:${n}" class="${n===index?'current':''}" aria-label="${t}" aria-pressed="${n===index}"></button>`).join('')}</div>
    <h3>${title}</h3><p>${desc}</p>`
  $('tourPrev').disabled=index===0
  $('tourNext').textContent=end?'Try MediAgent':'Next'
  $('tourPlay').innerHTML=end?i('RotateCcw',16)+' Replay':playing?i('Pause',16)+' Pause':i('Play',16)+' Play'
  if(playing)tourTimer=setTimeout(()=>{if(modal.open&&$('slides'))slide(index+1)},5800)
}
const reviewLabel=n=>n?`Approve ${n} action${n===1?'':'s'}`:'Select actions to approve'
const actionName=a=>a.kind==='allergy'?'Add '+a.title[0].toLowerCase()+a.title.slice(1)+' allergy':a.title
const actionWhen=a=>a.kind==='allergy'?'Update VitaKey emergency card':!a.date||!a.time?'Set date and time':a.date<today()?'Review past date':dlabel(a.date)+'   ·   '+clock(a.time)
function assistantForm(inModal=false){
  return `<form class="askBox" data-ask>${iconBtn('upload','Add a record','Plus',25)}<input aria-label="Ask about your records" type="text" placeholder="Ask about your records..." maxlength="260" autocomplete="off" id="${inModal?'dialogQuery':'query'}"><button type="submit" aria-label="Ask MediAgent" class="sendBtn">${i('Send',20)}</button>${iconBtn('dictate','Voice input','Mic',23,'micBtn')}</form>`
}
function agentHome(){
  const r=waiting()[0],acts=r?pending(r):[],n=acts.length
  const filename=r?.id==='a'?'Discharge summary.pdf':(files.get(r?.id)?.name||r?.name)
  const content=r?`<h1>${n} action${n===1?'':'s'} to review</h1>
    <div class="sourceLine">${i('FileText',21)}<span title="${esc(filename)}">${esc(filename)}</span>${button('showdoc:'+r.id,'View source','','sourceLink')}</div>
    <div class="careList">${acts.map(a=>`<div class="careRow"><button class="rowDetail" data-action="editaction:${a.id}" title="Review details"><span class="careIcon">${i(types[a.kind][0],36)}</span><span class="rowText"><strong>${esc(actionName(a))}</strong><small>${esc(actionWhen(a))}</small></span></button>
      <label class="pickWrap"><input type="checkbox" aria-label="Select ${esc(actionName(a))}" data-dashboard="${a.id}" ${chosen(a)?'checked':''}><span>${i('Check',19)}</span></label></div>`).join('')}</div>
    ${button('approvehome',reviewLabel(acts.filter(chosen).length),'','doApprove','id="approveHome" '+(acts.some(chosen)?'':'disabled'))}`:
    `<h1>You're all caught up</h1><div class="sourceLine">Your approved actions are saved in this demo.</div><div class="careList">${sortedTasks().filter(t=>t.date>=today()&&!t.done).slice(0,3).map(t=>`<div class="careRow"><button class="rowDetail" data-action="task:${t.id}"><span class="careIcon">${i(types[t.kind][0],36)}</span><span class="rowText"><strong>${esc(t.title)}</strong><small>${dlabel(t.date)}  ·  ${clock(t.time)}</small></span>${i('ChevronRight')}</button></div>`).join('')}</div>${button('go:reminders','View reminders','','doApprove')}`
  return `<div class="studio"><section class="assistantPane">
      <div class="agentSky"><button title="Ask MediAgent" aria-label="Ask MediAgent" class="bigOrb" data-action="ask">${orb(i)}</button></div>
      <div class="askArea"><div class="quickPrompts">${questions.slice(0,2).map((q,j)=>button('suggest:'+j,q,'','quick')).join('')}</div>${assistantForm()}</div></section><section class="carePane" aria-label="Care plan"><div class="careInner">
    <div class="eyebrow">Care plan</div>${content}</div></section></div>`
}
function toggleHomeItem(el){
  picked.set(el.dataset.dashboard,el.checked)
  const n=pending(waiting()[0]).filter(chosen).length
  $('approveHome').textContent=reviewLabel(n)
  $('approveHome').disabled=!n
}
function focusAction(id){
  const r=waiting()[0],a=pending(r).find(x=>x.id===id),allergy=a.kind==='allergy'
  show('Review action',`<div class="item docintro">${tile(...types[a.kind].slice(0,2))}<span class="meta"><strong>${esc(actionName(a))}</strong><small>${esc(r.name)} · ${pretty(r.date)}</small></span></div>
  <blockquote>“${esc(a.source)}”</blockquote>
  <form class="form" id="actionForm" data-id="${id}">
    ${allergy?`<p class="notice">Current allergies · ${esc(state.person.allergy||'None listed')}. ${state.enabled.includes('allergy')?'Once approved, this addition will be readable by anyone scanning the new code.':'Allergies are currently hidden on your card.'}</p>`:`<div class="times">${field('Date','date',a.date,'date','required min="'+today()+'"')}${field('Time','time',a.time,'time','required')}</div>
    <p class="caption">This will create a one-time reminder in local time when approved. Check the date and time against your record.</p>`}
    <label class="inline"><input type="checkbox" name="include" ${chosen(a)?'checked':''}>Select for approval</label></form>`,
    button('dismisshome:'+id,'Dismiss action','','dangerText')+formBtn('actionForm','Save selection'))
}
function saveSelection(form,data){
  const a=pending(waiting()[0]).find(a=>a.id===form.dataset.id)
  if(a.kind!=='allergy'){a.date=data.date;a.time=data.time}
  picked.set(a.id,!!data.include)
  close();render()
}
function reviewFromHome(){
  const r=waiting()[0],acts=pending(r).filter(chosen)
  if(!acts.length)return
  const needsTime=acts.find(a=>a.kind!=='allergy'&&(!a.date||!a.time||a.date<today()))
  if(needsTime)return focusAction(needsTime.id)
  reviewDraft={record:r.id,selected:new Set(acts.map(a=>a.id))}
  approve(true)
}
function ask(query=''){
  const q=query.trim(),answerData=q?answer(q,state):null
  show('Ask MediAgent',`<div class="askDialog">${q?`<div class="question">${esc(q)}</div><p>${esc(answerData.message)}</p>
  <div class="list">${answerData.rows.map(x=>`<button class="item" data-action="${x.action}"><span class="meta"><strong>${esc(x.title)}</strong><small>${esc(x.detail)}</small></span>${i('ChevronRight',18)}</button>`).join('')}</div>`:`<p>Ask about your demo records, upcoming reminders or VitaKey.</p>`}
    <div class="quickPrompts">${questions.map((s,j)=>button('suggest:'+j,s,'','quick')).join('')}</div></div>`,assistantForm(true),'wide')
  if(!q)$('dialogQuery').focus()
  if($('query'))$('query').value=''
}
const Voice=window.SpeechRecognition||window.webkitSpeechRecognition
let recognition
function voiceInfo(){
  if(!Voice)return show('Voice input unavailable',`<p>Your browser doesn’t support voice recognition here. Type a question or use a suggestion.</p>`,button('ask','Type a question','','btn primary'))
  show('Voice input',`<p>Use a fictional question, such as “What’s on my schedule today?” Your browser may send audio to its speech service. Don’t include private information.</p>`,button('ask','Type instead')+button('listen','Start listening','Mic','btn primary'))
}
function listen(){
  if(!Voice)return voiceInfo()
  show('Listening…',`<div class="success">${i('Mic',36)}<p id="hear">Ask a question about the demo records.</p></div>`,button('ask','Type instead'))
  const token=busy,rec=new Voice()
  recognition=rec
  rec.lang='en-IN';rec.maxAlternatives=1;rec.interimResults=false
  const failed=()=>{if(token===busy)show('Voice input unavailable','<p>I couldn’t hear a question. Check your microphone access or type it instead.</p>',button('ask','Type a question','','btn primary')+button('listen','Try again'))}
  rec.onresult=e=>{if(token===busy)ask(e.results[0][0].transcript)}
  rec.onerror=failed;rec.onend=()=>{if(recognition===rec)recognition=null;failed()}
  try{rec.start()}catch{failed()}
}
function endVoice(){if(recognition){recognition.abort();recognition=null}}

function calendar(){
  return `<div class="cal" aria-label="Choose date">${Array.from({length:7},(_,index)=>{
    const offset=page==='home'?shift(today(),-3):shift(day,-3),d=shift(offset,index)
    const count=state.tasks.filter(t=>t.date===d).length
    return `<button class="${d===day?'selected ':''}${count?'dot':''}" data-action="day:${d}" aria-label="${pretty(d)}, ${count} reminders" title="${pretty(d)}" aria-pressed="${d===day}">${pretty(d,{weekday:'short'})}<b>${+d.slice(8)}</b></button>`
  }).join('')}</div>`
}
function taskList(tasks,showDate=false){
  return `<div class="items tasks list">${tasks.map(t=>`<div class="item ${t.done?'donecolor':''}">
    <button class="item" data-action="task:${t.id}">${tile(...types[t.kind].slice(0,2))}<span class="meta"><strong>${esc(t.title)}</strong><small>${esc(t.note||types[t.kind][2])}</small></span>
    <span class="clock">${showDate?dlabel(t.date)+' · ':''}${clock(t.time)}</span></button>
    <button aria-label="${t.done?'Reopen':'Complete'} ${esc(t.title)}" data-action="check:${t.id}" class="complete ${t.done?'done':''}" aria-pressed="${t.done}">${i('Check',15)}</button>
  </div>`).join('')||empty('CalendarCheck','No reminders','There’s nothing scheduled here.',button('newtask','Add reminder','Plus','link'))}</div>`
}
const sortedTasks=()=>state.tasks.slice().sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time))
function recList(list,detail=false){
  return `<div class="recordList list">${list.map(r=>`<button class="item" data-action="record:${r.id}">${tile(...records[r.type],21)}<span class="meta"><strong>${esc(r.name)}</strong><small>${esc(r.source)} · ${datestr(r.date)}</small></span>${detail?`<span class="recType">${esc(r.type)}</span>${pending(r).length?`<span class="chip">${pending(r).length} to review</span>`:''}`:''}<span class="chev">${i('ChevronRight',19)}</span></button>`).join('')||empty('FileSearch','No matching records','Try a different name or category.')}</div>`
}
function heading(title,sub,cta){return `<div class="pageHead between"><div><h1>${title}</h1><p>${sub}</p></div>${cta}</div>`}
function filteredRecords(){
  return recList(state.records.filter(r=>(filter==='All'||r.type===filter)&&[r.name,r.source,r.type].join(' ').toLowerCase().includes(query.toLowerCase().trim())).sort((a,b)=>b.date.localeCompare(a.date)),true)
}
function recordsPage(){
  return heading('Records','Your medical history, with the newest records first.',button('upload','Upload record','Upload','btn primary'))+
   `<section class="panel inset catalog"><div class="between filters"><label class="search">${i('Search',19)}<input type="search" aria-label="Search records" placeholder="Search records or providers" id="search" value="${esc(query)}"></label><div class="select"><select id="filter" aria-label="Filter record type">${['All',...Object.keys(records)].map(k=>`<option value="${k}" ${k===filter?'selected':''}>${k==='All'?'All types':k}</option>`).join('')}</select>${i('ChevronDown',17)}</div></div>
    <div id="recordList">${filteredRecords()}</div></section>`
}
function reminderPage(){
  let tasks=sortedTasks().filter(t=>activeTaskFilter==='Day'?t.date===day:activeTaskFilter==='Completed'?t.done:activeTaskFilter==='Upcoming'?!t.done&&t.date>=today():true)
  return heading('Reminders','Plan your day and track completed tasks.',button('newtask','Add reminder','Plus','btn primary'))+
    `<section class="panel inset agenda"><div class="seg">${['Day','Upcoming','Completed','All'].map(t=>button('filter:'+t,t,'',t===activeTaskFilter?'on':'')).join('')}</div>
    ${activeTaskFilter==='Day'?`<div class="between month"><h2>${pretty(day)}</h2><div class="flex">${link('day:'+today(),'Today')}${iconBtn('day:'+shift(day,-7),'Previous week','ChevronLeft')}${iconBtn('day:'+shift(day,7),'Next week','ChevronRight')}</div></div>${calendar()}`:''}
    ${taskList(tasks,activeTaskFilter!=='Day')}</section>`
}
const fieldRows=fields=>fields.map(f=>`<div class="fieldRow"><span class="inline">${i(fieldNames[f][1],19)}${fieldNames[f][0]}</span><b>${esc(state.person[f]||'Not set')}</b></div>`).join('')
function vitaPage(){
  return heading('VitaKey','Control the details included in your emergency QR code.',button('editvita','Edit card','Pencil','btn primary'))+
    `<div class="vitaPage"><div class="stack"><section class="pass"><h2>${i('ShieldPlus',27)}VitaKey</h2><p>Emergency health ID</p><div class="passrow">${qrSvg()}<div><h2>${esc(state.enabled.includes('name')?state.person.name:'Demo patient')}</h2><p>${state.enabled.includes('blood')?'Blood group '+esc(state.person.blood):'Fictional profile'}</p></div></div></section>
    <div class="flex wrap">${button('expand','Show QR code','QrCode')}${button('downloadqr','Save QR','Download')}</div><p class="caption">Anyone who scans this code can read the selected details. Saved copies won’t change when you update your card.</p></div>
    <div class="panel inset"><h2>Shared on your card</h2>${fieldRows(state.enabled)}<div class="notice">${i('Info',18)}Fictional profile for demonstration only. Keep real medical and contact details out of this demo.</div></div></div>`
}


function review(id,restore=false){
  const r=recBy(id),acts=pending(r)
  if(!acts.length)return recordDetail(id)
  if(!restore||reviewDraft?.record!==id)reviewDraft={record:id,selected:new Set(acts.filter(chosen).map(a=>a.id))}
  const blocks=acts.map(a=>{
    const [ico,color,kind]=types[a.kind],allergy=a.kind==='allergy',checked=reviewDraft.selected.has(a.id)
    return `<section class="proposal" data-id="${a.id}">
    <label class="proposalHead">${tile(ico,color,20)}<span class="meta"><small>${kind}</small><strong>${esc(allergy?'Add '+a.title+' to allergies':a.title)}</strong></span><input type="checkbox" data-pick="${a.id}" aria-label="Select ${esc(a.title)}" ${checked?'checked':''}></label>
    <blockquote>“${esc(a.source)}”</blockquote>
    ${allergy?`<div class="caption">Current allergies · ${esc(state.person.allergy||'None listed')}. ${state.enabled.includes('allergy')?'Anyone scanning the updated QR will see this addition.':'Allergies are hidden on your QR code.'}</div>`:`<div class="times">
      <label>Date<input type="date" aria-label="${esc(a.title)} date" data-prop="date" value="${a.date}"></label>
      <label>Time<input type="time" aria-label="${esc(a.title)} time" data-prop="time" value="${a.time}"></label>
    </div>${!a.date||!a.time?'<p class="warning">Check the source and fill in the missing date or time.</p>':''}`}
    <div class="proposalOpts">${link('ignore:'+a.id,'Dismiss')}</div></section>`
  }).join('')
  show('Review actions',`<div class="docHint between"><span class="inline">${i('Sparkles',19)}<b>MediAgent</b></span>${link('source:'+id,'View source')}</div>
    <p class="sub">${esc(r.name)} · ${pretty(r.date)}</p>
    <p class="sub">Check each quoted line. Selected reminders are added once, in your local time. No appointments are booked.</p>
    <div id="reviewError" role="alert"></div>${blocks}`,
    `<span class="caption grow" id="selectedCount"></span>${button('approve','Approve selected','Check','btn primary','id="approve"')}`,'wide')
  if(restore&&reviewDraft.inputs)for(const row of modal.querySelectorAll('[data-id]'))row.querySelectorAll('[data-prop]').forEach((input,j)=>input.value=reviewDraft.inputs[row.dataset.id][j])
  refreshSelected()
}
function refreshSelected(){
  const n=reviewDraft.selected.size
  $('selectedCount').textContent=n+' selected'
  $('approve').disabled=!n
}
function reviewError(msg){if(!$('reviewError'))return toast(msg);$('reviewError').textContent=msg;$('reviewError').scrollIntoView({block:'nearest'})}
function approve(fromHome=false){
  const r=recBy(reviewDraft.record), chosen=pending(r).filter(a=>reviewDraft.selected.has(a.id))
  if(!chosen.length)return
  const batch=[], newAllergies=[],results=[]
  for(const a of chosen){
    if(a.kind==='allergy'){
      if(![...state.person.allergy.split(/[,;]/),...newAllergies].some(s=>s.trim().toLowerCase()===a.title.toLowerCase()))newAllergies.push(a.title)
      continue
    }
    const row=modal.querySelector('[data-id="'+a.id+'"]'),date=fromHome?a.date:row.querySelector('[data-prop=date]').value,time=fromHome?a.time:row.querySelector('[data-prop=time]').value
    if(!date||!time||date<today()||date.length!==10)return reviewError('Choose today or a future date and set a time for “'+a.title+'”.')
    const t={title:a.title,kind:a.kind,note:r.source,date,time,id:freshId(),record:r.id,done:false}
    if(![...state.tasks,...batch].some(x=>x.date===date&&x.time===time&&x.title.toLowerCase()===t.title.toLowerCase()))batch.push(t)
  }
  const updated=[state.person.allergy,...newAllergies].filter(Boolean).join(', ')
  if(newAllergies.length&&updated.length>110)return reviewError('The allergy list is too long for this card. Edit the card first or deselect this update.')
  if(newAllergies.length){
    const prev=state.person.allergy
    state.person.allergy=updated
    try{qrSvg()}catch{state.person.allergy=prev;return reviewError('Shorten the fields in your VitaKey before adding this item.')}
  }
  state.tasks.push(...batch)
  chosen.forEach(a=>a.state='approved')
  const count=chosen.length-newAllergies.length-batch.length
  if(batch.length)results.push(...batch.map(t=>`<div class="item">${tile(...types[t.kind].slice(0,2))}<span class="meta"><strong>${esc(t.title)}</strong><small>${pretty(t.date)} · ${clock(t.time)}</small></span></div>`))
  if(newAllergies.length)results.push(`<div class="item">${tile('ShieldPlus')}<span class="meta"><strong>VitaKey updated</strong><small>Allergies · ${esc(updated)}</small></span></div>`)
  if(count)results.push(`<p>${count} existing item${count>1?'s were':' was'} already saved. Duplicates skipped.</p>`)
  const left=pending(r).length
  if(batch.length){day=batch.slice().sort((a,b)=>a.date.localeCompare(b.date))[0].date;if(page==='home'&&day>shift(today(),3))day=today()}
  render()
  show('Actions approved',`<div class="success">${i('CircleCheckBig',40)}<h2>${batch.length?batch.length+' reminder'+(batch.length===1?'':'s')+' added':newAllergies.length?'Your card is updated':'Already up to date'}</h2>
    <p>${left?left+' action'+(left>1?'s remain':' remains')+' for review. ':''}Changes last until you refresh this demo.</p></div>
    <div class="list">${results.join('')}</div>${batch.length?'<p class="notice">Reminders appear here. Import the calendar file for alerts outside this demo.</p>':''}`,
    (batch.length?button('export:'+batch.map(t=>t.id).join(','),'Save to calendar','CalendarPlus'):'')+button('close','Done','','btn primary'))
}
function sourceSheet(r){
  const parts=r.text.split('\n')
  return parts.map(line=>{
    const match=r.actions.find(a=>a.source===line.trim())
    return match?'<mark>'+esc(line)+'</mark>':esc(line)
  }).join('\n')
}
function recordDetail(id,fromReview=false){
  if(fromReview){
    reviewDraft.inputs={}
    for(const row of modal.querySelectorAll('[data-id]'))reviewDraft.inputs[row.dataset.id]=Array.from(row.querySelectorAll('[data-prop]')).map(input=>input.value)
  }
  const r=recBy(id),pend=pending(r).length
  const original=files.has(id)?button('original:'+id,'Save original','Download'):''
  show(fromReview?'Source document':'Record details',`<div class="item docintro">${tile(...records[r.type])}<span class="meta"><strong>${esc(r.name)}</strong><small>${esc(r.source)} · ${pretty(r.date)}</small></span></div>
    <div class="between wrap"><span class="chip">${r.type}</span>${r.user?button('deleteRecord:'+id,'Remove','Trash2','dangerText'):''}</div>
    ${r.note?`<p class="notice">${esc(r.note)}</p>`:''}
    <pre class="sheet">${sourceSheet(r)}</pre>
    ${r.actions.length?`<h3>MediAgent activity</h3><div class="list mini">${r.actions.map(a=>`<div class="item"><span class="grow">${esc(a.kind==='allergy'?'Allergy · '+a.title:a.title)}</span><small>${a.state==='pending'?'Needs review':a.state==='approved'?'Approved':'Dismissed'}</small></div>`).join('')}</div>`:'<p class="caption">No matching reminders or VitaKey updates detected. Review the text for anything missed.</p>'}`,
    original+(fromReview?button('backreview:'+id,'Back to actions','','btn primary'):pend?button('review:'+id,'Review actions ('+pend+')','ListChecks','btn primary'):button('newfrom:'+id,'Add reminder','Plus','btn primary')),'wide')
}
function upload(){staged=null;
  show('Upload record',`<p class="sub">Use fictional data only. The record stays in this tab and clears on refresh.</p>
    <label class="drop" id="drop"><input type="file" id="file" accept=".txt,.pdf,.png,.jpeg,.jpg,.webp"><span class="tile mint">${i('CloudUpload',26)}</span><strong>Choose a file or drop it here</strong><small>PDF, TXT, JPG, PNG or WebP · Up to 10 MB</small><small>First 5 pages · Printed English</small></label>
    <div class="between wrap"><h3>Try a sample record</h3>${link('paste','Paste text')}</div>
    <div class="list samples">${[['prescription','Prescription','Medication and follow-up'],['lab','Lab report','Repeat test'],['discharge','Discharge summary','Follow-up, test and allergy']].map(([k,n,label])=>`<button class="item" data-action="sample:${k}">${tile(...records[n])}<span class="meta"><strong>${n}</strong><small>${label}</small></span>${i('ChevronRight',18)}</button>`).join('')}</div>`)
}
const formBtn=(form,label,icon='Check')=>`<button class="btn primary" type="submit" form="${form}">${i(icon,18)}${label}</button>`
function field(label,name,value='',type='text',more=''){
  return `<label>${label}<input name="${name}" type="${type}" value="${esc(value)}" ${more}></label>`
}
function select(label,name,choices,chosen){
  return `<label>${label}<div class="select"><select name="${name}">${choices.map(([k,v])=>`<option value="${k}" ${k===chosen?'selected':''}>${v}</option>`).join('')}</select>${i('ChevronDown',17)}</div></label>`
}
function paste(){
  show('Paste a record',`<form id="pasteForm" class="form"><p class="sub">Use a fictional record. Put each instruction on a separate line.</p>
    ${field('Record title','name','','text','required maxlength="65" placeholder="Visit note"')}
    <label>Record text<textarea name="text" required maxlength="60000" rows="8" placeholder="Follow-up with Dr. Rao on ${shift(today(),3)} at 10:00 AM.&#10;Allergies: Latex"></textarea></label></form>`,
    button('upload','Cancel')+formBtn('pasteForm','Find actions','Sparkles'),'','upload')
}
function processView(){
  show('Reading record',`<div class="success">${i('LoaderCircle',38)}<h3 id="progress" role="status">Reading document…</h3><p>Processing locally in this browser.</p></div>`,button('close','Cancel'))
  const token=busy
  return {active:()=>busy===token,update:msg=>{if(busy===token)$('progress').textContent=msg}}
}
async function readFile(file){
  if(!file)return
  const ext=file.name.split('.').pop().toUpperCase()
  if(!['PDF','TXT','JPEG','JPG','PNG','WEBP'].includes(ext)||file.size>10*1024*1024)return errorDialog('Choose a PDF, TXT, PNG, JPG or WebP file up to 10 MB.')
  const task=processView()
  let timer
  try{
    const data=await Promise.race([ext==='TXT'?file.text().then(text=>({text:text.slice(0,60000),truncated:text.length>60000})):extract(file,ext,task.update),new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error('timeout')),65000)})])
    if(!task.active())return
    if(!data.text?.trim()||data.text.includes('\0'))throw Error()
    const notes=[data.truncated?'Only the first 5 pages or 60,000 characters were read.':'',data.used?'OCR was used. Check extracted text against the original.':''].filter(Boolean).join(' ')
    prepare({name:file.name.replace(/\.[^.]+$/,'').slice(0,65),text:data.text,date:today(),source:'Uploaded file',note:notes},file)
  }catch{if(task.active())errorDialog('Couldn’t read that file. Try a clearer printed page, an unlocked PDF or pasted text.')}
  finally{clearTimeout(timer)}
}
function errorDialog(msg){
  show('Unable to read record',`<p>${esc(msg)}</p>`,button('paste','Paste text')+button('upload','Try again','','btn primary'))
}
let staged=null
function prepare(input,file=null){
  if(!input.text.trim()||!input.name.trim())return errorDialog('Add a title and readable text to analyse.')
  const r=buildRecord({...input,user:true},freshId())
  staged={r,file}
  const match=state.records.find(x=>x.text.trim()===r.text.trim())
  if(match){
    show('Record already saved',`<p>A copy of this record is already in your vault. Open it to review the original actions.</p>`,button('upload','Try another')+button((pending(match).length?'review:':'record:')+match.id,'Open record','','btn primary'))
    return
  }
  const n=r.actions.length
  show('Review record',`<div class="docHint">${i('Sparkles',19)} MediAgent found ${n||'no'} suggested action${n===1?'':'s'}</div>
    <p class="sub">Check the text, category and record date before saving. You can review actions separately.</p>
    ${r.note?`<p class="notice">${esc(r.note)}</p>`:''}
    <form id="recordForm" class="form">${field('Record title','name',r.name,'text','maxlength="65" required')}
    <div class="times">${select('Category','type',Object.keys(records).map(k=>[k,k]),r.type)}${field('Record date','date',getDate(r.text.split('\n').find(l=>/^(?:record|discharge|visit|report)?\s*date\s*[:\-]/i.test(l))||'')||r.date,'date','required max="'+today()+'"')}</div>
    ${field('Provider or source','source',r.source,'text','required maxlength="60"')}
    <label>Extracted text<textarea rows="6" name="text" required maxlength="60000">${esc(r.text)}</textarea></label></form>`,
    button('upload','Cancel')+formBtn('recordForm','Save and continue'),'wide')
}
function saveRecord(data){
  const {r,file}=staged
  if(!data.name.trim()||!data.text.trim()||!data.source.trim())return toast('Please fill in each field.')
  const match=state.records.find(x=>x.text.trim()===data.text.trim())
  if(match)return recordDetail(match.id)
  const rec=buildRecord({...r,...data,name:data.name.trim()},r.id);rec.type=data.type
  if(file)files.set(rec.id,file)
  state.records.unshift(rec);staged=null;query='';filter='All';render()
  if(rec.actions.length)review(rec.id)
  else recordDetail(rec.id)
}


function taskDetail(id){
  const t=taskBy(id),r=recBy(t.record)
  show('Reminder',`<div class="item docintro">${tile(...types[t.kind].slice(0,2))}<span class="meta"><strong>${esc(t.title)}</strong><small>${types[t.kind][2]} · ${t.done?'Completed':'Scheduled'}</small></span></div>
    <p class="detail">${i('CalendarDays')}${pretty(t.date)} · ${clock(t.time)}</p>
    ${t.note?`<p class="detail">${i('NotebookText')}${esc(t.note)}</p>`:''}
    ${r?`<button class="detail" data-action="record:${r.id}">${i('FileText')}${esc(r.name)} ${i('ChevronRight',16)}</button>`:''}
    <div class="between wrap tools">${button('edittask:'+id,'Edit','PencilLine','link')}${button('export:'+id,'Save to calendar','CalendarPlus','link')}${button('deleteTask:'+id,'Delete','Trash2','dangerText')}</div>`,
    button('check:'+id,t.done?'Mark incomplete':'Mark complete',t.done?'Undo2':'Check','btn primary'))
}
function editTask(id='',record=''){
  const t=taskBy(id)||{kind:'visit',title:'',date:day,time:'',note:'',record}
  show(id?'Edit reminder':'Add reminder',`<form id="taskForm" class="form" data-id="${id}" data-record="${t.record}">
   ${field('Reminder','title',t.title,'text','required maxlength="80" placeholder="Follow-up appointment"')}
   ${select('Category','kind',['visit','med','lab','other'].map(k=>[k,types[k][2]]),t.kind)}
   <div class="times">${field('Date','date',t.date,'date','required')}${field('Time','time',t.time,'time','required')}</div>
   ${field('Notes (optional)','note',t.note,'text','maxlength="150" placeholder="Provider or location"')}
   <p class="caption">This creates a one-time reminder in this tab. Save to your calendar for an alert outside the demo.</p></form>`,
   button('close','Cancel')+formBtn('taskForm','Save reminder'))
}
function saveTask(data,form){
  let t=taskBy(form.dataset.id)
  if(!data.title.trim())return toast('Enter a reminder title.')
  if(t)Object.assign(t,data)
  else state.tasks.push({...data,done:false,id:freshId(),record:form.dataset.record})
  day=data.date;activeTaskFilter='Day'
  if(page!=='home'||day<shift(today(),-3)||day>shift(today(),3))openPage('reminders',false)
  else {close();render()}
  toast('Reminder saved')
}
function download(name,data,type){
  const url=URL.createObjectURL(data instanceof Blob?data:new Blob([data],{type}))
  const a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000)
}
function calendarFile(ids){
  const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//MediVault//MediAgent Demo//EN','CALSCALE:GREGORIAN']
  const stamp=d=>d.toISOString().replace(/[-:]/g,'').replace(/\.\d+Z/,'Z')
  const safe=s=>s.replace(/\\/g,'\\\\').replace(/\r?\n/g,'\\n').replace(/([,;])/g,'\\$1')
  for(let id of ids.split(',')){
    const t=taskBy(id),d=new Date(t.date+'T'+t.time+':00')
    lines.push('BEGIN:VEVENT','UID:'+id+'-'+stamp(d)+'@mediagent.demo','DTSTAMP:'+stamp(new Date()),'DTSTART:'+stamp(d),'DTEND:'+stamp(new Date(+d+900000)),'SUMMARY:Demo - '+safe(t.title),'DESCRIPTION:Fictional MediVault reminder','BEGIN:VALARM','TRIGGER:-PT15M','ACTION:DISPLAY','DESCRIPTION:MediVault demo reminder','END:VALARM','END:VEVENT')
  }
  lines.push('END:VCALENDAR','')
  download('MediVault-reminders.ics',lines.join('\r\n'),'text/calendar;charset=utf-8')
}
function editVita(){
  show('Edit VitaKey',`<p class="sub">Checked details appear as plain text when anyone scans your code. Use fictional details only.</p>
   <form class="form" id="vitaForm">${Object.keys(fieldNames).map(f=>`<div class="shareField">${field(fieldNames[f][0],f,state.person[f],'text','maxlength="'+(f==='allergy'?110:f==='blood'?5:f==='phone'?20:34)+'" '+(f==='name'?'required':''))}<label class="inline"><input type="checkbox" aria-label="Share ${fieldNames[f][0]}" name="enabled" value="${f}" ${state.enabled.includes(f)?'checked':''}>Share</label></div>`).join('')}<p class="caption">Saving changes the live demo code. Previously saved copies still contain the original text.</p></form>`,
  button('close','Cancel')+formBtn('vitaForm','Update VitaKey'))
}
function saveVita(data){
  const enabled=data.getAll('enabled')
  if(!enabled.length||!data.get('name').trim()||enabled.some(f=>!data.get(f).trim()))return toast('Fill in the name and choose at least one complete field.')
  const prev=state.person,prevEnabled=state.enabled
  state.person=Object.fromEntries(Object.keys(fieldNames).map(f=>[f,data.get(f).trim()]));state.enabled=enabled
  try{qrSvg()}catch{state.person=prev;state.enabled=prevEnabled;return toast('Details too long. Shorten the fields and try again.')}
  close();render();toast('VitaKey updated')
}
function notifications(){
  const plans=waiting(),tasks=sortedTasks().filter(t=>t.date===today()&&!t.done)
  show('Notifications',`<div class="list">${plans.map(r=>`<button class="item" data-action="review:${r.id}">${tile('Sparkles')}<span class="meta"><strong>${esc(r.name)}</strong><small>${pending(r).length} pending · Review actions</small></span>${i('ChevronRight',19)}</button>`).join('')}${tasks.map(t=>`<button class="item" data-action="task:${t.id}">${tile(...types[t.kind].slice(0,2))}<span class="meta"><strong>${esc(t.title)}</strong><small>Today · ${clock(t.time)}</small></span>${i('ChevronRight',19)}</button>`).join('')||(!plans.length?empty('Bell','You’re all caught up','No pending actions or reminders for today.'):'')}</div>`)
}
function about(){
  show('Privacy and demo limits',`<div class="about"><h3>${i('Sparkles')} MediAgent in MediVault</h3>
    <p>Try a fictional prescription or upload a sample document. MediAgent reads printed English locally. It uses rules and a small text classifier trained on fictional examples to suggest reminders. Allergy updates require an explicit label and your approval.</p>
    <p>Text recognition may miss or misread information. Check the original and approve each change. This prototype is for demonstration only and doesn’t provide medical advice.</p>
    <p>The question box looks up details in this demo using keywords. Browser dictation is optional and may use an external speech service.</p><p>Files and changes last only in this tab. Refreshing restores the sample profile. Reminders stay inside the app unless you import the exported calendar file.</p>
    <p>VitaKey contains the selected fields in plain text. Anyone with a copy can read those fields.</p></div>`,button('close','Got it','','btn primary'))
}
function profile(){
  show('Demo profile',`<div class="item docintro">${tile('UserRound')}<span class="meta"><strong>${esc(state.person.name)}</strong><small>Fictional patient · Demo mode</small></span></div><div class="list">${[['ask','AudioLines','Ask MediAgent'],['notifications','Bell','Notifications'],['go:vitakey','ShieldPlus','Manage VitaKey'],['about','Info','About this demo'],['reset','RotateCcw','Reset demo']].map(([a,ico,n])=>`<button class="item" data-action="${a}">${i(ico)}<span class="grow">${n}</span>${i('ChevronRight',17)}</button>`).join('')}</div>`)
}
function confirmAction(title,message,label,action){show(title,`<p>${esc(message)}</p>`,button('close','Cancel')+button(action,label,'','btn red'))}
function act(action){
  const [a,k]=action.split(':')
  switch(a){
    case 'display':return setDisplay()
    case 'menu':return menuToggle('landingNav')
    case 'features':return menuToggle('featureMenu')
    case 'timeline':return timeline()
    case 'tour':return tour()
    case 'tourPrev':playing=false;return slide(Math.max(0,tourIndex-1))
    case 'tourNext':playing=false;return slide(tourIndex+1)
    case 'tourPlay':playing=!playing;return slide(tourIndex===3?0:tourIndex)
    case 'step':playing=false;return slide(Number(k))
    case 'showdoc':return recordDetail(k)
    case 'approvehome':return reviewFromHome()
    case 'editaction':return focusAction(k)
    case 'dismisshome':{
      const a=pending(waiting()[0]).find(a=>a.id===k)
      a.state='dismissed'
      close();render();toast('Action dismissed');break
    }
    case 'suggest':return ask(questions[Number(k)])
    case 'ask':return ask()
    case 'dictate':return voiceInfo()
    case 'listen':return listen()
    case 'go':return openPage(k)
    case 'close':return close()
    case 'about':return about()
    case 'profile':return profile()
    case 'notifications':return notifications()
    case 'review':return review(k)
    case 'backreview':return review(k,true)
    case 'source':return recordDetail(k,true)
    case 'approve':return approve()
    case 'ignore':{
      const r=recBy(reviewDraft.record)
      r.actions.find(x=>x.id===k).state='dismissed'
      reviewDraft.selected.delete(k);render()
      if(pending(r).length){modal.querySelector('[data-id="'+k+'"]').remove();refreshSelected()}
      else {close();toast('Action dismissed')}
      break
    }
    case 'record':return recordDetail(k)
    case 'upload':return upload()
    case 'paste':return paste()
    case 'sample':return prepare(example(k))
    case 'original':return download(files.get(k).name,files.get(k))
    case 'deleteRecord':return confirmAction('Remove record?','This removes the uploaded record and its pending suggestions. Already approved reminders and card changes will stay.','Remove','erase:'+k)
    case 'erase':
      files.delete(k);state.records=state.records.filter(r=>r.id!==k);state.tasks.forEach(t=>{if(t.record===k)t.record=''});close();render();toast('Record removed');break
    case 'alltasks':activeTaskFilter='All';return openPage('reminders',false)
    case 'day':day=k;render();break
    case 'filter':activeTaskFilter=k;render();break
    case 'check':{
      const task=taskBy(k);task.done=!task.done
      close();render();toast(task.done?'Reminder completed':'Reminder reopened');break
    }
    case 'task':return taskDetail(k)
    case 'newtask':return editTask()
    case 'newfrom':return editTask('',k)
    case 'edittask':return editTask(k)
    case 'export':return calendarFile(k)
    case 'deleteTask':return confirmAction('Delete reminder?','This removes it from the demo schedule.','Delete','removeTask:'+k)
    case 'removeTask':state.tasks=state.tasks.filter(t=>t.id!==k);close();render();toast('Reminder deleted');break
    case 'editvita':return editVita()
    case 'expand':return show('Emergency QR code',`<div class="expand">${qrSvg()}<p>Scan to read the fictional details below.</p></div>${fieldRows(state.enabled)}`,button('downloadqr','Save QR','Download','btn primary'))
    case 'downloadqr':return download('VitaKey-demo.svg',qrSvg().replace('class="qr"','width="720" height="720"'),'image/svg+xml')
    case 'reset':return confirmAction('Reset demo?','Uploaded files and changes in this tab will be cleared. The fictional records and reminders will be restored.','Reset demo','resetConfirmed')
    case 'resetConfirmed':state=makeSeed();picked.clear();files.clear();staged=null;openPage(page==='intro'?'intro':'home');toast('Demo restored');break
  }
}
document.addEventListener('click',e=>{const b=e.target.closest('button[data-action]');if(b&&!b.disabled)act(b.dataset.action)})
document.addEventListener('change',e=>{
  const el=e.target
  if(el.dataset.dashboard)toggleHomeItem(el)
  if(el.id==='filter'){filter=el.value;$('recordList').innerHTML=filteredRecords()}
  if(el.dataset.pick){const s=reviewDraft.selected;picked.set(el.dataset.pick,el.checked)
    const bg=main.querySelector('[data-dashboard="'+el.dataset.pick+'"]')
    if(bg){bg.checked=el.checked;toggleHomeItem(bg)}
    el.checked?s.add(el.dataset.pick):s.delete(el.dataset.pick);refreshSelected()}
  if(el.id==='file')readFile(el.files[0])
  if(el.dataset.prop && modal.open && reviewDraft){
    const row=el.closest('[data-id]')
    const a=recBy(reviewDraft.record).actions.find(v=>v.id===row.dataset.id)
    a[el.dataset.prop]=el.value
    if(page==='home'||page==='intro')render()
  }
})
document.addEventListener('input',e=>{
  if(e.target.id==='search'){query=e.target.value;$('recordList').innerHTML=filteredRecords()}
})
for(const ev of ['dragover','dragleave','drop'])document.addEventListener(ev,e=>{
  const zone=e.target.closest('#drop')
  if(!zone){if(e.dataTransfer?.types.includes('Files'))e.preventDefault();return}
  e.preventDefault();zone.classList.toggle('over',ev==='dragover')
  if(ev==='drop')readFile(e.dataTransfer.files[0])
})
document.addEventListener('submit',e=>{
  e.preventDefault();const form=e.target,data=new FormData(form),values=Object.fromEntries(data.entries())
  if(form.hasAttribute('data-ask'))return ask(form.querySelector('input').value)
  if(form.id==='actionForm')return saveSelection(form,values)
  if(form.id==='taskForm')saveTask(values,form)
  if(form.id==='recordForm')saveRecord(values)
  if(form.id==='pasteForm')prepare({...values,source:'Pasted text',date:today()})
  if(form.id==='vitaForm')saveVita(data)
})
page=route()
render()
