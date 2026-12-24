
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { cp, rm } from 'node:fs/promises';
import { connect, createServer } from 'node:net';
import { basename, join, resolve } from 'node:path';
import pg from 'pg';
const root = process.cwd();
const isWin = process.platform === 'win32';
const appPort = 3105, dbPort = 54330;
const stamp = new Date().toISOString().replace(/[:.]/g,'-').slice(0,19);
const copyDir = join(root, '.local-db-ca3test-' + stamp);
const sleep = (ms)=>new Promise(r=>setTimeout(r,ms));
const sanitize=(t)=>String(t).replace(/postgresql:\/\/[^@\s'"]+@/gi,'postgresql://***@').replace(/(TOKEN|SECRET)[^\n]*/gi,'$1=***').slice(-1500);
function tcp(port){return new Promise(done=>{const s=connect({host:'127.0.0.1',port});const f=v=>{s.destroy();done(v);};s.setTimeout(1500,()=>f(false));s.once('connect',()=>f(true));s.once('error',()=>f(false));});}
function portFree(port){return new Promise(done=>{const srv=createServer();srv.once('error',()=>done(false));srv.listen(port,'127.0.0.1',()=>srv.close(()=>done(true)));});}
let dbChild=null, appChild=null;
function killTree(child){ if(!child||child.exitCode!==null) return; if(isWin&&child.pid){ spawn('taskkill',['/PID',String(child.pid),'/T','/F'],{windowsHide:true}); } else { try{child.kill('SIGTERM');}catch{} } }
const results=[];
try{
  if(!(await portFree(dbPort))||!(await portFree(appPort))) throw new Error('porta de teste ocupada');
  await cp(join(root,'.local-db'), copyDir, {recursive:true});
  const bin=join(root,'node_modules','.bin', isWin?'pglite-server.cmd':'pglite-server');
  const args=['--db='+copyDir,'--port='+String(dbPort),'--max-connections','5','--include-database-url'];
  dbChild = isWin ? spawn(bin,args,{cwd:root,shell:true,windowsHide:true}) : spawn(bin,args,{cwd:root,windowsHide:true});
  let dbOut=''; dbChild.stdout.on('data',c=>{dbOut+=c;});
  const dl=Date.now()+90000;
  while(Date.now()<dl && !(await tcp(dbPort))){ if(dbChild.exitCode!==null) throw new Error('pglite encerrou: '+sanitize(dbOut)); await sleep(500); }
  const m=dbOut.match(/postgresql:\/\/[^\s'"]+/i);
  const dbUrl=m?m[0].replace(/[.,;]+$/,''):'postgresql://postgres:postgres@127.0.0.1:'+dbPort+'/postgres';
  appChild=spawn(process.execPath,[join(root,'scripts','dev-app.mjs')],{cwd:root,env:{...process.env,DATABASE_URL:dbUrl,PORT:String(appPort)},windowsHide:true});
  let appOut=''; appChild.stdout.on('data',c=>{appOut+=c;});
  let healthy=false; const hl=Date.now()+240000;
  while(Date.now()<hl){ if(appChild.exitCode!==null) throw new Error('dev-app encerrou: '+sanitize(appOut)); try{ const r=await fetch('http://127.0.0.1:'+appPort+'/api/health',{signal:AbortSignal.timeout(10000)}); if(r.status===200){healthy=true;break;} }catch{} await sleep(2000); }
  if(!healthy) throw new Error('health nao respondeu: '+sanitize(appOut));
  results.push('PASS boot efemero porta '+appPort+' (db copia '+dbPort+')');
  const ORIGIN='http://localhost:'+appPort;
  const SID='04-02-2027-22h11'; const UUID='123e4567-e89b-42d3-a456-426614174000';
  const valids=[
    ['page_view','/',{referrer_group:'direct'}],['screening_click','/',{screening_id:SID,available_seats:8}],
    ['seat_select','/sessao/'+SID+'/assentos',{screening_id:SID,seat_count:2}],
    ['seats_continue','/sessao/'+SID+'/assentos',{screening_id:SID,seat_count:2}],
    ['tickets_continue','/sessao/'+SID+'/ingressos',{screening_id:SID,seat_count:2,half_count:1,total_cents:6000}],
    ['checkout_submit','/sessao/'+SID+'/checkout',{screening_id:SID,seat_count:2,total_cents:6000}],
    ['reservation_created','/reserva/'+UUID,{screening_id:SID,total_cents:6000}],
    ['reservation_error','/sessao/'+SID+'/checkout',{screening_id:SID,error_code:'NETWORK'}],
    ['reservation_view','/reserva/'+UUID,{status:'held'}],['pwa_install','/',{}],
  ];
  async function post(obj, xff, headers={}){
    const res=await fetch('http://127.0.0.1:'+appPort+'/api/eventos',{method:'POST',headers:{'Content-Type':'application/json',Origin:ORIGIN,'X-Forwarded-For':xff,...headers},body:typeof obj==='string'?obj:JSON.stringify(obj),signal:AbortSignal.timeout(15000)});
    return res.status;
  }
  let statuses=new Set();
  for(let i=0;i<100;i++){ const [n,p,pr]=valids[i%10]; statuses.add(await post({name:n,path:p,props:pr},'10.9.'+Math.floor(i/250)+'.'+(i%250+1))); }
  results.push((statuses.size===1&&statuses.has(204)?'PASS':'FAIL')+' EV-GEN 100 validos -> status '+[...statuses].join(','));
  // adversariais (IP proprio p/ quota)
  const adv=[
    {name:'reservation_created',path:'/reserva/'+UUID+'?email=a@b.c',props:{screening_id:SID,total_cents:100,email:'maria@example.com',phone:'14999999999',order_id:UUID,ip:'1.2.3.4',user_agent:'Mozilla'}},
    {name:'page_view',path:'/admin',props:{referrer_group:'https://google.com/busca?q=maria'}},
    {name:'__proto__',path:'/',props:{}},
    {name:'page_view',path:'/',props:{__proto__:{polluted:1}}},
    {name:'evento_inventado',path:'/',props:{}},
    {name:'checkout_submit',path:'/sessao/x/checkout',props:{screening_id:'invalido',seat_count:99,total_cents:-5,extra:'<script>'}},
  ];
  let advStatus=[];
  for(const a of adv) advStatus.push(await post(a,'10.8.0.1'));
  results.push('INFO EV-ADV status: '+advStatus.join(',')+' (esperado tudo 204 pela decisao CEO)');
  results.push((await post(JSON.stringify({name:'page_view',props:{x:'y'.repeat(2000)}}),'10.8.0.2'))===204?'PASS EV-OVERSIZE 204':'FAIL EV-OVERSIZE');
  results.push((await post('{json quebrado','10.8.0.3'))===204?'PASS EV-MALFORMED 204':'FAIL EV-MALFORMED');
  // DNT header
  await post(valids[9],'10.8.0.4',{'DNT':'1'});
  results.push('INFO EV-DNT header enviado (conferencia no scan: sem linha extra identificavel por nome pwa_install alem dos gerados)');
  // EV-01 rate limit: burst IP fixo novo
  let burst=0; for(let i=0;i<70;i++){ const s=await post(valids[0],'10.7.7.7'); if(s===204) burst++; }
  results.push('INFO EV-RL burst 70 do mesmo IP -> todos 204: '+(burst===70)+' (gravados <=60: conferir no scan)');
  // Scan DB
  const pool=new pg.Pool({connectionString:dbUrl,max:1});
  try{
    const total=await pool.query('SELECT COUNT(*)::int n FROM cinema_growth_events');
    const pii=await pool.query("SELECT COUNT(*)::int n FROM cinema_growth_events WHERE path ~ '[0-9a-f]{8}-[0-9a-f]{4}-' OR props::text LIKE '%@%' OR props::text ~ '[0-9]{10,}'");
    const keys=await pool.query("SELECT COUNT(*)::int n FROM cinema_growth_events, jsonb_object_keys(props) k WHERE k IN ('order_id','user_id','email','name','phone','ip','user_agent','cpf','session_id','seat','extra','x')");
    const names=await pool.query('SELECT name, COUNT(*)::int n FROM cinema_growth_events GROUP BY name ORDER BY name');
    const paths=await pool.query('SELECT DISTINCT path FROM cinema_growth_events ORDER BY path');
    const rl=await pool.query("SELECT event_count FROM cinema_growth_event_rate_limits WHERE ip_hash IN (SELECT ip_hash FROM cinema_growth_event_rate_limits ORDER BY window_start DESC LIMIT 50)");
    const burstStored=await pool.query("SELECT COALESCE(SUM(event_count),0)::int n FROM cinema_growth_event_rate_limits");
    results.push('SCAN total='+total.rows[0].n+' | padraoPII='+pii.rows[0].n+' | chavesProibidas='+keys.rows[0].n);
    results.push('SCAN nomes='+JSON.stringify(names.rows));
    results.push('SCAN paths='+JSON.stringify(paths.rows.map(r=>r.path)));
    results.push('SCAN RL somaContadores(todas janelas/IPs)='+burstStored.rows[0].n);
    results.push(pii.rows[0].n===0&&keys.rows[0].n===0?'PASS CA-3 varredura PII':'FAIL CA-3 varredura PII');
  } finally { await pool.end(); }
}catch(e){ results.push('FAIL ERRO: '+sanitize(e.message||e)); }
finally{
  if(appChild) killTree(appChild); if(dbChild) killTree(dbChild);
  await sleep(2000);
  let freeA=false,freeD=false;
  for(let i=0;i<20&&!(freeA&&freeD);i++){ freeA=await portFree(appPort); freeD=await portFree(dbPort); if(!(freeA&&freeD)) await sleep(500); }
  results.push('LIMPEZA portas livres app='+freeA+' db='+freeD);
  if(basename(copyDir).startsWith('.local-db-ca3test-')){ await rm(copyDir,{recursive:true,force:true}); results.push('LIMPEZA copia removida='+!existsSync(copyDir)); }
}
console.log(results.join('\n'));
