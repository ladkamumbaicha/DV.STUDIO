const {MongoClient}=require('mongodb');
const {timingSafeEqual}=require('node:crypto');
const {allowed,sessionId,rand,digest}=require('../lib/session');
const {generateRegistrationOptions,verifyRegistrationResponse,generateAuthenticationOptions,verifyAuthenticationResponse}=require('@simplewebauthn/server');
let connection,ttl;
module.exports=async(req,res)=>{
 res.setHeader('Cache-Control','no-store');
 const fail=(message,status=400)=>res.status(status).json({error:message});
 if(req.method!=='POST'||!/^application\/json\b/i.test(req.headers['content-type']||''))return fail('Use JSON POST.',405);
 const env=process.env;
 if(!env.MONGODB_URI||!env.DV_PIN)return fail('Configure MONGODB_URI and DV_PIN.',503);
 try{
  const {action,pin,ticket,response}=req.body||{};
  const client=await(connection??=new MongoClient(env.MONGODB_URI,{serverSelectionTimeoutMS:6000}).connect().catch(e=>{connection=null;throw e}));
  const db=client.db(env.MONGODB_DB||'dv_studio'),auth=db.collection('dv_auth');
  if(!ttl)ttl=auth.createIndex({expires:1},{expireAfterSeconds:0}).catch(()=>{ttl=null});
  await ttl;
  const now=Date.now(),expires=new Date(now+120000);
  const session=async credential=>{
   const token=rand();
   await auth.insertOne({_id:'session:'+digest(token),credential,last:Date.now(),expires:new Date(Date.now()+43200000)});
   return res.json({token})
  };
  if(action==='keep')return await allowed(req,auth)?res.json({ok:true}):fail('Session expired.',401);
  if(action==='logout'){
   const id=sessionId(req);if(id)await auth.deleteOne({_id:id});
   return res.json({ok:true})
  }
  const manage=['list','register','enroll','disable'].includes(action);
  if(manage&&!await allowed(req,auth))return fail('Unlock the studio again.',401);
  if(['pin','register','disable'].includes(action)){
   const ip=req.headers['x-vercel-forwarded-for']||req.socket?.remoteAddress||'unknown';
   const _id='rate:'+digest(ip+':'+Math.floor(now/60000));
   const rate=await auth.findOneAndUpdate({_id},{$inc:{count:1},$setOnInsert:{expires}},{upsert:true,returnDocument:'after'});
   if(rate.count>10)return fail('Too many attempts. Try again in a minute.',429);
   const a=Buffer.from(typeof pin==='string'?pin:''),b=Buffer.from(env.DV_PIN);
   if(a.length!==b.length||!timingSafeEqual(a,b))return fail('Incorrect PIN.',401);
   if(action==='pin')return await session(null);
  }
  const origin=req.headers.origin;
  const site=String(env.DV_ORIGIN||env.VERCEL_PROJECT_PRODUCTION_URL||env.VERCEL_URL||'').trim();
  let url;
  try{
   if(!site||site.startsWith('/'))throw Error();
   url=new URL(site.includes('://')?site:'https://'+site);
   if(url.protocol!=='https:'||url.username||url.password||url.pathname!=='/'||url.search||url.hash)throw Error();
  }catch{return fail('Check DV_ORIGIN in Vercel. Use the HTTPS address shown below without a path, then redeploy.')}
  if(origin!==url.origin||req.headers.host!==url.host)return fail('Website address mismatch. Use the production domain or update DV_ORIGIN and redeploy.');
  const rpID=url.hostname;
  if(action==='disable'){
   await auth.deleteMany({rpID,kind:{$in:['key','register','login']}});
   await auth.deleteMany({credential:{$type:'string'}});
   return res.json({ok:true})
  }
  if(['list','register','login'].includes(action)){
   const keys=await auth.find({kind:'key',rpID},{projection:{id:1}}).limit(20).toArray();
   if(action==='login'&&!keys.length)return fail('Sign in with your PIN first, then open Settings → Face & fingerprint unlock → Add passkey.');
   if(action==='list')return res.json({count:keys.length});
   if(action==='register'&&keys.length>=20)return fail('Passkey limit reached.');
   const options=action==='register'?await generateRegistrationOptions({rpID,rpName:'DV Studio',userName:'Studio owner',userID:Buffer.from('dv-studio-owner'),attestationType:'none',excludeCredentials:keys.map(({id})=>({id})),authenticatorSelection:{residentKey:'required',userVerification:'required',authenticatorAttachment:'platform'}}):await generateAuthenticationOptions({rpID,userVerification:'required',allowCredentials:[]});
   const code=rand();
   await auth.insertOne({_id:'ticket:'+digest(code),kind:action,rpID,expires,challenge:options.challenge,owner:manage?sessionId(req):null});
   return res.json({ticket:code,options})
  }
  if(!['enroll','verify'].includes(action)||typeof ticket!=='string'||typeof response?.id!=='string')return fail('Invalid request.');
  const challenge=await auth.findOneAndDelete({_id:'ticket:'+digest(ticket),rpID,expires:{$gt:new Date()},kind:manage?'register':'login',owner:manage?sessionId(req):null});
  if(!challenge)return fail('Request expired. Please try again.');
  const check={response,expectedChallenge:challenge.challenge,expectedOrigin:origin,expectedRPID:rpID,requireUserVerification:true};
  const _id='key:'+digest(rpID+':'+response.id);
  if(manage){
   const v=await verifyRegistrationResponse(check);
   if(!v.verified||!v.registrationInfo)return fail('Registration failed.');
   const {id,publicKey,counter}=v.registrationInfo.credential;
   await auth.insertOne({_id,kind:'key',rpID,id,publicKey:Buffer.from(publicKey).toString('base64url'),counter});
   return res.json({ok:true})
  }
  const key=await auth.findOne({_id,rpID,kind:'key'});
  if(!key)return fail('Unknown passkey. Use your PIN.');
  const v=await verifyAuthenticationResponse({...check,credential:{id:key.id,counter:key.counter,publicKey:new Uint8Array(Buffer.from(key.publicKey,'base64url'))}});
  if(!v.verified)return fail('Verification failed.',401);
  const saved=await auth.updateOne({_id,counter:key.counter},{$set:{counter:v.authenticationInfo.newCounter}});
  if(!saved.matchedCount)return fail('Please try again.');
  return await session(_id)
 }catch(e){
  const stage=req.body?.action;
  if(e.code===11000&&stage==='enroll')return fail('Passkey already registered. Lock the studio and choose Unlock with passkey.');
  if(e.name?.startsWith('Mongo'))return fail('Database unavailable. Check MongoDB access to dv_auth.',503);
  return fail(({register:'Cannot prepare passkey setup. Check the server runtime and SimpleWebAuthn installation.',enroll:'Device registration could not be verified. Start again on the same domain.',verify:'Passkey verification failed. Try the studio PIN.',login:'Cannot prepare passkey sign-in. Use your studio PIN.'})[stage]||'Cannot complete sign-in. Check the deployment settings.')
 }
}
