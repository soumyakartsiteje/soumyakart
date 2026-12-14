'use strict';
// Runs the same api/ functions as Vercel, plus serves index.html. Use this on Render, Railway or your own server.
const http=require('http'),fs=require('fs'),path=require('path');
process.env.DATA_FILE=process.env.DATA_FILE||path.join(__dirname,'data.json');
const PORT=process.env.PORT||3000,ORIGIN=process.env.ALLOWED_ORIGIN||'';
for(const k of['ADMIN_USER','ADMIN_PASS','SECRET'])if(!(process.env[k]||'').trim()){console.error('Set '+k+' environment variable first.');process.exit(1)}
http.createServer((req,res)=>{
 const u=new URL(req.url,'http://x'),p=u.pathname;
 if(ORIGIN){res.setHeader('Access-Control-Allow-Origin',ORIGIN);res.setHeader('Access-Control-Allow-Headers','Content-Type,Authorization,X-Token');res.setHeader('Access-Control-Allow-Methods','GET,POST,OPTIONS')}
 if(req.method==='OPTIONS'){res.statusCode=204;return res.end()}
 if(p==='/'||p==='/index.html'){const f=path.join(__dirname,'index.html'),st=fs.statSync(f),et='"'+st.size+'-'+Math.floor(st.mtimeMs)+'"',hd={'Content-Type':'text/html; charset=utf-8','X-Content-Type-Options':'nosniff','Cache-Control':'no-cache','ETag':et,'Last-Modified':st.mtime.toUTCString()};if(req.headers['if-none-match']===et){res.writeHead(304,hd);return res.end()}res.writeHead(200,hd);return fs.createReadStream(f).pipe(res)}
 const m=p.match(/^\/api\/([a-z]+)$/);
 if(!m||!fs.existsSync(path.join(__dirname,'api',m[1]+'.js'))){res.writeHead(404,{'Content-Type':'application/json'});return res.end('{"error":"Not found."}')}
 let d='',big=false;
 req.on('data',c=>{d+=c;if(d.length>1.5e6){big=true;req.destroy()}});
 req.on('end',()=>{
  if(big)return;
  try{req.body=d?JSON.parse(d):{}}catch(e){req.body={}}
  req.query=Object.fromEntries(u.searchParams);
  require('./api/'+m[1]+'.js')(req,res);
 });
}).listen(PORT,()=>console.log('Running on port '+PORT+'. Admin username: '+process.env.ADMIN_USER.trim()));
