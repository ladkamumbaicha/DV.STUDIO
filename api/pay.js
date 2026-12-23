'use strict';
const {MongoClient}=require('mongodb');
let connection;
const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function screen(contents){
 return `<!doctype html><html lang="en"><meta name="viewport" content="width=device-width,initial-scale=1"><meta charset="utf-8"><title>DV Studio · Invoice payment</title>
 <style>*{box-sizing:border-box}body{margin:0;min-height:100svh;display:grid;place-items:center;background:radial-gradient(ellipse at top,#2a3321,#10110f 65%);color:#f2f2e9;font:16px/1.5 system-ui,sans-serif}main{width:min(92%,410px);background:#1e211df5;border:1px solid #ffffff22;border-radius:26px;padding:28px;box-shadow:0 24px 60px #0004;overflow-wrap:anywhere}header{display:flex;justify-content:space-between;align-items:center;margin-bottom:25px}strong{font:bold 38px Arial;letter-spacing:-4px}span,button{color:#d5fa62}small{color:#bec5b7}h1{font-size:36px;margin:3px 0 20px;letter-spacing:-1px}p{color:#c4c9bf}a,button{display:block;width:100%;border-radius:28px;text-align:center;font:600 16px system-ui;padding:14px;cursor:pointer}a{background:#d5fa62;color:#15170f;text-decoration:none;margin:24px 0 10px}button{background:none;border:1px solid #ffffff32;margin-bottom:16px}#id{user-select:all;display:block}</style>
 <main><header><strong>dv<span>.</span></strong><small>INVOICE PAYMENT</small></header>${contents}</main></html>`
}
module.exports=async(req,res)=>{
 res.setHeader('Cache-Control','private, no-store');
 res.setHeader('Content-Type','text/html; charset=utf-8');
 res.setHeader('Referrer-Policy','no-referrer');
 res.setHeader('X-Robots-Tag','noindex, nofollow');
 res.setHeader('Content-Security-Policy',"default-src 'none'; style-src 'unsafe-inline'; script-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'");
 const reply=(code,html)=>res.status(code).end(screen(html));
 const stale=()=>reply(410,'<h2>Request the latest invoice</h2><p>This payment link is unavailable or the balance has changed. Check with the studio before paying.</p>');
 const key=req.query?.k;
 if(req.method!=='GET'||typeof key!=='string'||!/^([a-f0-9]{32})\.[a-z0-9]{1,100}$/i.test(key))return stale();
 const [token,ref]=key.split('.');
 try{
  if(!process.env.MONGODB_URI)throw Error();
  if(!connection)connection=new MongoClient(process.env.MONGODB_URI,{serverSelectionTimeoutMS:6500}).connect().catch(e=>{connection=null;throw e});
  const col=(await connection).db(process.env.MONGODB_DB||'dv_studio').collection('workspaces');
  const doc=await col.findOne({_id:'personal','data.bills.payToken':token},{projection:{'data.bills.$':1,'data.profile.upi':1}});
  const b=doc?.data?.bills?.[0];
  if(!b||b.payToken!==token||b.voidAt)return stale();
  const sum=b.base+b.extras.reduce((n,v)=>n+v.cost,0)-b.discount-(b.used||0)*200;
  const amount=sum-b.payments.reduce((n,p)=>n+(p.voidAt?0:p.amount),0);
  if(!Number.isSafeInteger(amount))return stale();
  if(amount<=0)return reply(200,'<h2>Paid in full</h2><p>No payment is needed.</p>');
  const id=String(b.seller.upi||'').trim()||String(doc.data.profile?.upi||'').trim();
  if(!validUPI(id)||requestReference(b,amount)!==ref)return stale();
  const intent=upiRequest(b,id,amount,ref);
  const price=(amount/100).toLocaleString('en-IN',{minimumFractionDigits:2,maximumFractionDigits:2});
  return reply(200,`<small>${escape(b.id)} · Balance due</small><h1>₹${price}</h1><b>${escape(b.seller.name)}</b><span id="id">${escape(id)}</span>
  <a href="${escape(intent)}">Open UPI app ↗</a><button id="copy">Copy UPI ID</button><small>Check the recipient and amount before paying. If the app doesn’t open, use your phone’s browser or scan the QR in the latest PDF.</small><script src="/copy-upi.js"></script>`)
 }catch{return reply(503,'<h2>Unable to check balance</h2><p>Try again later or contact the studio.</p>')}
};

const validUPI=v=>typeof v==='string'&&v.length<=100&&/^[a-z0-9][a-z0-9._-]{1,88}@[a-z0-9][a-z0-9.-]{1,48}$/i.test(v);
function requestReference(b,amount){
 const seed=b.qrKey||Number(b.created||b.at).toString(36);
 return b.id.replace(/[^a-z0-9]/gi,'')+seed+amount.toString(36)+'P'+b.payments.length
}
function upiRequest(b,id,amount,reference){
 const values={pa:id,pn:b.seller.name||'DV Studio',tr:reference,tn:'Invoice '+b.id,am:(amount/100).toFixed(2),cu:'INR'};
 return 'upi://pay?'+Object.entries(values).map(([k,v])=>k+'='+encodeURIComponent(v)).join('&')
}
