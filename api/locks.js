const {MongoClient}=require('mongodb');
const {rand,digest,allowed}=require('../lib/session');
const {timingSafeEqual,scrypt}=require('node:crypto');
const derive=require('node:util').promisify(scrypt);
let connection;
const locked=s=>s.until&&Date.now()>=s.until?!s.locked:s.locked;
module.exports=async(req,res)=>{
 res.setHeader('Cache-Control','private, no-store');
 const fail=(status,error)=>res.status(status).json({error});
 if(req.method!=='POST'||!req.headers['content-type']?.startsWith('application/json'))return fail(400,'JSON POST required.');
 try{
  const client=await(connection??=new MongoClient(process.env.MONGODB_URI,{serverSelectionTimeoutMS:6000}).connect().catch(e=>{connection=null;throw e}));
  const db=client.db(process.env.MONGODB_DB||'dv_studio'),sites=db.collection('dv_site_locks'),auth=db.collection('dv_auth');
  const {action,id,pin,minutes=0,mode,url,session}=req.body||{};
  async function applyPayment(site){
   if(!site.invoice)return site;
   const doc=await db.collection('workspaces').findOne({_id:'personal'},{projection:{'data.bills':{$elemMatch:{id:site.invoice,at:site.invoiceAt}}}});
   const b=doc?.data?.bills?.[0];
   if(!b||b.voidAt||b.id!==site.invoice||b.at!==site.invoiceAt)return site;
   const total=b.base+b.extras.reduce((n,l)=>n+l.cost,0)-b.discount-(b.used||0)*200;
   const paid=b.payments.reduce((n,p)=>n+(p.voidAt?0:p.amount),0);
   if(!(total>0&&paid>=total))return site;
   const change={locked:false,until:null,invoice:null,invoiceAt:null,changed:Date.now(),version:rand()};
   const result=await sites.updateOne({_id:site._id,version:site.version},{$set:change});
   return result.matchedCount?{...site,...change}:site;
  }
  const validPin=typeof pin==='string'&&/^\d{4,12}$/.test(pin);
  if(action==='check'||action==='enter'){
   const key=/^Bearer ([\w-]{43})$/.exec(req.headers.authorization||'')?.[1];
   let site=key&&await sites.findOne({key:digest(key)});
   if(!site||(site.removed?typeof url!=='string'||digest(url)!==site._id:site.url!==url))return fail(403,'Check connector domain and key.');
   if(site.removed)return res.json({allow:true});
   site=await applyPayment(site);
   if(!site.seen||Date.now()-site.seen>60000)await sites.updateOne({_id:site._id,key:site.key},{$set:{seen:Date.now()}});
   if(!locked(site))return res.json({allow:true});
   const prefix='preview:'+site.version+':';
   if(action==='check'){
    const ok=typeof session==='string'&&/^[\w-]{43}$/.test(session)&&await auth.findOne({_id:prefix+digest(session),expires:{$gt:new Date()}});
    return res.json(ok?{allow:true}:{allow:false,message:site.publicNote||''});
   }
   const rate=await auth.findOneAndUpdate({_id:'attempts:'+site._id+':'+Math.floor(Date.now()/60000)},{$inc:{count:1},$setOnInsert:{expires:new Date(Date.now()+120000)}},{upsert:true,returnDocument:'after'});
   if(rate.count>10)return fail(429,'Wait one minute.');
   if(!validPin||!timingSafeEqual(await derive(pin,site.salt,32),Buffer.from(site.hash,'hex')))return fail(403,'Incorrect PIN.');
   const ticket=rand();
   await auth.insertOne({_id:prefix+digest(ticket),expires:new Date(Date.now()+3600000)});
   return res.json({allow:true,ticket});
  }
  if(!await allowed(req,auth))return fail(401,'Unlock Studio again.');
  if(action==='notes'||action==='saveNotes'){
   if(typeof id!=='string')return fail(400,'Select a site.');
   const filter={_id:id,removed:{$ne:true}};
   if(action==='notes'){
    const row=await sites.findOne(filter);
    if(!row)return fail(404,'Website missing.');
    return res.json({url:row.url,privateNote:row.privateNote||'',publicNote:row.publicNote||'',revision:row.noteRev||''});
   }
   const {privateNote,publicNote,revision}=req.body;
   if(typeof revision!=='string'||typeof privateNote!=='string'||typeof publicNote!=='string'||privateNote.length>3000||publicNote.length>600)return fail(400,'Check note lengths.');
   const result=await sites.updateOne({...filter,noteRev:revision||{$exists:false}},{$set:{privateNote,publicNote:publicNote.trim(),noteRev:rand()}});
   if(!result.matchedCount)return fail(409,'Notes changed elsewhere. Copy your draft and reopen Notes.');
   return res.json({ok:true});
  }
  if(action==='list'){
   const rows=await Promise.all((await sites.find({removed:{$ne:true}}).sort({changed:-1}).toArray()).map(applyPayment));
   return res.json({sites:rows.map(s=>({id:s._id,url:s.url,hasNotes:!!(s.privateNote||s.publicNote),invoice:s.invoice,seen:s.seen,locked:locked(s),until:s.until>Date.now()?s.until:null}))});
  }
  if(action==='remove'&&typeof id==='string'){
   const result=await sites.updateOne({_id:id},{$set:{removed:true,locked:false,until:null,invoice:null,version:rand()},$unset:{privateNote:'',publicNote:'',noteRev:'',hash:'',salt:'',url:'',invoiceAt:'',seen:''}});
   return result.matchedCount?res.json({ok:true}):fail(404,'Website missing.');
  }
  if(!['add','set','rotate','pin'].includes(action))return fail(400,'Unknown action.');
  const data={changed:Date.now(),version:rand()};
  if(action!=='rotate'&&action!=='pin'){
   if(!['lock','open'].includes(mode)||!Number.isInteger(minutes)||minutes<0||minutes>525600)return fail(400,'Choose whole minutes up to 525600.');
   data.invoice=null;data.invoiceAt=null;
   if(req.body.invoice){
    if(mode!=='lock'||typeof req.body.invoice!=='string'||!Number.isSafeInteger(req.body.invoiceAt))return fail(400,'Choose a saved invoice and Lock.');
    data.invoice=req.body.invoice;data.invoiceAt=req.body.invoiceAt;
   }
   data.locked=mode==='lock';
   data.until=minutes?Date.now()+minutes*60000:null;
  }
  if(req.body.until){
   if(!Number.isSafeInteger(req.body.until)||req.body.until<=Date.now()||minutes||data.invoice||action==='rotate'||action==='pin')return fail(400,'Choose one future date or one other unlock option.');
   data.until=req.body.until;
  }
  if(data.invoice&&minutes)return fail(400,'Choose either a timer or an invoice.');
  if(action==='add'||action==='pin'||pin){
   if(!validPin||pin===process.env.DV_PIN)return fail(400,'Use 4–12 digits different from your Studio PIN.');
   data.salt=rand();
   data.hash=(await derive(pin,data.salt,32)).toString('hex');
  }
  const key=['rotate','add'].includes(action)?rand():undefined;
  if(key){data.key=digest(key);data.seen=null}
  if(action==='add'){
   let u;
   try{u=new URL(url)}catch{}
   if(!u||u.protocol!=='https:'||u.username||u.password||u.pathname!=='/'||u.search||u.hash||u.host===req.headers.host)return fail(400,'Use the HTTPS homepage of your client site.');
   await sites.updateOne({_id:digest(u.origin),removed:true},{$set:{...data,url:u.origin,removed:false}},{upsert:true});
  }else if(typeof id!=='string'||!(await sites.updateOne({_id:id},{$set:data})).matchedCount)return fail(404,'Site missing.');
  return res.json({key});
 }catch(e){return e.code===11000?fail(409,'Website already added.'):fail(503,'Website controls unavailable. Check MongoDB.')}
};
