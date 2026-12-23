const {randomBytes,createHash}=require('node:crypto');
const rand=()=>randomBytes(32).toString('base64url');
const digest=t=>createHash('sha256').update(t).digest('hex');
function sessionId(req){
 const token=/^Bearer ([\w-]{43})$/.exec(req.headers.authorization||'')?.[1];
 return token?'session:'+digest(token):null
}
async function allowed(req,auth){
 const id=sessionId(req);
 if(!id)return false;
 const row=await auth.findOne({_id:id,expires:{$gt:new Date()},last:{$gt:Date.now()-600000}});
 if(!row)return false;
 if(row.credential&&!await auth.findOne({_id:row.credential},{projection:{_id:1}}))return false;
 if(req.headers['x-dv-active']==='1')await auth.updateOne({_id:id},{$set:{last:Date.now()}});
 return true
}
module.exports={allowed,sessionId,rand,digest}
