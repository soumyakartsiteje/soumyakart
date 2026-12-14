const L=require('./_lib');
module.exports=L.api(async(req,send)=>{
 if(req.method!=='POST')return send(405,{error:'Use POST.'});
 if(L.limited('l'+L.ip(req),10,9e5))return send(429,{error:'Too many attempts. Try again in a few minutes.'});
 const b=L.body(req),id=L.str(b.id,60),pw=L.str(b.password,100),exp=Date.now()+864e5;
 if(b.role==='admin'&&id.toLowerCase()===L.ADMIN_USER.toLowerCase()&&L.same(L.sha(pw),L.sha(L.ADMIN_PASS)))return send(200,{token:L.sign({r:'a',exp}),name:'Administrator',id:'admin'});
 const s=b.role==='student'?await L.store.student(id.toUpperCase()):b.role==='staff'?await L.store.staff(id.toLowerCase()):null;
 if(s&&L.same(L.hash(pw,s.hash.split(':')[0]),s.hash)){
  if(b.role==='staff')return send(200,{token:L.sign({r:s.role[0],id:s.id,exp}),name:s.name,role:s.role,id:s.id});
  return send(200,{token:L.sign({r:'s',id:s.id,exp}),name:s.name,id:s.id});
 }
 send(401,{error:'Wrong ID or password.'});
});
