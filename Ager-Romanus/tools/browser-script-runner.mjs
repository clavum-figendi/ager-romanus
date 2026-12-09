import {spawn} from 'node:child_process';
import {mkdirSync,appendFileSync,writeFileSync,readFileSync} from 'node:fs';
import {resolve as resolvePath,basename} from 'node:path';
import {createHash} from 'node:crypto';
const sha=b=>createHash('sha256').update(b).digest('hex');

// Isolate the entire browser process tree so a wedged test cannot hold CI open.
export function runBrowserScript(file,{timeoutMs=600000,killGraceMs=2000}={}) {
 return new Promise((resolve,reject)=>{
  const grouped=process.platform!=='win32';
  const started=Date.now(),receiptDir=process.env.BROWSER_RECEIPT_DIR;
  const log=receiptDir?resolvePath(receiptDir,basename(file)+'.log'):null;
  if(receiptDir){mkdirSync(receiptDir,{recursive:true});writeFileSync(log,'');}
  const fixtureSHA256=sha(readFileSync(file));
  const sourceManifest=process.env.BROWSER_SOURCE_MANIFEST??null,sourceManifestSHA256=sourceManifest?sha(readFileSync(sourceManifest)):null;
  const environment=Object.fromEntries(['GAME_URL','JOURNEY_OUTPUT','OFFLINE_CANDIDATE','RECOVERY_OUTPUT','PROBE_OUT'].filter(k=>process.env[k]!==undefined).map(k=>[k,process.env[k]]));
  const child=spawn(process.execPath,[file],{stdio:receiptDir?['ignore','pipe','pipe']:'inherit',detached:grouped});
  if(receiptDir)for(const [stream,target] of [[child.stdout,process.stdout],[child.stderr,process.stderr]])stream.on('data',data=>{appendFileSync(log,data);target.write(data);});
  let expired=false,killTimer;
  const kill=signal=>{
   try {if(grouped)process.kill(-child.pid,signal);else child.kill(signal);}
   catch(error){if(error.code!=='ESRCH')throw error;}
  };
  const timer=setTimeout(()=>{
   expired=true;kill('SIGTERM');
   killTimer=setTimeout(()=>kill('SIGKILL'),killGraceMs);
  },timeoutMs);
  child.once('error',error=>{clearTimeout(timer);clearTimeout(killTimer);reject(error);});
  child.once('close',(code,signal)=>{
   clearTimeout(timer);
   if(receiptDir){const receipt={file,command:[process.execPath,file],fixtureSHA256,sourceManifest,sourceManifestSHA256,environment,exitCode:code,signal,expired,durationMs:Date.now()-started,logSHA256:sha(readFileSync(log)),status:expired?'TIMEOUT':code===0?'PASS':'FAIL'};appendFileSync(resolvePath(receiptDir,'checks.jsonl'),JSON.stringify(receipt)+'\n');}
   if(expired){
    // A test may exit on TERM while its browser descendants ignore it.
    kill('SIGKILL');clearTimeout(killTimer);
    reject(new Error(`${file} timed out after ${timeoutMs}ms`));
   } else {clearTimeout(killTimer);code===0?resolve():reject(new Error(`${file} exited ${code} (signal ${signal??'none'})`));}
  });
 });
}
