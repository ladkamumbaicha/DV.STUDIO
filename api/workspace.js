const {MongoClient}=require('mongodb');
const {timingSafeEqual}=require('node:crypto');
let connection;
module.exports=async(req,res)=>{
 res.setHeader('Cache-Control','no-store');
 const pin=process.env.DV_PIN, uri=process.env.MONGODB_URI;
 if(!pin||!uri)return res.status(503).json({error:'Configure MONGODB_URI and DV_PIN in Vercel.'});
 const supplied=Buffer.from(String(req.headers.authorization||'')), expected=Buffer.from('Bearer '+pin);
 if(supplied.length!==expected.length||!timingSafeEqual(supplied,expected))return res.status(401).json({error:'Incorrect PIN'});
 try{
  if(!connection)connection=new MongoClient(uri,{serverSelectionTimeoutMS:8000}).connect().catch(e=>{connection=null;throw e});
  const col=(await connection).db(process.env.MONGODB_DB||'dv_studio').collection('workspaces');
  if(req.method==='GET'){const doc=await col.findOne({_id:'personal'});return res.json({data:doc?.data||null});}
  if(req.method!=='PUT'){res.setHeader('Allow','GET, PUT');return res.status(405).end();}
  const body=typeof req.body==='string'?JSON.parse(req.body):req.body;
  const {data,previous}=body||{};
  if(!data||data.version!==1||typeof data.revision!=='string'||!['bills','customers','running','sites','visits'].every(k=>Array.isArray(data[k]))||!data.profile||JSON.stringify(data).length>3500000)return res.status(400).json({error:'Invalid workspace or size limit exceeded'});
  if(previous===null){try{await col.insertOne({_id:'personal',data});}catch(e){if(e.code===11000)return res.status(409).json({error:'Workspace changed'});throw e;}}
  else {const result=await col.updateOne({_id:'personal','data.revision':previous},{$set:{data}});if(!result.matchedCount)return res.status(409).json({error:'Workspace changed'});}
  return res.json({ok:true});
 }catch(e){console.error('Workspace request failed',e.name);return res.status(503).json({error:'Database unavailable'});}
};
