const {allowed}=require('../lib/session');
'use strict';
// No customer details, invoice amounts or credentials in notifications.
// Subscription details and VAPID keys remain outside the client-readable workspace data.
const {MongoClient}=require('mongodb');
const {timingSafeEqual,createHash}=require('node:crypto');
const webpush=require('web-push');
let connection;
const deviceId=endpoint=>createHash('sha256').update(endpoint).digest('hex');
const secretOK=()=>typeof process.env.CRON_SECRET==='string'&&process.env.CRON_SECRET.length>=16&&process.env.CRON_SECRET!==process.env.DV_PIN;
const authorized=(req,value)=>{
 if(!value)return false;
 const received=Buffer.from(String(req.headers.authorization||'')),expected=Buffer.from('Bearer '+value);
 return expected.length===received.length&&timingSafeEqual(received,expected)
};
function isEndpoint(endpoint){
 if(typeof endpoint!=='string'||endpoint.length>4096)return false;
 try{
  const url=new URL(endpoint);
  if(url.protocol!=='https:'||url.username||url.password||url.port||url.hash||url.pathname==='/')return false;
  const host=url.hostname.toLowerCase();
  return ['fcm.googleapis.com','android.googleapis.com','updates.push.services.mozilla.com','push.services.mozilla.com','web.push.apple.com','push.apple.com','wns.windows.com','notify.windows.com','push.messaging.yandex.net'].includes(host)||
   ['.push.apple.com','.notify.windows.com','.wns.windows.com','.push.services.mozilla.com'].some(s=>host.endsWith(s))
 }catch{return false}
}
function normalize(sub){
 if(!isEndpoint(sub?.endpoint))return null;
 const {auth,p256dh}=sub.keys||{};
 if(typeof auth!=='string'||typeof p256dh!=='string'||!/^[\w-]{22}={0,2}$/.test(auth)||!/^[\w-]{87}=?$/.test(p256dh))return null;
 return {endpoint:sub.endpoint,keys:{auth,p256dh}}
}
const paymentSum=item=>(item.payments||[]).reduce((n,p)=>n+(p.voidAt?0:p.amount),0);
function pendingAmount(item,rental,t){
 const paid=paymentSum(item);
 if(!rental){
  const amount=item.base+(item.extras||[]).reduce((n,v)=>n+v.cost,0)-(item.discount||0)-(item.used||0)*200;
  return Math.max(0,amount-paid)
 }
 // Running bookings are finalized in the dashboard. Derive the same estimate even when it is closed.
 const until=item.endAt||t;
 const length=item.endAt?item.bank+(item.since?Math.max(0,until-item.since):0):item.limit||item.bank+(item.since?Math.max(0,t-item.since):0);
 const amount=Math.round(Math.floor(length/1000)*item.rate/3600);
 const held=Math.min(item.used||0,Math.max(0,Math.floor((amount-paid)/200)));
 return Math.max(0,amount-paid-held*200)
}
function summary(data,t){
 const day=new Date(t+19800000).toISOString().slice(0,10);
 let today=0,late=0;
 for(const [rows,rental] of [[data.bills,false],[data.running,true]]){
  for(const item of rows||[]){
   if(!item||item.voidAt||!item.deadline||item.deadline>day||!(pendingAmount(item,rental,t)>0))continue;
   if(item.deadline===day)today++;else late++
  }
 }
 return {day,today,late}
}
function subject(){
 if(process.env.VAPID_SUBJECT)return process.env.VAPID_SUBJECT;
 const domain=process.env.VERCEL_PROJECT_PRODUCTION_URL||process.env.VERCEL_URL;
 if(!domain||!/^[\w.-]+$/.test(domain))throw Error('Configure VAPID_SUBJECT');
 return 'https://'+domain
}
async function deliver(sub,keys,payload){
 return webpush.sendNotification(sub,JSON.stringify(payload),{TTL:payload.test?120:10800,urgency:'normal',timeout:6500,
  vapidDetails:{subject:subject(),publicKey:keys.publicKey,privateKey:keys.privateKey}})
}
async function daily(col){
 const doc=await col.findOne({_id:'personal'});
 if(!doc?.data||!doc.push?.keys)return {sent:0};
 const counts=summary(doc.data,Date.now());
 if(!counts.today&&!counts.late)return {sent:0};
 const results=await Promise.all(Object.entries(doc.push.devices||{}).map(async([id,device])=>{
  const sub=normalize(device?.sub);
  if(!sub||id!==deviceId(sub.endpoint)||device.lastDay===counts.day)return 'skipped';
  const path='push.devices.'+id;
  // Atomic per-device claims handle retries and concurrent cron invocations.
  const match={_id:'personal',[path+'.sub.endpoint']:sub.endpoint,'data.revision':doc.data.revision};
  const claim=await col.updateOne({...match,[path+'.lastDay']:{$ne:counts.day}},{$set:{[path+'.lastDay']:counts.day}});
  if(!claim.modifiedCount)return 'skipped';
  try{await deliver(sub,doc.push.keys,counts);return 'sent'}
  catch(error){
   const expired=[404,410].includes(error.statusCode);
   await col.updateOne({_id:'personal',[path+'.lastDay']:counts.day},{$unset:{[expired?path:path+'.lastDay']:''}});
   return expired?'expired':'failed'
  }
 }));
 return {sent:results.filter(v=>v==='sent').length,failed:results.filter(v=>v==='failed').length}
}
async function deviceRequest(col,input,res){
 const {action,endpoint}=input||{};
 const info=()=>col.findOne({_id:'personal'},{projection:{push:1}});
 let doc=await info();
 if(!doc){
  if(action==='status'||action==='remove')return res.json({active:false,scheduled:secretOK()});
  return res.status(409).json({error:'Save the workspace and try enabling alerts again.'})
 }
 if(action==='key'){
  if(!doc.push?.keys){
   await col.updateOne({_id:'personal','push.keys':{$exists:false}},{$set:{'push.keys':webpush.generateVAPIDKeys()}});
   doc=await info()
  }
  return res.json({publicKey:doc.push.keys.publicKey,scheduled:secretOK()})
 }
 const sub=action==='subscribe'?normalize(input.subscription):null;
 const target=action==='subscribe'?sub?.endpoint:endpoint;
 if(!isEndpoint(target))return res.status(400).json({error:'Unsupported push service. Try the latest Chrome, Firefox, Edge or Safari.'});
 const id=deviceId(target),device=doc.push?.devices?.[id],path='push.devices.'+id;
 if(action==='status')return res.json({active:!!device,scheduled:secretOK()});
 if(action==='remove'){
  await col.updateOne({_id:'personal'},{$unset:{[path]:''}});
  return res.json({active:false})
 }
 if(action==='subscribe'){
  if(!device&&Object.keys(doc.push?.devices||{}).length>=20)return res.status(409).json({error:'Turn off notifications on an unused device first.'});
  if(!doc.push?.keys||input.publicKey!==doc.push.keys.publicKey)return res.status(409).json({error:'Device key changed. Try enabling alerts again.'});
  const saved=await col.updateOne({_id:'personal','push.keys.publicKey':input.publicKey},{$set:{[path+'.sub']:sub,[path+'.updatedAt']:Date.now()}});
  if(!saved.matchedCount)return res.status(409).json({error:'Workspace changed. Reload and try again.'});
  return res.json({active:true,scheduled:secretOK()})
 }
 if(action==='test'&&device&&doc.push?.keys){
  const now=Date.now();
  const claim=await col.updateOne({_id:'personal',[path+'.sub.endpoint']:target,$or:[{[path+'.testAt']:{$exists:false}},{[path+'.testAt']:{$lt:now-15000}}]},{$set:{[path+'.testAt']:now}});
  if(!claim.modifiedCount)return res.status(429).json({error:'Wait 15 seconds before another test.'});
  try{await deliver(device.sub,doc.push.keys,{test:true});return res.json({sent:true})}
  catch(error){
   if([404,410].includes(error.statusCode)){
    await col.updateOne({_id:'personal'},{$unset:{[path]:''}});
    return res.status(410).json({error:'Subscription expired. Enable notifications again.'})
   }
   return res.status(502).json({error:'The push service did not accept the test. Check VAPID_SUBJECT and try again.'})
  }
 }
 return res.status(400).json({error:'Enable notifications on this device first.'})
}
module.exports=async(req,res)=>{
 res.setHeader('Cache-Control','no-store');
 const scheduled=req.method==='GET';
 if(!scheduled&&req.method!=='POST'){res.setHeader('Allow','GET, POST');return res.status(405).end()}
 if(scheduled&&!secretOK())return res.status(503).json({error:'Configure CRON_SECRET.'});
 if(scheduled&&!authorized(req,process.env.CRON_SECRET))return res.status(401).json({error:'Unauthorized'});
 try{
  if(!process.env.MONGODB_URI)throw Error('Database configuration');
  if(!connection)connection=new MongoClient(process.env.MONGODB_URI,{serverSelectionTimeoutMS:7000}).connect().catch(e=>{connection=null;throw e});
  const col=(await connection).db(process.env.MONGODB_DB||'dv_studio').collection('workspaces');
  if(scheduled){
   const result=await daily(col);
   return res.status(result.failed?502:200).json(result)
  }
  if(!await allowed(req,(await connection).db(process.env.MONGODB_DB||'dv_studio').collection('dv_auth')))return res.status(401).json({error:'Session expired'});
  const body=typeof req.body==='string'?JSON.parse(req.body):req.body;
  return await deviceRequest(col,body,res)
 }catch(error){
  console.error('Notification service failed',error.name);
  return res.status(503).json({error:'Notifications are unavailable. Check the deployment and database settings.'})
 }
};

