// A small supervised nearest-neighbour text model. Training examples are synthetic.
// Only propose a match when relevant features agree and the runner-up is distinct.
const examples={
  visit:[
    'Come back to the clinic for review','Please see your doctor for a check up','See the cardiologist on date','See the specialist again','See Dr name on date at time','Consult Dr name on date','Consultation with Dr name','Return for a check up','Come back for review','Come back to see the doctor','Recheck at the outpatient clinic','Outpatient review on date','Review with the physician','Review by the specialist','Schedule a consultation with the specialist','Visit our clinic again on date','Next consultation on date','Review in the OPD on date','Please attend outpatient clinic','Clinic review on date','Book a visit to the clinic','Dental review on date','See your primary physician','Meet the consultant on date','Report to the outpatient department','Cardiology consultation on date','Attend a review at the clinic','OPD review with Dr name'
  ],
  lab:[
    'Get a blood test done','Have your blood drawn on date','Blood work due on date','Get the following blood work done','Get CBC done on date','Get a complete blood count on date','Have your laboratory tests done','Have blood work on date','Get a repeat blood test','Arrange a repeat blood count','Please have a repeat CBC','Return for a blood draw','Repeat blood work on date','Get your urine test done','Get your blood tests done','Attend the laboratory for testing','Get an X ray on date','X ray scheduled on date','Ultrasound scheduled on date','Please get a scan on date','Get lab tests done','Return for repeat testing','Have your tests done','Blood sample collection on date','Blood draw scheduled on date'
  ],
  med:[
    'Take your prescribed medication','Medication dose due on date','Next dose on date at time','Next tablet due on date','Remember to take your medicine','Use the prescribed inhaler','Continue the prescribed tablets','Please take your morning medicine','Next medication dose on date','Your next dose is due','Take the evening dose','Next tablet on date','Your medication is due','Next injection due on date'
  ],
  ignore:[
    'Patient name','Discharge summary','Hospital name','Test results received','The doctor reviewed your results','Medication reviewed','The patient attended clinic','The patient was seen by Dr name','Blood drawn at the clinic','Blood test performed','Doctor name','Report prepared on date','Consultant Dr name','Laboratory values','Prescribed medicine list','Prescription','List of appointments','Consultation notes','Clinic address','Date of collection','Last visit to the clinic','I saw this patient today','Sample collection time','Previous medication','Hospital outpatient department','Medical history','Reason for visit','Type of appointment','Discharge medications','Name of the clinic','Total charges','Prescription history','Day of review','Admitted on date','Date of discharge','Summary of visit'
  ]
}
const stop=new Set('on in at by a an with the your for of and to date time name is dr please'.split(' '))
function features(s){
  const w=(s.toLowerCase().match(/[a-z]{2,}/g)||[]).filter(t=>!stop.has(t))
  return [...new Set([...w,...w.slice(1).map((t,j)=>w[j]+' '+t)])]
}
const docs=Object.entries(examples).flatMap(([label,rows])=>rows.map(s=>({label,x:features(s)})))
const weights=new Map()
for(const d of docs)for(const k of d.x)weights.set(k,(weights.get(k)||0)+1)
for(const [k,df] of weights)weights.set(k,1+Math.log((1+docs.length)/(df+1)))
const w2=k=>(weights.get(k)||3)**2
const norm=x=>Math.sqrt(x.reduce((s,k)=>s+w2(k),0))||1
for(const d of docs)d.norm=norm(d.x)
export function predict(s){
  const tokens=features(s)
  if(tokens.length<2)return ''
  const x=new Set(tokens),length=norm(tokens)
  const scores={ignore:0,visit:0,lab:0,med:0}
  for(const d of docs){
    const matches=d.x.filter(k=>x.has(k))
    if(matches.length<2)continue
    const score=matches.reduce((n,k)=>n+w2(k),0)/(length*d.norm)
    scores[d.label]=Math.max(scores[d.label],score)
  }
  const [[best,p],[,q]]=Object.entries(scores).sort((a,b)=>b[1]-a[1])
  if(best==='ignore'||p<.52||p-q<.16)return ''
  return best
}

