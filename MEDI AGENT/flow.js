import {today,clock,pretty} from './agent.js'

// The homepage diagram and the workspace read from the same demo state.
export function brand(i){
  return `<button class="brand" data-action="go:intro" aria-label="MediVault home"><span class="vaultMark">${i('BeatShield',30)}</span>MediVault<span class="brandPair">${i('X',16)}<span>${i('Sparkles',25)}MediAgent</span></span></button>`
}
export const features=[
  ['FileText','Understand records','Check the instructions in each record.','upload'],
  ['FolderClosed','Organize documents','Browse your records by type, date or provider.','go:records'],
  ['Bell','Smart reminders','Track medicines, tests and follow-up visits.','go:reminders'],
  ['ShieldCheck','VitaKey emergency ID','Choose what to share in your QR code.','go:vitakey']
]
export function introBar({i,button,iconBtn,light}){
  return `<div class="bar">${brand(i)}
    <nav class="landingNav" id="landingNav" aria-label="Explore">
      <div class="featureNav"><button data-action="features" aria-expanded="false" aria-controls="featureMenu">Features ${i('ChevronDown',15)}</button>
      <div id="featureMenu" hidden>${features.map(([icon,title,,action])=>button(action,title,icon,'')).join('')}</div></div>
      ${button('tour','How it works','','')}
      ${button('go:vitakey','VitaKey integration','','')}
      ${button('timeline','Medical timeline','','')}
      ${button('about','Privacy','','')}
    </nav>
    <div class="end">${iconBtn('display',light?'Switch to dark mode':'Switch to light mode',light?'Moon':'Sun',21,'switch')}
    ${button('go:home','Try MediAgent','','btn primary startBtn')}
    <button class="menuBtn iconbtn" aria-label="Navigation" aria-controls="landingNav" aria-expanded="false" data-action="menu">${i('Menu',23)}</button></div></div>`
}

