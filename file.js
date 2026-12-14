const L=require('./_lib');
module.exports=L.api(async(req,send,me)=>{
 if(!me)return send(401,{error:'Please log in.'});
 const q=req.query||{},staff='apt'.includes(me.r);
 if(!staff&&me.r!=='s')return send(403,{error:'Not allowed.'});
 const sid=me.r==='s'?me.id:L.str(q.sid,40).toUpperCase();
 const m=(await L.store.docs(sid)).find(x=>x.id===q.id);
 if(!m)return send(404,{error:'Document not found.'});
 send(200,{name:m.fn,mime:m.mime,data:await L.store.file(m.id)});
});
