import {predict} from './intent.js'
// All action proposals retain their original source line. No clinical inference.
export const key = dt => [dt.getFullYear(),pad(dt.getMonth()+1),pad(dt.getDate())].join('-')
export const pad = n => String(n).padStart(2,'0')
export function shift(day,n){const d=new Date(day+'T12:00:00');d.setDate(d.getDate()+n);return key(d)}
export const today=()=>key(new Date())
export const pretty = (date,fmt={day:'numeric',month:'short',year:'numeric'})=>new Date(date+'T12:00:00').toLocaleDateString('en-GB',fmt)
export const clock = time => time ? (Number(time.slice(0,2))%12||12)+time.slice(2,5)+(Number(time.slice(0,2))<12?' AM':' PM') : ''
export function classify(text){
  const top=text.slice(0,360)
  if(/discharge|after[ -]visit summary/i.test(top)) return 'Discharge summary'
  if(/prescription|^rx\b/im.test(top)) return 'Prescription'
  if(/lab(oratory)? report|pathology|hemoglobin|haemoglobin|complete blood count/i.test(top))return 'Lab report'
  if(/radiology|x.ray|mri report|ultrasound/i.test(top))return 'Imaging'
  if(/\b(visit|clinic|consultation|follow.up|appointment)\b/i.test(top))return 'Visit note'
  return 'Other'
}
export function getDate(line){
  const iso=line.match(/\b(20\d\d)[-/.](\d\d?)[-/.](\d\d?)\b/),dmy=line.match(/\b(\d\d?)[-/.](\d\d?)[-/.](20\d\d)\b/)
  let str=''
  if(iso)str=iso[1]+'-'+pad(iso[2])+'-'+pad(iso[3])
  else if(dmy)str=dmy[3]+'-'+pad(dmy[2])+'-'+pad(dmy[1])
  else {
    const written=line.match(/\b(\d\d?)(?:st|th|nd|rd)?[ -]+(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*[, -]+(20\d\d)\b/i)
    if(written)str=written[3]+'-'+pad(1+'jan feb mar apr may jun jul aug sep oct nov dec'.split(' ').indexOf(written[2].toLowerCase()))+'-'+pad(written[1])
  }
  return str && key(new Date(str+'T12:00:00'))===str ? str:''
}
export function getTime(line){
  const m=line.match(/\b(1[0-2]|0?[1-9])(?:[:.]([0-5]\d))?\s*([ap])\.?m\b/i)
  if(m)return pad(+m[1]%12+(m[3].toLowerCase()==='p'?12:0))+':'+(m[2]||'00')
  return line.match(/\b(?:[01]?\d|2[0-3]):[0-5]\d\b/)?.[0].padStart(5,'0')||''
}
export function plan(text){
  const actions=[], skip=/\b(discontinu\w*|stop\w*|hold|no|not|avoid|cancel\w*|negative|denies|without|consider|declined|history of|possible|suspect\w*|pending|unknown|if|completed|previous|prn|as needed|previously|was|were|performed|done yesterday|result|results|last|returned|past|prior|ruled out|history|requested by)\b|\?/i
  const lines=text.split(/[\n;]+|(?<![Dd][Rr]\.)(?<![Tt]ab\.)(?<=[.])\s+(?=[A-Z])/).map(s=>s.trim().replace(/^[-*•]\s*/,'')).filter(Boolean)
  for(const line of lines.slice(0,1600)){
    if(actions.length>=15)break
    if(skip.test(line)||line.length>260)continue
    let kind='',title=''
    const allergy=line.match(/^(?:drug |known )?allerg(?:y|ies|ic to)\s*[:\-–]?\s+(.+?)\.?$/i)
    if(allergy && !/^(?:n\/?a|none|nil|nkda|unconfirmed|noted|status|test)\b/i.test(allergy[1]) && allergy[1].length<=50) {
      kind='allergy';title=allergy[1].trim()
    } else if(/\b(follow[ -]?up|review visit|appointment|return to clinic|revisit|next visit|consultation with|consult with|see dr)\b/i.test(line)){
      kind='visit';title=line.match(/\bDr\.?\s+([A-Za-z]+(?: [A-Z][a-z]+)?)/)?.[1]
      title=title?'Follow-up with Dr. '+title:'Follow-up appointment'
    } else if(/^(?:lab test|test|investigation|repeat|schedule|book|blood test|cbc|scan|lab work)\b/i.test(line) && !/\b(result|level|range|mg\/dl|mmol)\b/i.test(line)){
      kind='lab';title=line.replace(/^(?:repeat|schedule|book|lab test:|test:|investigation:|scan:)\s*/i,'').split(/\s+(?:on|at|by|after|in|tomorrow|due|–|—|-)\s|\d{4}-\d\d|:/i)[0].trim()||'Lab test'
      title=title.slice(0,1).toUpperCase()+title.slice(1)
    } else if(/^(?:medication|medicine|take|tablet|tab\.?|capsule|cap\.?|medication reminder)\s*[:\s-]/i.test(line) || /\b\d+(?:[.]\d+)?\s*(?:mg|mcg|ml)\b/i.test(line) && /\b(at|daily|morning|evening|night)\b/i.test(line)){
      kind='med';title=line.replace(/^(?:medication reminder|medication|medicine)\s*[:\-]?\s*/i,'').split(/\s+(?:on|at|by|after|in|before|every|for|daily|once|twice|tomorrow|–|—|-)\b|\s+[–—-]\s+/i)[0]||'Medication reminder'
    }
    if(!kind && (getDate(line)||getTime(line)) && !/^(?:date|patient|report|provider|admission|collection date|invoice)\s*:/i.test(line)){
      kind=predict(line)
      if(kind)title=line.split(/\s+(?:on|at|by)\s+(?=\d)/i)[0].replace(/[.]$/,'')
    }
    if(!kind||!title||actions.some(a=>a.source===line))continue
    actions.push({kind,source:line,title:title.slice(0,80),date:getDate(line),time:getTime(line),state:'pending'})
  }
  return actions
}
export function example(which,day=today()){
  switch(which){
    case 'discharge':return {name:'Discharge summary',source:'Greenwood Hospital',date:day,text:[
      'DISCHARGE SUMMARY','Greenwood Hospital · Demo patient','Discharge date: '+day,'',
      'Lab test: Blood test on '+shift(day,2)+' at 08:30 AM.',
      'Follow-up with Dr. Shah on '+shift(day,3)+' at 10:30 AM.',
      'Allergies: Latex','', 'Fictional discharge instructions for prototype testing only.'
    ].join('\n')}
    case 'prescription':return {name:'Clinic prescription',source:'Willow Clinic',date:day,text:[
      'PRESCRIPTION','Willow Clinic · Demo patient','Visit date: '+day,'',
      'Medication: Sample tablet A on '+shift(day,1)+' at 08:00 AM.',
      'Follow-up with Dr. Riya Sen on '+shift(day,7)+' at 11:00 AM.',
      '', 'Fictional prescription. Sample tablet A is a placeholder.'
    ].join('\n')}
    default:return {name:'Lab follow-up note',source:'Meridian Labs',date:day,text:[
      'LAB REPORT','Meridian Labs · Demo patient','Report date: '+day,'',
      'Lab test: Repeat blood count on '+shift(day,4)+' at 09:30 AM.','',
      'Fictional example for prototype testing only.'
    ].join('\n')}
  }
}
export function buildRecord(input,id){
  const type=classify(input.text)
  const actions=plan(input.text).map((a,i)=>({...a,id:id+'-'+i}))
  return {...input,id,type,actions}
}
export function makeSeed(){
  const d=today(),records=[buildRecord(example('discharge',d),'a'),
    buildRecord({name:'Complete blood count',source:'Meridian Labs',date:shift(d,-2),text:'LAB REPORT\nMeridian Labs · Demo patient\nComplete blood count\n\nHaemoglobin   12.8 g/dL\nWhite blood cells   7,200 /µL\nPlatelets   248,000 /µL\n\nFictional measurements for display only.'},'b'),
    buildRecord({name:'General prescription',source:'Willow Clinic',date:shift(d,-5),text:'PRESCRIPTION\nWillow Clinic · Demo patient\nRecorded item: Vitamin D3\n\nDetails omitted from sample. This is fictional data.'},'c'),
    buildRecord({name:'Chest X-ray',source:'Greenwood Hospital',date:shift(d,-14),text:'RADIOLOGY\nGreenwood Hospital · Demo patient\nChest X-ray record\n\nFictional record. No scan attached.'},'d')]
  const tasks=[['med','Vitamin D3','After breakfast','08:00',0,true,'c'],['lab','Blood test','Meridian Labs','11:30',0,false,''],['visit','Follow-up appointment','Dr. Meera Shah','16:00',0,false,''],['visit','Dental check-up','Willow Clinic','12:00',-2,true,''],['med','Medication check','Review prescription','09:00',1,false,'c'],['visit','Eye check-up','Vision Clinic','15:30',3,false,'']]
    .map(([kind,title,note,time,n,done,record],i)=>({kind,title,note,time,date:shift(d,n),done,record,id:'t'+i}))
  return {records,tasks,person:{name:'Aarav Mehta',blood:'O+',allergy:'Penicillin',contact:'Ananya Mehta',phone:'+91 00000 00000'},enabled:['name','blood','allergy','contact','phone']}
}
