import {pretty,clock,today,shift} from './agent.js'
const short = d=>pretty(d,{day:'numeric',month:'short'})
const dateTime = t=>[t.date&&short(t.date),t.time&&clock(t.time)].filter(Boolean).join(' · ')
const describe = a=>a.kind==='allergy'?'VitaKey · '+a.title:[a.title,dateTime(a)].filter(Boolean).join(' · ')
export const questions=['What needs my approval?','What’s on my schedule today?','When is my next follow-up?','What’s on my VitaKey?']
export function answer(question,s){
 const q=question.toLowerCase().trim()
 const rows=[],add=(title,detail,action)=>rows.push({title,detail,action})
 const out=message=>({message,rows:rows.slice(0,8)})
 const w=(word)=>q.includes(word)
 const record=r=>add(r.name,pretty(r.date)+' · '+r.source,'record:'+r.id)
 const pending=s.records.flatMap(r=>r.actions.filter(a=>a.state==='pending').map(a=>({...a,record:r.id})))
 if(/diagnos|should i|dose|symptom|what (does|is .*mean)|danger|is it safe|can i take|treat|how much|normal|what should|recommend|safe to/.test(q)){
    return out('I can find instructions in your records, but I can’t interpret results or advise on treatment. Check with your clinician.')
 }
 if(/allerg|vitakey|emergency|blood (group|type)|contact|\bqr\b/.test(q)){
   const fields={name:'Name',allergy:'Allergies',blood:'Blood group',contact:'Emergency contact',phone:'Phone'}
   for(const f of s.enabled)add(fields[f],s.person[f],'go:vitakey')
   for(const p of pending.filter(p=>p.kind==='allergy'))add('Awaiting approval',p.title,'review:'+p.record)
   return out('Here’s the information shared on your current VitaKey. Pending changes stay off the QR code.')
 }
 if(/review|pending|action|approv|plan|discharge|summar|suggest/.test(q)){
    for(const a of pending)add(describe(a),s.records.find(x=>x.id===a.record).name+' · Needs approval','review:'+a.record)
    if(!pending.length||w('discharge'))s.records.filter(x=>x.type==='Discharge summary').forEach(record)
    return out(pending.length?'These suggestions are waiting for your review.':'You’ve reviewed all suggestions.')
 }
 let kind=/appointment|doctor|follow.?up|visit|consult/.test(q)?'visit':/lab|test|blood work|scan/.test(q)?'lab':/medicin|medication|tablet|pill|vitamin/.test(q)?'med':null
 if((kind||/today|tomorrow|schedule|calendar|remind|next|when|upcoming/.test(q))&&!/record|document|report|result|find my prescription/.test(q)){
   const day=w('tomorrow')?shift(today(),1):w('today')?today():null
   const matches=t=>(!kind||kind===t.kind)&&(day?t.date===day:t.date>=today())
   const tasks=s.tasks.filter(t=>matches(t)&&(day||!t.done)).sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time))
   for(const t of tasks)add(t.title,dateTime(t)+(t.done?' · Completed':' · Reminder'),'task:'+t.id)
   for(const a of pending.filter(a=>a.kind!=='allergy'&&matches(a)))add(a.title,dateTime(a)+' · Needs approval','review:'+a.record)
   return out(rows.length?'Here are the matching reminders and any pending suggestions.':'There are no matching reminders. You can add one in Reminders.')
 }
 if(/upload|add.*(file|document|record)/.test(q)){add('Upload record','PDF, image or text','upload');return out('Use a fictional document to test the reader.')}
 const words=q.match(/[a-z0-9]{3,}/g)?.filter(t=>!['this','when','the','what','records','with','where','about','show','have','your','any','find','which','how','from','open','list','are','that','was','recent','for','can','you'].includes(t))||[]
 const results=s.records.map(r=>({r,n:words.filter(t=>(r.name+' '+r.type+' '+r.source+' '+r.text).toLowerCase().includes(t)).length})).filter(x=>x.n).sort((a,b)=>b.n-a.n)
 if(results.length){results.forEach(x=>record(x.r));return out('I found these matching documents. Open one to check its original wording.')}
 if(/document|records|history|files/.test(q)){s.records.forEach(record);return out('These are the records in your vault.')}
 return out('I can look up records, reminders, pending actions and your VitaKey. Try one of the questions below.')
}

