const L=require('./_lib');
module.exports=L.api(async(req,send,me)=>{
 if(!me)return send(401,{error:'Please log in.'});
 if(me.r!=='a')return send(403,{error:'Only the administrator can manage staff.'});
 if(req.method==='GET'){
  const l=await L.store.staffList();
  return send(200,l.map(s=>({id:s.id,name:s.name,role:s.role})).sort((a,b)=>a.id<b.id?-1:1));
 }
 if(req.method!=='POST')return send(405,{error:'Method not allowed.'});
 const b=L.body(req),id=L.str(b.id,30).toLowerCase();
 if(b.action==='delete'){await L.store.delStaff(id);return send(200,{ok:true})}
 const pw=L.str(b.password,100),name=L.str(b.name,100);
 if(!/^[a-z0-9._-]{3,30}$/.test(id))return send(400,{error:'Username: 3 to 30 letters, numbers, dot, dash or underscore.'});
 if(pw.length<6||!name||!['principal','teacher'].includes(b.role))return send(400,{error:'Enter name, role and a password of 6 or more characters.'});
 await L.store.setStaff({id,name,role:b.role,hash:L.hash(pw)});
 send(201,{ok:true});
});
