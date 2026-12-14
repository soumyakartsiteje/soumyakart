'use strict';
const crypto=require('crypto');
const ADMIN_USER=(process.env.ADMIN_USER||'').trim(),ADMIN_PASS=(process.env.ADMIN_PASS||'').trim(),SECRET=(process.env.SECRET||'').trim();
const sha=s=>crypto.createHash('sha256').update(s).digest('hex');
const same=(a,b)=>{a=Buffer.from(String(a));b=Buffer.from(String(b));return a.length===b.length&&crypto.timingSafeEqual(a,b)};
const hash=(p,salt)=>{salt=salt||crypto.randomBytes(16).toString('hex');return salt+':'+crypto.scryptSync(p,salt,32).toString('hex')};
const mac=b=>crypto.createHmac('sha256',SECRET).update(b).digest('base64url');
const sign=o=>{const b=Buffer.from(JSON.stringify(o)).toString('base64url');return b+'.'+mac(b)};
function verify(t){try{const[b,s]=t.split('.');if(!same(s,mac(b)))return null;const o=JSON.parse(Buffer.from(b,'base64url'));return o.exp>Date.now()?o:null}catch(e){return null}}
const str=(v,n)=>typeof v==='string'?v.trim().slice(0,n||200):'';
const hits={};
function limited(key,max,win){const n=Date.now(),a=(hits[key]||[]).filter(t=>n-t<win);a.push(n);hits[key]=a;return a.length>max}
const ip=req=>req.headers['x-real-ip']||(req.headers['x-forwarded-for']||'').split(',')[0].trim()||(req.socket&&req.socket.remoteAddress)||'x';
const body=req=>{try{return typeof req.body==='string'?JSON.parse(req.body||'{}'):(req.body||{})}catch(e){return {}}};
const appNo=(a,n)=>'SPS'+String(a.at).slice(0,4)+String(n).padStart(4,'0');
// Storage: Upstash Redis (Vercel Storage) if configured; else a JSON file if DATA_FILE is set; else temporary memory.
const RU=process.env.UPSTASH_REDIS_REST_URL||process.env.KV_REST_API_URL,RT=process.env.UPSTASH_REDIS_REST_TOKEN||process.env.KV_REST_API_TOKEN;
async function rd(cmd){const r=await fetch(RU,{method:'POST',headers:{Authorization:'Bearer '+RT},body:JSON.stringify(cmd)});const d=await r.json();if(d.error)throw new Error(d.error);return d.result}
const mem={};let loaded=false;
function load(){if(loaded)return;loaded=true;if(process.env.DATA_FILE)try{Object.assign(mem,JSON.parse(require('fs').readFileSync(process.env.DATA_FILE,'utf8')))}catch(e){}}
function persist(){const f=process.env.DATA_FILE;if(f){const fs=require('fs');fs.writeFileSync(f+'.tmp',JSON.stringify(mem));fs.renameSync(f+'.tmp',f)}}
const kv=RU?{
 hset:(k,f,v)=>rd(['HSET',k,f,v]),hget:(k,f)=>rd(['HGET',k,f]),hdel:(k,f)=>rd(['HDEL',k,f]),
 async hall(k){const a=await rd(['HGETALL',k]);if(!Array.isArray(a))return a||{};const o={};for(let i=0;i<a.length;i+=2)o[a[i]]=a[i+1];return o},
 rpush:(k,v)=>rd(['RPUSH',k,v]),lrange:k=>rd(['LRANGE',k,0,-1]),set:(k,v)=>rd(['SET',k,v]),get:k=>rd(['GET',k]),del:k=>rd(['DEL',k])
}:{
 async hset(k,f,v){load();(mem[k]=mem[k]||{})[f]=v;persist()},
 async hget(k,f){load();return(mem[k]||{})[f]||null},
 async hdel(k,f){load();if(mem[k])delete mem[k][f];persist()},
 async hall(k){load();return Object.assign({},mem[k]||{})},
 async rpush(k,v){load();(mem[k]=mem[k]||[]).push(v);persist();return mem[k].length},
 async lrange(k){load();return(mem[k]||[]).slice()},
 async set(k,v){load();mem[k]=v;persist()},async get(k){load();return mem[k]===undefined?null:mem[k]},async del(k){load();delete mem[k];persist()}
};
const J=v=>v?JSON.parse(v):null;
const store={
 addApp:a=>kv.rpush('sps:apps',JSON.stringify(a)),
 async apps(){return(await kv.lrange('sps:apps')).map(JSON.parse)},
 setStudent:s=>kv.hset('sps:students',s.id,JSON.stringify(s)),
 async student(id){return J(await kv.hget('sps:students',id))},
 async students(){return Object.values(await kv.hall('sps:students')).map(JSON.parse)},
 setStaff:s=>kv.hset('sps:staff',s.id,JSON.stringify(s)),
 async staff(id){return J(await kv.hget('sps:staff',id))},
 async staffList(){return Object.values(await kv.hall('sps:staff')).map(JSON.parse)},
 delStaff:id=>kv.hdel('sps:staff',id),
 async addDoc(m,data){await kv.set('sps:file:'+m.id,data);await kv.hset('sps:docs:'+m.sid,m.id,JSON.stringify(m))},
 async docs(sid){return Object.values(await kv.hall('sps:docs:'+sid)).map(JSON.parse)},
 file:id=>kv.get('sps:file:'+id),
 async delDoc(sid,id){await kv.hdel('sps:docs:'+sid,id);await kv.del('sps:file:'+id)}
};
function api(h){return async(req,res)=>{
 const send=(c,o)=>{res.statusCode=c;res.setHeader('Content-Type','application/json');res.setHeader('X-Content-Type-Options','nosniff');res.end(JSON.stringify(o))};
 try{
  if(!ADMIN_USER||!ADMIN_PASS||!SECRET)return send(500,{error:'Server is not set up. Add ADMIN_USER, ADMIN_PASS and SECRET in the host environment variables, then redeploy.'});
  let me=verify((req.headers.authorization||'').replace('Bearer ','')||req.headers['x-token']||'');
  if(me&&(me.r==='p'||me.r==='t')&&!(await store.staff(me.id)))me=null;
  await h(req,send,me);
 }catch(e){send(500,{error:'Server error. Please try again.'})}
}}
module.exports={ADMIN_USER,ADMIN_PASS,sha,same,hash,sign,str,limited,ip,body,appNo,store,api};
