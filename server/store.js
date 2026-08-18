import './config.js';
import pg from 'pg';
import { randomUUID } from 'node:crypto';

const { Pool } = pg;
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: Number(process.env.DB_POOL_MAX || 10),
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
  ssl: process.env.DATABASE_SSL === 'true' ? { rejectUnauthorized: process.env.DATABASE_SSL_REJECT_UNAUTHORIZED !== 'false' } : undefined
});

export const query = (sql, params = []) => pool.query(sql, params);

export async function getSite() {
  const [content, profile, projects, certificates] = await Promise.all([
    query('select id, html from site_content order by id'),
    query('select resume_url, resume_filename from profile where id = 1'),
    query(`select id, name, description, url, live_url, technologies, featured, sort_order from projects where is_active = true order by sort_order, id`),
    query(`select id, name, issuer, issued_on, credential_id, credential_url, icon, file_url, file_filename, sort_order from certificates where is_active = true order by sort_order, id`)
  ]);
  return {
    content: Object.fromEntries(content.rows.map(r => [r.id, r.html])),
    profile: profile.rows[0] || { resume_url: '#', resume_filename: 'Moon_Rathi_Resume.pdf' },
    projects: projects.rows,
    certificates: certificates.rows
  };
}

export async function saveContent(items, adminId, ip) {
  const client = await pool.connect();
  try {
    await client.query('begin');
    for (const [id, html] of Object.entries(items)) {
      if (!/^edit-[a-z0-9-]+$/.test(id) || typeof html !== 'string' || html.length > 20000) continue;
      await client.query(`insert into site_content(id,html,updated_at) values($1,$2,now()) on conflict(id) do update set html=excluded.html,updated_at=now()`, [id, html]);
    }
    await client.query(`insert into audit_logs(admin_id,action,entity_type,metadata,ip_address) values($1,'content.update','site', $2, $3)`, [adminId, JSON.stringify({ keys: Object.keys(items).length }), ip || null]);
    await client.query('commit');
  } catch (e) { await client.query('rollback'); throw e; } finally { client.release(); }
}

export async function resetContent(adminId, ip) {
  await query('delete from site_content where id like $1', ['edit-%']);
  await audit(adminId, 'content.reset', 'site', {}, ip);
}

export async function listProjects(includeInactive = false) {
  const where = includeInactive ? '' : 'where is_active = true';
  return (await query(`select * from projects ${where} order by sort_order,id`)).rows;
}
export async function createProject(data, adminId, ip) {
  const r = await query(`insert into projects(name,description,url,live_url,technologies,featured,sort_order,is_active) values($1,$2,$3,$4,$5,$6,$7,$8) returning *`, [data.name, data.description, data.url || '#', data.live_url || null, data.technologies || [], !!data.featured, Number(data.sort_order || 0), data.is_active !== false]);
  await audit(adminId,'project.create','project',{id:r.rows[0].id},ip); return r.rows[0];
}
export async function updateProject(id, data, adminId, ip) {
  const r = await query(`update projects set name=$1,description=$2,url=$3,live_url=$4,technologies=$5,featured=$6,sort_order=$7,is_active=$8,updated_at=now() where id=$9 returning *`, [data.name,data.description,data.url||'#',data.live_url||null,data.technologies||[],!!data.featured,Number(data.sort_order||0),data.is_active !== false,id]);
  if (!r.rowCount) return null; await audit(adminId,'project.update','project',{id},ip); return r.rows[0];
}
export async function deleteProject(id, adminId, ip) { const r=await query('update projects set is_active=false,updated_at=now() where id=$1 returning id',[id]); if(r.rowCount) await audit(adminId,'project.delete','project',{id},ip); return !!r.rowCount; }

