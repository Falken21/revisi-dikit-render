#!/usr/bin/env node
// Renderer Otanaha Bagian 3 untuk GitHub Actions: dipanggil workflow lama
// sebagai `npx remotion render <entry> KantorStory <out.mp4> --frames=a-b`.
// Render frame HTML three.js via Chrome headless CDP (swiftshader), encode ffmpeg.
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
const args = process.argv.slice(2);
const out = args.find(a => a.endsWith('.mp4'));
const framesArg = (args.find(a => a.startsWith('--frames=')) || '--frames=0-59').split('=')[1];
const [start, end] = framesArg.split('-').map(Number);
const root = process.cwd();
const offset = Number(fs.readFileSync(path.join(root, 'otanaha/offset.txt'), 'utf8').trim() || 0);
const framesDir = fs.mkdtempSync(path.join(os.tmpdir(), 'otanaha-frames-'));
const chromePath = ['google-chrome','google-chrome-stable','chromium-browser','chromium']
  .map(c => spawnSync('which',[c],{encoding:'utf8'}).stdout.trim()).find(Boolean)
  || process.env.CHROME_PATH;
if (!chromePath) { console.error('Chrome tidak ditemukan'); process.exit(1); }
console.log('chrome', chromePath, 'frames', start, end, 'offset', offset);
const port = 9223;
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'otanaha-chrome-'));
const chrome = spawn(chromePath, ['--headless=new','--no-sandbox','--disable-dev-shm-usage',
  `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--no-first-run',
  '--disable-extensions','--hide-scrollbars','--allow-file-access-from-files',
  '--window-size=1080,1920','--use-angle=swiftshader','--enable-unsafe-swiftshader','about:blank'],
  { stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms));
let wsUrl = null;
for (let i=0;i<80 && !wsUrl;i++){
  try { const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
    wsUrl = list.find(t=>t.type==='page')?.webSocketDebuggerUrl; } catch {}
  if (!wsUrl) await sleep(500);
}
if (!wsUrl){ console.error('CDP tidak naik'); chrome.kill(); process.exit(1); }
const ws = new WebSocket(wsUrl);
await new Promise((res,rej)=>{ ws.onopen=res; ws.onerror=rej; });
let seq=0; const pending=new Map();
ws.onmessage = ev => { const m=JSON.parse(ev.data);
  if (m.id && pending.has(m.id)){ pending.get(m.id)(m); pending.delete(m.id); }
  else if (m.method==='Runtime.exceptionThrown') console.log('PAGEERROR', m.params.exceptionDetails?.exception?.description||'');
  else if (m.method==='Runtime.consoleAPICalled') console.log('CONSOLE', m.params.args?.map(a=>a.value??'').join(' '));
};
const send=(method,params={})=>new Promise(res=>{ const id=++seq; pending.set(id,res); ws.send(JSON.stringify({id,method,params})); });
const evaluate=async expr=>{ const m=await send('Runtime.evaluate',{expression:expr,awaitPromise:true,returnByValue:true});
  if (m.result?.exceptionDetails) throw new Error(JSON.stringify(m.result.exceptionDetails).slice(0,500));
  return m.result?.result?.value; };
await send('Page.enable'); await send('Runtime.enable');
await send('Page.navigate',{url:'file://'+path.join(root,'otanaha/anim.html')});
let ready=false;
for (let i=0;i<360 && !ready;i++){ await sleep(500);
  try { ready = await evaluate('document.title') === 'READY'; } catch {}
  if (i%20===0) console.log('wait READY', i/2+'s');
}
if (!ready){ console.error('Scene tidak READY'); chrome.kill(); process.exit(1); }
console.log('READY');
const t0=Date.now();
for (let i=start;i<=end;i++){
  const url = await evaluate(`window.renderAt(${(i+offset)/30}, ${i+offset})`);
  fs.writeFileSync(path.join(framesDir,`f${String(i-start).padStart(4,'0')}.jpg`), Buffer.from(url.split(',')[1],'base64'));
  if (i%10===0||i===end) console.log(i,'/',end,((Date.now()-t0)/1000).toFixed(0)+'s');
}
ws.close(); chrome.kill();
fs.mkdirSync(path.dirname(path.resolve(out)),{recursive:true});
if (!spawnSync('which',['ffmpeg'],{encoding:'utf8'}).stdout.trim()){
  console.log('ffmpeg tidak ada, install via apt');
  spawnSync('bash',['-c','sudo apt-get update -qq && sudo apt-get install -y -qq ffmpeg'],{stdio:'inherit'});
}
const ff = spawnSync('ffmpeg',['-y','-framerate','30','-i',path.join(framesDir,'f%04d.jpg'),
  '-c:v','libx264','-crf','16','-pix_fmt','yuv420p','-r','30',out],{stdio:'inherit'});
if (ff.status!==0){ console.error('ffmpeg gagal'); process.exit(1); }
console.log('done', out, fs.statSync(out).size);
