import { execFile } from 'node:child_process';
import { connect, createServer } from 'node:net';
function tcp(p){return new Promise(done=>{const s=connect({host:'127.0.0.1',port:p});const f=v=>{s.destroy();done(v);};s.setTimeout(1200,()=>f(false));s.once('connect',()=>f(true));s.once('error',()=>f(false));});}
function free(p){return new Promise(done=>{const srv=createServer();srv.once('error',e=>done('err:'+e.code));srv.listen(p,'127.0.0.1',()=>srv.close(()=>done(true)));});}
for(const p of [3105,54330]){ console.log(p,'tcp=',await tcp(p),'listen=',await free(p)); }
execFile('powershell',['-NoProfile','-Command',"Get-NetTCPConnection -LocalPort 3105,54330 -State Listen -ErrorAction SilentlyContinue | Select-Object LocalPort,OwningProcess | Format-Table -AutoSize | Out-String -Width 200"],(e,so,se)=>{console.log('LISTENERS:',(so||'').slice(0,1500));});
