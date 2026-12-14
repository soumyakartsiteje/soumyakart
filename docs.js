const L=require('./_lib'),crypto=require('crypto');
const TYPES=['Marksheet','Admit card','Report card','Fee receipt','Certificate','Other'],MIME=['application/pdf','image/jpeg','image/png'];
module.exports=L.api(async(req,send,me)=>{
 if(!me)return send(401,{error:'Please log in.'});
 const staff='apt'.includes(me.r);
 if(!staff&&me.r!=='s')return send(403,{error:'Not allowed.'});
 if(req.method==='GET'){
  const sid=me.r==='s'?me.id:L.str((req.query||{}).sid,40).toUpperCase();
  const list=await L.store.docs(sid);
  return send(200,list.sort((a,b)=>a.at<b.at?1:-1));
 }
 if(req.method!=='POST')return send(405,{error:'Method not allowed.'});
 if(!staff)return send(403,{error:'Not allowed.'});
 const b=L.body(req),sid=L.str(b.sid,40).toUpperCase();
 if(b.action==='delete'){
  const m=(await L.store.docs(sid)).find(x=>x.id===b.id);
  if(!m)return send(404,{error:'Document not found.'});
  if(me.r==='t'&&m.by!==me.id)return send(403,{error:'Teachers can delete only their own uploads.'});
  await L.store.delDoc(sid,m.id);return send(200,{ok:true});
 }
 if(!await L.store.student(sid))return send(400,{error:'Choose a valid student.'});
 const title=L.str(b.title,100),data=typeof b.data==='string'?b.data:'';
 if(!title||!MIME.includes(b.mime)||!data||data.length>700000||!/^[A-Za-z0-9+\/=]+$/.test(data))return send(400,{error:'Add a title and a PDF, JPG or PNG file under 500 KB.'});
 const who=me.r==='a'?{id:'admin',name:'Administrator'}:await L.store.staff(me.id);
 const m={id:crypto.randomBytes(8).toString('hex'),sid,type:TYPES.includes(b.type)?b.type:'Other',title,fn:L.str(b.name,80).replace(/[^\w.\- ]/g,'_')||'file',mime:b.mime,at:new Date().toISOString(),by:who.id,byName:who.name};
 await L.store.addDoc(m,data);
 send(201,{ok:true});
});
