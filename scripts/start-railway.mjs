import { spawn } from 'node:child_process';
const port=process.env.PORT||'8788';
const child=spawn('npx',['wrangler','dev','--config','wrangler.jsonc','--ip','0.0.0.0','--port',port,'--persist-to','/data/wrangler'],{stdio:'inherit',env:{...process.env,XDG_CONFIG_HOME:'/data/xdg'}});
child.on('exit',code=>process.exit(code??1));
for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>child.kill(signal));
