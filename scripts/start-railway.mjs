import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';

const required=['GUEST_PASSWORD_HASH','ADMIN_PASSWORD_HASH'];
for(const name of required){
  if(!process.env[name]){
    console.error(`Falta la variable privada ${name} en Railway.`);
    process.exit(1);
  }
}
const secret=process.env.SESSION_SECRET||(existsSync('/data/session-secret')?readFileSync('/data/session-secret','utf8'):randomBytes(48).toString('base64url'));
if(!process.env.SESSION_SECRET&&!existsSync('/data/session-secret'))writeFileSync('/data/session-secret',secret,{mode:0o600,flag:'wx'});
writeFileSync('/data/.dev.vars',[
  `GUEST_PASSWORD_HASH='${process.env.GUEST_PASSWORD_HASH}'`,
  `ADMIN_PASSWORD_HASH='${process.env.ADMIN_PASSWORD_HASH}'`,
  `SESSION_SECRET='${secret}'`,
  ''
].join('\n'),{mode:0o600});
const port=process.env.PORT||'8788';
const child=spawn('npx',['wrangler','dev','--config','wrangler.jsonc','--env-file','/data/.dev.vars','--ip','0.0.0.0','--port',port,'--persist-to','/data/wrangler'],{stdio:'inherit',env:{...process.env,XDG_CONFIG_HOME:'/data/xdg'}});
child.on('exit',code=>process.exit(code??1));
for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>child.kill(signal));
