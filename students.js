const L=require('./_lib');
module.exports=L.api(async(req,send,me)=>{
 if(!me)return send(401,{error:'Please log in.'});
 if(req.method==='GET'){
  if(!'apt'.includes(me.r))return send(403,{error:'Not allowed.'});
  const l=await L.store.students();
  return send(200,l.map(s=>({id:s.id,name:s.name,cls:s.cls})).sort((a,b)=>a.id<b.id?-1:1));
 }
 if(req.method!=='POST')return send(405,{error:'Method not allowed.'});
 if(me.r!=='a'&&me.r!=='p')return send(403,{error:'Not allowed.'});
 const b=L.body(req),id=L.str(b.id,40).toUpperCase(),pw=L.str(b.password,100),name=L.str(b.name,100);
 if(!id||pw.length<6||!name)return send(400,{error:'Enter admission number, name and a password of 6 or more characters.'});
 await L.store.setStudent({id,name,cls:L.str(b.cls,40),hash:L.hash(pw)});
 send(201,{ok:true});
});
