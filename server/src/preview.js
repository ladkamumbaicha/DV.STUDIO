export default async function preview(req,res,next){
 res.set('Cache-Control','private, no-store');
 const stop=code=>res.status(503).type('text').send('Private preview unavailable · '+code);
 try{
  const u=new URL(req.originalUrl,'https://'+req.headers.host);
  const key=process.env.DV_SITE_KEY?.trim();
  if(!process.env.DV_STUDIO_URL||!key)return stop('DV-01');
  const studio=new URL(process.env.DV_STUDIO_URL.trim());
  if(studio.protocol!=='https:'||studio.host===req.headers.host)return stop('DV-02');
  const session=req.headers.cookie?.match(/(?:^|;\s*)__Host-dvPreview=([\w-]{43})(?:;|$)/)?.[1];
  const r=await fetch(studio.origin+'/api/locks',{method:'POST',redirect:'error',signal:AbortSignal.timeout(9000),headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},body:JSON.stringify({action:'check',url:'https://'+req.headers.host,session})});
  if(!r.ok)return stop(r.status===403?'DV-03':'DV-04');
  const result=await r.json();
  if(result.allow===true)return next();
  if(result.allow!==false)return stop('DV-04');
  const message=String(result.message||'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
  return res.status(423).set('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'").send(`<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><title>Private preview</title>
  <style>*{box-sizing:border-box}body{background:radial-gradient(ellipse at top,#263121,#101110 60%);color:#fcfcf4;display:grid;place-items:center;margin:0;min-height:100svh;font:16px system-ui}form{width:min(92vw,390px);padding:32px;background:#ffffff08;border:1px solid #ffffff22;border-radius:28px}b{font:bold 36px system-ui;letter-spacing:-3px}i{color:#c3fa60}p{color:#c2c5ba}input,button{width:100%;font:inherit;border-radius:14px;padding:15px;border:1px solid #ffffff30;background:#101110;color:white;margin-top:12px}button{background:#cefa76;color:#131610;font-weight:700;cursor:pointer}</style>
  <form method="post" action="/api/dv-unlock"><b>dv<i>.</i></b><h1>Private preview</h1>${message?'<aside style="border-left:3px solid #cefa76;padding:12px 16px;background:#cefa7610;border-radius:8px"><strong style="color:#cefa76">Note from the studio</strong><div style="margin-top:7px;white-space:pre-wrap;overflow-wrap:anywhere">'+message+'</div></aside>':''}<p>${u.searchParams.has('denied')?'PIN rejected. Check it or wait a minute before retrying.':'Enter your website PIN for one hour of access on this device.'}</p>
  <label>Website PIN<input type="password" autocomplete="off" name="code" pattern="[0-9]{4,12}" inputmode="numeric" maxlength="12" required autofocus></label><button>Unlock preview →</button></form>`);
 }catch{return stop('DV-04')}
}
