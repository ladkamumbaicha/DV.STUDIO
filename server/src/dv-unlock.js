export default async function handler(req,res){
 res.setHeader('Cache-Control','private, no-store');
 const url='https://'+req.headers.host;
 if(req.method!=='POST'||req.headers.origin!==url||!req.headers['content-type']?.startsWith('application/x-www-form-urlencoded'))return res.status(403).end();
 try{
  const studio=new URL(process.env.DV_STUDIO_URL);
  if(studio.protocol!=='https:'||studio.origin===url)throw Error();
  const pin=typeof req.body==='string'?new URLSearchParams(req.body).get('code'):req.body?.code;
  const r=await fetch(studio.origin+'/api/locks',{method:'POST',redirect:'error',signal:AbortSignal.timeout(9000),headers:{Authorization:'Bearer '+process.env.DV_SITE_KEY.trim(),'Content-Type':'application/json'},body:JSON.stringify({action:'enter',url,pin})});
  const data=await r.json();
  if(r.ok&&data.allow===true){
   if(data.ticket)res.setHeader('Set-Cookie','__Host-dvPreview='+data.ticket+'; Max-Age=3600; Path=/; HttpOnly; Secure; SameSite=Lax');
   return res.redirect(303,'/');
  }
  return res.redirect(303,'/?denied=1');
 }catch{return res.status(503).end('Preview unavailable.')}
}