// Luminous filaments are drawn around the same center as the connecting paths.
export function orb(i,caption='MediAgent'){
  const loops=Array.from({length:15},(_,k)=>{
    const a=k*43+14, w=41+k%6*7
    return `<ellipse cx="100" cy="100" rx="96" ry="${w}" transform="rotate(${a} 100 100)" opacity="${.15+(k%5)*.06}"/>`
  }).join('')
  const stars=[[22,47,5],[45,26,3],[144,18,4],[166,40,3],[16,139,3],[57,179,3],[153,172,5],[186,113,2.5],[53,46,2.2],[157,151,2.6],[129,191,2]]
  return `<span class="sphere" aria-hidden="true">
    <svg class="filaments" viewBox="0 0 200 200" fill="none">
      <g stroke="currentColor" stroke-width=".85">${loops}</g>
      <g fill="white">${stars.map(([x,y,r])=>`<circle cx="${x}" cy="${y}" r="${r*2}" class="sparkHalo"/><circle cx="${x}" cy="${y}" r="${r*.68}"/>`).join('')}</g>
    </svg><span class="orbText">${i('Sparkles',25)}<b>${caption}</b></span></span>`
}
function wiring(){
  // Rectangles and paths share a 640 × 452 coordinate system.
  const lines=[
    ['M196 113H214Q227 113 227 126V177Q227 191 241 191H267','aqua',0],
    ['M264 264H240Q226 264 226 278V336Q226 350 212 350H197','aqua',-.8],
    ['M372 186H391Q404 186 404 173V83Q404 69 419 69H439','sky',-1.1],
    ['M380 209H414Q425 209 425 198V187Q425 177 436 177H455','aqua',-.9],
    ['M385 229H455','sky',-.3],
    ['M380 248H411Q425 248 425 262V267Q425 280 439 280H455','aqua',-1.5],
    ['M372 269H391Q404 269 404 282V372Q404 385 417 385H440','sky',-.5]
  ]
  return `<svg class="wires" aria-hidden="true" viewBox="0 0 640 452" preserveAspectRatio="none" fill="none"><defs>
    ${['aqua','sky'].map(c=>`<marker id="${c}Tip" class="${c}" markerWidth="7" markerHeight="7" orient="auto" refX="5.8" refY="3.5"><path d="M1 1 6 3.5 1 6Z" fill="currentColor"/></marker>`).join('')}
    </defs>
    <g class="orbitRings">${[103,148,191,228].map(r=>`<circle cx="317" cy="228" r="${r}"/>`).join('')}</g>
    ${lines.map(([d,c,t])=>`<g class="${c} wire" stroke="currentColor" stroke-width="2" stroke-linecap="round">
        <path d="${d}" marker-end="url(#${c}Tip)"/><path class="energy" stroke-dasharray="4 96" stroke-width="2.5" pathLength="100" d="${d}" style="animation-delay:${t}s"/>
    </g>`).join('')}
    <g class="specks" fill="currentColor">${[[251,144],[284,153],[369,132],[380,158],[291,309],[389,317],[324,333],[246,284],[328,107],[257,220],[335,145]].map(([x,y],k)=>`<circle cx="${x}" cy="${y}" r="${1+k%3*.6}"/>`).join('')}</g>
  </svg>`
}
export function paper(id='pageFill'){
  return `<span class="paperWrap" aria-hidden="true">
    <svg viewBox="0 0 152 130" fill="none">
      <defs><linearGradient id="${id}" x1="0" y1="0" x2=".94" y2=".95"><stop stop-color="white"/><stop offset=".54" stop-color="#ecf4ff"/><stop offset="1" stop-color="#ccdeec"/></linearGradient></defs>
      <path d="M31 4H101L121 24V122Q121 126 117 126H31Q27 126 27 122V8Q27 4 31 4Z" fill="url(#${id})"/>
      <path d="M101 5 122 25H105Q101 25 101 21Z" fill="#98afc3" opacity=".5"/><path d="M101 4V20Q101 24 105 24H121" fill="white"/>
      <g stroke="#547994" stroke-linecap="round"><path d="M37 24V13h4c5 0 5 6 0 6h-4m4 0 7 9m0-7-6 7" stroke-width="1.4"/>
      <path d="M63 14h27M56 19h34M55 24h17M78 24h10M36 35h74M36 41h19M60 41h28M94 41h13M36 47h48M36 58h26M69 58h40M36 65h70M36 70h46M36 80h39M81 80h22M36 87h48M36 93h68M36 108h28M36 114h20" opacity=".39" stroke-width="1.45"/>
      <path d="M82 115q13-24 13-16t-10 13q-6 1 8-5t-1 5t7-7l-2 6 6-3 1 2 8-3"/></g>
    </svg><span class="scanner"><span></span></span></span>`
}
const compact=d=>pretty(d,{day:'numeric',month:'short'})
export function timelineEvents(state){
  const records=state.records.map(r=>({date:r.date,label:r.name,detail:r.source,action:'record:'+r.id,icon:'FileText'}))
  const tasks=state.tasks.map(t=>({date:t.date,time:t.time,label:t.title,detail:(t.done?'Completed':'Reminder')+' · '+clock(t.time),action:'task:'+t.id,icon:t.done?'CheckCircle2':'CalendarDays'}))
  return [...records,...tasks].sort((a,b)=>(a.date+(a.time||'')).localeCompare(b.date+(b.time||'')))
}
function diagram({state,i,esc,qrSvg,pending,waiting,sortedTasks}){
  const record=waiting()[0]||state.records[0], actions=pending(record)
  const pendingReminders=actions.filter(x=>x.kind!=='allergy')
  const reminders=(pendingReminders.length?pendingReminders:sortedTasks().filter(t=>!t.done&&t.date>=today())).slice(0,2)
  const newCard=actions.some(x=>x.kind==='allergy')
  const title=esc(record.name),review='review:'+record.id
  const when=t=>t.date&&t.time?compact(t.date)+' · '+clock(t.time):'Check date and time'
  const shortTask=t=>t.kind==='visit'?t.title.replace(/^Follow-up with Dr\. (.+)$/,'Dr. $1 visit').replace('Follow-up appointment','Follow-up'):t.title
  const history=state.records.slice().sort((a,b)=>b.date.localeCompare(a.date)).slice(0,3).reverse()
  return `<section class="flowVisual" aria-label="Interactive demo">
    <h2>How MediAgent works in real time</h2>
    <div class="flowFrame">
      ${wiring()}
      <button class="node recordNode" data-action="record:${record.id}" aria-label="View source record, ${title}">
        <strong>Record uploaded</strong>${paper()}
        <span class="readTitle" title="${title}">${i('FileText',15)}<span>${title}</span></span>
        <small>${i('CheckCircle2',14)} Record analyzed</small>
      </button>
      <button class="node keyNode" data-action="go:vitakey" aria-label="Open VitaKey emergency card">
        <strong>${i('ShieldPlus',17)} VitaKey emergency ID</strong>
        <span class="idPreview">${qrSvg()}<span class="idText"><span><img src="aarav.webp" alt=""><b>${esc(state.enabled.includes('name')?state.person.name:'Demo patient')}</b></span>
          <small>${state.enabled.includes('blood')?'Blood type '+esc(state.person.blood):'Demo profile'}</small>
          <small>${state.enabled.length} shared details</small>
        </span></span>
        <span class="cardState">${i('ShieldCheck',14)} ${newCard?'Update for review':'View emergency QR'}</span>
      </button>
      <button class="orbNode" aria-label="Ask MediAgent" title="Ask MediAgent" data-action="ask">${orb(i)}</button>
      <button class="node reminderNode" data-action="${pendingReminders.length?review:'go:reminders'}" aria-label="${pendingReminders.length?'Review suggested reminders':'Open reminders'}">
        <strong>Smart reminders</strong>
        ${reminders.map(t=>`<span class="tinyTask">${i(({med:'Pill',visit:'CalendarDays',lab:'FlaskConical'})[t.kind]||'Bell',17)}<span><b title="${esc(t.title)}">${esc(shortTask(t))}</b><small>${when(t)}</small></span></span>`).join('')||'<span>All caught up</span>'}
        <span class="statusText">${i(pendingReminders.length?'Clock3':'CheckCircle2',13)} ${pendingReminders.length?'Awaiting approval':'View schedule'}</span>
      </button>
      <button class="node summaryNode sumA" data-action="go:records">${i('Sparkles',17)}<span>Record organized</span></button>
      <button class="node summaryNode sumB" data-action="${actions.length?review:'go:reminders'}">${i('CalendarCheck',17)}<span>${actions.length?'Review '+actions.length+' action'+(actions.length>1?'s':''):'View reminders'}</span></button>
      <button class="node summaryNode sumC" data-action="${newCard?review:'go:vitakey'}">${i('KeyRound',17)}<span>${newCard?'VitaKey update':'View VitaKey'}</span></button>
      <button class="node timelineNode" data-action="timeline" aria-label="Open medical timeline">
        <strong>Health timeline</strong>
        <span class="historyList">${history.map(r=>`<span><b>${compact(r.date)}</b><span>${r.type==="Discharge summary"?"Discharge":esc(r.type)}</span></span>`).join('')}</span>
      </button>
    </div></section>`
}
export function landing(context){
  const {i,button}=context
  return `<div class="hero">
    <section class="introCopy">
      <div class="kicker">${i('Shine',16)} Introducing MediAgent <span>·</span><span>AI healthcare assistant</span></div>
      <h1>MediVault stores.<br><span>VitaKey connects.</span><br><span>MediAgent acts.</span>${i('Sparkles',37)}</h1>
      <p>MediAgent reads your medical records, organizes your history, and suggests medication reminders, follow-ups and VitaKey updates for you to approve.</p>
      <div class="heroButtons">${button('upload','Upload a record','Upload','btn primary')+button('tour','Watch how it works','Play','btn secondary')}</div>
      <button type="button" class="trust" data-action="about">${i('LockKeyhole',15)}<span>Processed in your browser <em>·</em> Fictional data only</span></button>
      <div class="docTags">${[['sample:prescription','Prescriptions'],['sample:lab','Lab reports'],['sample:discharge','Discharge summaries'],['go:reminders','Follow-ups']].map(([action,title])=>button(action,title,'Check','tag')).join('')}</div>
    </section>
    ${diagram(context)}</div>
    <section class="featureStrip" aria-label="Features">${features.map(([ic,title,desc,action])=>`<button data-action="${action}" class="feature"><span>${i(ic,26)}</span><span><strong>${title}</strong><span>${desc}</span></span></button>`).join('')}</section>`
}

