
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { cp, rm } from 'node:fs/promises';
import { connect, createServer } from 'node:net';
import { basename, join } from 'node:path';
import pg from 'pg';
const root=process.cwd(); const isWin=process.platform==='win32';
const appPort=3105, dbPort=54330;
const stamp=new Date().toISOString().replace(/[:.]/g,'-').slice(0,19);
const copyDir=join(root,'.local-db-evrltest-'+stamp);
const sleep=(ms)=>new Promise(r=>setTimeout(r,ms));
const sanitize=(t)=>String(t).replace(/postgresql:\/\/[^@\s'"]+@/gi,'postgresql://***@').replace(/(TOKEN|SECRET)[^\n]*/gi,'$1=***').slice(-1500);
function tcp(p){return new Promise(done=>{const s=connect({host:'127.0.0.1',port:p});const f=v=>{s.destroy();done(v);};s.setTimeout(1500,()=>f(false));s.once('connect',()=>f(true));s.once('error',()=>f(false));});}
function portFree(p){return new Promise(done=>{const srv=createServer();srv.once('error',()=>done(false));srv.listen(p,'127.0.0.1',()=>srv.close(()=>done(true)));});}
let dbChild=null,appChild=null; const R=[];
function killTree(c){if(!c||c.exitCode!==null)return; if(isWin&&c.pid){spawn('taskkill',['/PID',String(c.pid),'/T','/F'],{windowsHide:true});}else{try{c.kill('SIGTERM');}catch{}}}
try{
  if(!(await portFree(dbPort))||!(await portFree(appPort))) throw new Error('porta ocupada');
  await cp(join(root,'.local-db'),copyDir,{recursive:true});
  const bin=join(root,'node_modules','.bin',isWin?'pglite-server.cmd':'pglite-server');
  const args=['--db='+copyDir,'--port='+String(dbPort),'--max-connections','5','--include-database-url'];
  dbChild=isWin?spawn(bin,args,{cwd:root,shell:true,windowsHide:true}):spawn(bin,args,{cwd:root,windowsHide:true});
  let dbOut=''; dbChild.stdout.on('data',c=>{dbOut+=c;});
  const dl=Date.now()+90000; while(Date.now()<dl&&!(await tcp(dbPort))){if(dbChild.exitCode!==null)throw new Error('pglite: '+sanitize(dbOut)); await sleep(500);}
  const m=dbOut.match(/postgresql:\/\/[^\s'"]+/i); const dbUrl=m?m[0].replace(/[.,;]+$/,''):'postgresql://postgres:postgres@127.0.0.1:'+dbPort+'/postgres';
  appChild=spawn(process.execPath,[join(root,'scripts','dev-app.mjs')],{cwd:root,env:{...process.env,DATABASE_URL:dbUrl,PORT:String(appPort)},windowsHide:true});
  let appOut=''; appChild.stdout.on('data',c=>{appOut+=c;});
  let healthy=false; const hl=Date.now()+240000;
  while(Date.now()<hl){if(appChild.exitCode!==null)throw new Error('dev-app: '+sanitize(appOut)); try{const r=await fetch('http://127.0.0.1:'+appPort+'/api/health',{signal:AbortSignal.timeout(10000)}); if(r.status===200){healthy=true;break;}}catch{} await sleep(2000);}
  if(!healthy) throw new Error('health nao respondeu: '+sanitize(appOut));
  R.push('PASS boot efemero');
  const ORIGIN='http://localhost:'+appPort;
  async function post(xff){ const res=await fetch('http://127.0.0.1:'+appPort+'/api/eventos',{method:'POST',headers:{'Content-Type':'application/json',Origin:ORIGIN,'X-Forwarded-For':xff},body:JSON.stringify({name:'page_view',path:'/',props:{referrer_group:'direct'}}),signal:AbortSignal.timeout(15000)}); return res.status; }
  const t0=Date.now(); let st=[];
  for(let i=0;i<73;i++) st.push(await post('10.7.7.7'));
  R.push('EVRL 73 posts mesmo IP: status unicos='+[...new Set(st)].join(',')+' duracaoMs='+(Date.now()-t0));
  const pool=new pg.Pool({connectionString:dbUrl,max:1});
  try{
    const c1=await pool.query("SELECT COUNT(*)::int n FROM cinema_growth_events WHERE name='page_view'");
    const c2=await pool.query('SELECT ip_hash, event_count, window_start FROM cinema_growth_event_rate_limits ORDER BY event_count DESC LIMIT 5');
    R.push('SCAN page_view gravados (esperado 60 se quota 60/15min por IP): '+c1.rows[0].n);
    R.push('SCAN quotas top: '+JSON.stringify(c2.rows));
  } finally { await pool.end(); }
}catch(e){ R.push('FAIL '+sanitize(e.message||e)); }
finally{
  if(appChild)killTree(appChild); if(dbChild)killTree(dbChild); await sleep(2000);
  let fA=false,fD=false; for(let i=0;i<20&&!(fA&&fD);i++){fA=await portFree(appPort);fD=await portFree(dbPort); if(!(fA&&fD))await sleep(500);}
  R.push('LIMPEZA portas='+fA+'/'+fD);
  if(basename(copyDir).startsWith('.local-db-evrltest-')){ await rm(copyDir,{recursive:true,force:true}); R.push('LIMPEZA copia removida='+!existsSync(copyDir)); }
}
console.log(R.join('\n'));
