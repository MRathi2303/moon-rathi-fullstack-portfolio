import './config.js';
import { createHash, randomBytes, scryptSync, timingSafeEqual, randomUUID } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join, normalize, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  getSite, saveContent, resetContent, saveContactMessage, findAdmin, createAdmin, createSession, findSession, deleteSession, purgeSessions,
  listProjects, createProject, updateProject, deleteProject, listCertificates, createCertificate, updateCertificate, deleteCertificate, attachCertificateFile,
  setResume, listMessages, updateMessageStatus, listAudit, closePool, storeMediaFile, getMediaFileByStorageKey, deleteMediaFileByStorageKey
} from './store.js';

const port = Number(process.env.PORT || 4173);
const root = join(fileURLToPath(new URL('.', import.meta.url)), '..');
const publicDir = join(root, 'public');
const sessionTtlMs = Number(process.env.SESSION_TTL_HOURS || 12) * 3600_000;
const maxBodyBytes = Number(process.env.MAX_BODY_MB || 12) * 1024 * 1024;
const adminUsername = process.env.ADMIN_USERNAME || 'moon';
const adminPassword = process.env.ADMIN_PASSWORD || '';
const production = process.env.NODE_ENV === 'production';

const mimeTypes = { '.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'application/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.pdf':'application/pdf','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.ico':'image/x-icon' };
const rate = new Map();

function hashToken(token){ return createHash('sha256').update(token).digest('hex'); }
function passwordHash(password){ const salt=randomBytes(16).toString('hex'); const derived=scryptSync(password,salt,64); return `scrypt$${salt}$${derived.toString('hex')}`; }
function verifyPassword(password, encoded){ try { const [,salt,hex]=encoded.split('$'); const a=Buffer.from(hex,'hex'); const b=scryptSync(password,salt,64); return a.length===b.length && timingSafeEqual(a,b); } catch { return false; } }
function cookie(name,value,maxAge){ return `${name}=${encodeURIComponent(value)}; HttpOnly; SameSite=Lax; Path=/; ${production?'Secure; ':''}Max-Age=${maxAge}`; }
function ipOf(req){ return (req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').toString().split(',')[0].trim().replace(/^::ffff:/,'') || null; }
function json(res,status,body,headers={}){ res.writeHead(status, {'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff',...headers}); res.end(JSON.stringify(body)); }
function rateLimit(req,key,limit=10,windowMs=60000){ const now=Date.now(); const k=`${key}:${ipOf(req)}`; const x=rate.get(k); if(!x||now-x.start>windowMs){rate.set(k,{start:now,count:1});return true;} x.count++; return x.count<=limit; }
async function readBody(req,limit=maxBodyBytes){ let total=0; const chunks=[]; for await(const chunk of req){ total+=chunk.length; if(total>limit) throw Object.assign(new Error('Payload too large'),{statusCode:413}); chunks.push(chunk);} return Buffer.concat(chunks); }
async function readJson(req){ const raw=await readBody(req); try{return raw.length?JSON.parse(raw.toString('utf8')):{};}catch{throw Object.assign(new Error('Invalid JSON'),{statusCode:400});} }
function validateText(v,name,max=5000,required=true){ if(required && (!v || typeof v!=='string')) throw Object.assign(new Error(`${name} is required`),{statusCode:400}); if(v!=null && typeof v!=='string') throw Object.assign(new Error(`${name} must be text`),{statusCode:400}); if(v && v.length>max) throw Object.assign(new Error(`${name} is too long`),{statusCode:400}); return v?.trim()||''; }
function routeId(path,prefix){ const m=path.match(new RegExp(`^${prefix.replaceAll('/','\\/')}\\/(\\d+)$`)); return m?Number(m[1]):null; }

async function auth(req){ const raw=(req.headers.cookie||'').match(/(?:^|;\s*)portfolio_session=([^;]+)/)?.[1]; if(!raw)return null; return findSession(hashToken(decodeURIComponent(raw))); }
function requireAuth(session){ if(!session) throw Object.assign(new Error('Login required'),{statusCode:401}); return session; }

async function handleUpload(req, type, id, session, ip){
  const contentType=(req.headers['content-type']||'').split(';')[0].toLowerCase();
  const allowed=type==='resume'?['application/pdf']:['application/pdf','image/png','image/jpeg','image/webp'];
  if(!allowed.includes(contentType)) throw Object.assign(new Error(`Unsupported file type. Allowed: ${allowed.join(', ')}`),{statusCode:415});
  const size=Number(req.headers['content-length']||0); if(size<=0 || size>maxBodyBytes) throw Object.assign(new Error('Invalid file size'),{statusCode:413});
  const raw=await readBody(req,maxBodyBytes);
  const original=basename(decodeURIComponent((req.headers['x-file-name']||'upload.bin').toString())).replace(/[^a-zA-Z0-9._ -]/g,'_').slice(0,160) || 'upload.bin';
  const ext=extname(original).toLowerCase() || (contentType==='application/pdf'?'.pdf':'.bin');
  const storageKey=`${randomUUID()}${ext}`;
  const file={
    url:`/uploads/${storageKey}`,
    filename:original,
    size:raw.length
  };
  try {
    await storeMediaFile({
      originalName: original,
      storageKey,
      mimeType: contentType,
      sizeBytes: raw.length,
      sha256: createHash('sha256').update(raw).digest('hex'),
      data: raw
    });
    if(type==='resume') await setResume(file,session.admin_id,ip);
    else {
      const updated=await attachCertificateFile(id,file,session.admin_id,ip);
      if(!updated) throw Object.assign(new Error('Certificate not found'),{statusCode:404});
    }
  } catch (err) {
    await deleteMediaFileByStorageKey(storageKey).catch(() => {});
    throw err;
  }
  return file;
}

async function api(req,res,url){
  const path=url.pathname; const session=await auth(req); const ip=ipOf(req);
  if(req.method==='GET'&&path==='/api/health') return json(res,200,{ok:true,service:'portfolio-api'});
  if(req.method==='GET'&&path==='/api/site') return json(res,200,await getSite());
  if(req.method==='GET'&&path==='/api/auth/me') return json(res,200,{authenticated:!!session,username:session?.username||null});
  if(req.method==='POST'&&path==='/api/auth/login'){
    if(!rateLimit(req,'login',8,60000)) return json(res,429,{error:'Too many login attempts. Try again shortly.'},{'retry-after':'60'});
    const body=await readJson(req); const password=typeof body.password==='string'?body.password:''; const admin=await findAdmin(adminUsername);
    if(!admin || !verifyPassword(password,admin.password_hash)) return json(res,401,{error:'Invalid credentials'});
    await purgeSessions(); const token=randomBytes(32).toString('base64url'); await createSession(admin.id,hashToken(token),new Date(Date.now()+sessionTtlMs));
    return json(res,200,{ok:true,username:admin.username},{'set-cookie':cookie('portfolio_session',token,Math.floor(sessionTtlMs/1000))});
  }
  if(req.method==='POST'&&path==='/api/auth/logout'){ if(session) await deleteSession(hashToken(decodeURIComponent((req.headers.cookie||'').match(/(?:^|;\s*)portfolio_session=([^;]+)/)?.[1]||''))); return json(res,200,{ok:true},{'set-cookie':cookie('portfolio_session','',0)}); }
  if(req.method==='PUT'&&path==='/api/content'){ requireAuth(session); const body=await readJson(req); await saveContent(body.content||{},session.admin_id,ip); return json(res,200,{ok:true}); }
  if(req.method==='DELETE'&&path==='/api/content'){ requireAuth(session); await resetContent(session.admin_id,ip); return json(res,200,{ok:true}); }
  if(req.method==='POST'&&path==='/api/contact'){
    if(!rateLimit(req,'contact',8,60000)) return json(res,429,{error:'Too many messages. Please try again later.'});
    const body=await readJson(req); const message=validateText(body.message,'Message',5000); const name=validateText(body.name,'Name',120,false); const email=validateText(body.email,'Email',320,false); if(email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json(res,400,{error:'Invalid email'}); const result=await saveContactMessage({name:name||null,email:email||null,message}); return json(res,201,{ok:true,id:result.id});
  }
  if(path.startsWith('/api/admin/')) requireAuth(session);
  if(req.method==='GET'&&path==='/api/admin/projects') return json(res,200,{projects:await listProjects(true)});
  if(req.method==='POST'&&path==='/api/admin/projects'){ const b=await readJson(req); const data={name:validateText(b.name,'Name',180),description:validateText(b.description,'Description',5000),url:validateText(b.url||'#','URL',1000,false)||'#',live_url:validateText(b.live_url,'Live URL',1000,false)||null,technologies:Array.isArray(b.technologies)?b.technologies.map(String).slice(0,30):[],featured:!!b.featured,sort_order:Number(b.sort_order||0),is_active:b.is_active!==false}; return json(res,201,await createProject(data,session.admin_id,ip)); }
  const projectId=routeId(path,'/api/admin/projects');
  if(projectId && req.method==='PUT'){ const b=await readJson(req); const data={name:validateText(b.name,'Name',180),description:validateText(b.description,'Description',5000),url:validateText(b.url||'#','URL',1000,false)||'#',live_url:validateText(b.live_url,'Live URL',1000,false)||null,technologies:Array.isArray(b.technologies)?b.technologies.map(String).slice(0,30):[],featured:!!b.featured,sort_order:Number(b.sort_order||0),is_active:b.is_active!==false}; const r=await updateProject(projectId,data,session.admin_id,ip); return r?json(res,200,r):json(res,404,{error:'Project not found'}); }
  if(projectId && req.method==='DELETE') return json(res,200,{ok:await deleteProject(projectId,session.admin_id,ip)});
  if(req.method==='GET'&&path==='/api/admin/certificates') return json(res,200,{certificates:await listCertificates(true)});
  if(req.method==='POST'&&path==='/api/admin/certificates'){ const b=await readJson(req); const data={name:validateText(b.name,'Name',180),issuer:validateText(b.issuer,'Issuer',180),issued_on:b.issued_on||null,credential_id:validateText(b.credential_id,'Credential ID',180,false)||null,credential_url:validateText(b.credential_url,'Credential URL',1000,false)||null,icon:validateText(b.icon,'Icon',16,false)||'📜',sort_order:Number(b.sort_order||0),is_active:b.is_active!==false}; return json(res,201,await createCertificate(data,session.admin_id,ip)); }
  const certFileMatch=path.match(/^\/api\/admin\/certificates\/(\d+)\/file$/);
  if(certFileMatch && req.method==='PUT'){ const f=await handleUpload(req,'certificate',Number(certFileMatch[1]),session,ip); return json(res,200,{ok:true,file:f}); }
  const certId=routeId(path,'/api/admin/certificates');
  if(certId && req.method==='PUT'){ const b=await readJson(req); const data={name:validateText(b.name,'Name',180),issuer:validateText(b.issuer,'Issuer',180),issued_on:b.issued_on||null,credential_id:validateText(b.credential_id,'Credential ID',180,false)||null,credential_url:validateText(b.credential_url,'Credential URL',1000,false)||null,icon:validateText(b.icon,'Icon',16,false)||'📜',sort_order:Number(b.sort_order||0),is_active:b.is_active!==false}; const r=await updateCertificate(certId,data,session.admin_id,ip); return r?json(res,200,r):json(res,404,{error:'Certificate not found'}); }
  if(certId && req.method==='DELETE') return json(res,200,{ok:await deleteCertificate(certId,session.admin_id,ip)});
  if(req.method==='PUT'&&path==='/api/admin/resume'){ const f=await handleUpload(req,'resume',null,session,ip); return json(res,200,{ok:true,file:f}); }
  if(req.method==='GET'&&path==='/api/admin/messages') return json(res,200,{messages:await listMessages()});
  const msgId=routeId(path,'/api/admin/messages');
  if(msgId&&req.method==='PATCH'){ const b=await readJson(req); if(!['new','read','archived'].includes(b.status)) return json(res,400,{error:'Invalid status'}); const r=await updateMessageStatus(msgId,b.status,session.admin_id,ip); return r?json(res,200,r):json(res,404,{error:'Message not found'}); }
  if(req.method==='GET'&&path==='/api/admin/audit') return json(res,200,{logs:await listAudit(url.searchParams.get('limit')||100)});
  return json(res,404,{error:'Not found'});
}

async function staticFile(req,res,url){
  let pathname=url.pathname;
  if(pathname==='/') pathname='/index.html';
  if(pathname.startsWith('/uploads/')){
    const storageKey=decodeURIComponent(pathname.replace(/^\/uploads\//,''));
    const media=await getMediaFileByStorageKey(storageKey);
    if(!media){ res.writeHead(404,{'x-content-type-options':'nosniff'}); return res.end('Not found'); }
    res.writeHead(200,{
      'content-type': media.mime_type || 'application/octet-stream',
      'content-length': String(media.size_bytes || 0),
      'cache-control': 'public, max-age=31536000, immutable',
      'x-content-type-options':'nosniff'
    });
    return res.end(Buffer.isBuffer(media.data) ? media.data : Buffer.from(media.data || []));
  }
  const target=normalize(join(publicDir,pathname));
  if(!target.startsWith(publicDir)) { res.writeHead(403,{'x-content-type-options':'nosniff'}); return res.end('Forbidden'); }
  try { const info=await stat(target); if(!info.isFile()) throw new Error('not file'); res.writeHead(200,{'content-type':mimeTypes[extname(target)]||'application/octet-stream','x-content-type-options':'nosniff','cache-control':pathname.startsWith('/uploads/')?'public, max-age=31536000, immutable':'no-cache'}); createReadStream(target).pipe(res); }
  catch { if(pathname.startsWith('/uploads/')){res.writeHead(404);return res.end('Not found');} const fallback=await readFile(join(publicDir,'index.html')); res.writeHead(200,{'content-type':mimeTypes['.html'],'x-content-type-options':'nosniff'}); res.end(fallback); }
}

if(!adminPassword && production) throw new Error('ADMIN_PASSWORD must be set in production.');
if(!adminPassword) console.warn('WARNING: ADMIN_PASSWORD is not set. Set it before using the admin login.');
const existing=await findAdmin(adminUsername); if(!existing && adminPassword){ await createAdmin(adminUsername,passwordHash(adminPassword)); console.log(`Created admin user: ${adminUsername}`); }

const server=createServer(async(req,res)=>{ try { res.setHeader('x-frame-options','SAMEORIGIN'); res.setHeader('referrer-policy','strict-origin-when-cross-origin'); if(req.method!=='GET'&&req.method!=='HEAD') res.setHeader('cache-control','no-store'); const url=new URL(req.url,`http://${req.headers.host||'localhost'}`); if(url.pathname.startsWith('/api/')) return await api(req,res,url); return await staticFile(req,res,url); } catch(e){ console.error(e); return json(res,e.statusCode||500,{error:e.statusCode?e.message:'Server error'}); }});

const shutdown=async()=>{ server.close(); await closePool(); process.exit(0); }; process.on('SIGINT',shutdown); process.on('SIGTERM',shutdown);
server.listen(port,()=>console.log(`portfolio running at http://localhost:${port}`));