export async function listCertificates(includeInactive = false) {
  const where = includeInactive ? '' : 'where is_active = true';
  return (await query(`select * from certificates ${where} order by sort_order,id`)).rows;
}
export async function createCertificate(data, adminId, ip) {
  const r = await query(`insert into certificates(name,issuer,issued_on,credential_id,credential_url,icon,file_url,file_filename,sort_order,is_active) values($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) returning *`, [data.name,data.issuer,data.issued_on||null,data.credential_id||null,data.credential_url||null,data.icon||'📜',data.file_url||null,data.file_filename||null,Number(data.sort_order||0),data.is_active !== false]);
  await audit(adminId,'certificate.create','certificate',{id:r.rows[0].id},ip); return r.rows[0];
}
export async function updateCertificate(id, data, adminId, ip) {
  const r = await query(`update certificates set name=$1,issuer=$2,issued_on=$3,credential_id=$4,credential_url=$5,icon=$6,sort_order=$7,is_active=$8,updated_at=now() where id=$9 returning *`, [data.name,data.issuer,data.issued_on||null,data.credential_id||null,data.credential_url||null,data.icon||'📜',Number(data.sort_order||0),data.is_active !== false,id]);
  if(!r.rowCount) return null; await audit(adminId,'certificate.update','certificate',{id},ip); return r.rows[0];
}
export async function attachCertificateFile(id, file, adminId, ip) {
  const r=await query(`update certificates set file_url=$1,file_filename=$2,updated_at=now() where id=$3 returning *`,[file.url,file.filename,id]);
  if(!r.rowCount) return null; await audit(adminId,'certificate.file_upload','certificate',{id,filename:file.filename},ip); return r.rows[0];
}
export async function deleteCertificate(id, adminId, ip) { const r=await query('update certificates set is_active=false,updated_at=now() where id=$1 returning id',[id]); if(r.rowCount) await audit(adminId,'certificate.delete','certificate',{id},ip); return !!r.rowCount; }

export async function setResume(file, adminId, ip) {
  await query(`insert into profile(id,resume_url,resume_filename,updated_at) values(1,$1,$2,now()) on conflict(id) do update set resume_url=excluded.resume_url,resume_filename=excluded.resume_filename,updated_at=now()`,[file.url,file.filename]);
  await audit(adminId,'resume.upload','resume',{filename:file.filename,size:file.size},ip);
}

export async function storeMediaFile(file) {
  await query(
    `insert into media_files(id, original_name, storage_key, mime_type, size_bytes, sha256, data)
     values($1,$2,$3,$4,$5,$6,$7)`,
    [
      randomUUID(),
      file.originalName,
      file.storageKey,
      file.mimeType,
      file.sizeBytes,
      file.sha256,
      file.data
    ]
  );
}

export async function getMediaFileByStorageKey(storageKey) {
  const r = await query(
    `select id, original_name, storage_key, mime_type, size_bytes, data
     from media_files
     where storage_key = $1`,
    [storageKey]
  );
  return r.rows[0] || null;
}

export async function deleteMediaFileByStorageKey(storageKey) {
  await query('delete from media_files where storage_key = $1', [storageKey]);
}

export async function saveContactMessage({name=null,email=null,message}) {
  const r=await query('insert into contact_messages(name,email,message) values($1,$2,$3) returning id,created_at',[name,email,message]); return r.rows[0];
}
export async function listMessages() { return (await query('select * from contact_messages order by created_at desc')).rows; }
export async function updateMessageStatus(id,status,adminId,ip) { const r=await query(`update contact_messages set status=$1,read_at=case when $1='read' then coalesce(read_at,now()) else read_at end where id=$2 returning *`,[status,id]); if(r.rowCount) await audit(adminId,'message.status','contact_message',{id,status},ip); return r.rows[0]||null; }

export async function findAdmin(username) { const r=await query('select * from admins where username=$1',[username]); return r.rows[0]||null; }
export async function createAdmin(username,passwordHash) { const r=await query('insert into admins(username,password_hash) values($1,$2) returning id,username',[username,passwordHash]); return r.rows[0]; }
export async function createSession(adminId, tokenHash, expiresAt) { const id=randomUUID(); await query('insert into admin_sessions(id,admin_id,token_hash,expires_at) values($1,$2,$3,$4)',[id,adminId,tokenHash,expiresAt]); return id; }
export async function findSession(tokenHash) { const r=await query(`select s.id,s.admin_id,a.username from admin_sessions s join admins a on a.id=s.admin_id where s.token_hash=$1 and s.expires_at > now()`,[tokenHash]); if(r.rowCount) await query('update admin_sessions set last_seen_at=now() where id=$1',[r.rows[0].id]); return r.rows[0]||null; }
export async function deleteSession(tokenHash) { await query('delete from admin_sessions where token_hash=$1',[tokenHash]); }
export async function purgeSessions() { await query('delete from admin_sessions where expires_at <= now()'); }

export async function audit(adminId, action, entityType, metadata={}, ip=null) { await query(`insert into audit_logs(admin_id,action,entity_type,metadata,ip_address) values($1,$2,$3,$4,$5)`,[adminId,action,entityType,JSON.stringify(metadata),ip||null]); }
export async function listAudit(limit=100) { return (await query('select id,action,entity_type,entity_id,metadata,created_at,ip_address from audit_logs order by created_at desc limit $1',[Math.min(Number(limit)||100,500)])).rows; }
export async function closePool(){ await pool.end(); }