// Self-contained walkthrough uses a fictional example and never edits the active record.
export function tourSlides({i,qrSvg}){
  return [
    ['Read the record','Start with a sample discharge summary. MediAgent reads the printed text in your browser and identifies dates, tests and follow-ups.',
      `<div class="tourPaper">${paper("tourPage")}<div><b>Discharge summary</b><span>Greenwood Hospital</span><span class="readStatus">${i('FileCheck2')} Record analyzed</span></div></div>`],
    ['Check the suggestions','Compare the proposed reminders with the source. Change the time or deselect any item before approving.',
      `<div class="tourRows"><span>${i('FlaskConical')} Blood test <b>8:30 AM</b>${i('CheckCircle2')}</span><span>${i('CalendarDays')} Follow-up with Dr. Shah <b>10:30 AM</b>${i('CheckCircle2')}</span></div>`],
    ['Choose what to share','An allergy suggestion starts unchecked. You decide whether to add it to VitaKey. Anyone with the code can read the details you choose to share.',
      `<div class="tourPaper">${qrSvg()}<div><b>VitaKey</b><span>Emergency ID</span><span class="readStatus">${i('ShieldCheck')} Your approval required</span></div></div>`],
    ['Find your next reminder','Approved reminders appear on your schedule. Export them to a calendar for alerts outside the demo, or ask MediAgent what’s coming up.',
      `<div class="tourRows"><span>${i('CalendarCheck')} 2 reminders added</span><span>${i('Sparkles')} What’s on my schedule?</span></div>`]
  ]
}
