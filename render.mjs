import fs from 'node:fs'; import path from 'node:path'; import http from 'node:http';
import puppeteer from 'puppeteer-core';
const FPS=30, DUR=10.44, TOTAL=Math.ceil(DUR*FPS);
const CHUNKS={0:[0,104],179:[105,209],358:[210,313]};
const rawFrom=Number(process.env.FROM||0);
const [from,to]=CHUNKS[rawFrom]||[rawFrom,Math.min(Number(process.env.TO||TOTAL-1),TOTAL-1)];
const outDir=process.env.OUT||'frames'; fs.mkdirSync(outDir,{recursive:true});
const root=process.cwd();
const MIME={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.png':'image/png','.jpg':'image/jpeg'};
const server=http.createServer((req,res)=>{const url=decodeURIComponent((req.url||'/').split('?')[0]);
 const f=path.normalize(path.join(root,url));
 if(f.startsWith(root)&&fs.existsSync(f)&&fs.statSync(f).isFile()){res.writeHead(200,{'Content-Type':MIME[path.extname(f).toLowerCase()]||'application/octet-stream','Cache-Control':'no-store'});return fs.createReadStream(f).pipe(res);}
 res.writeHead(404);res.end();});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const port=server.address().port;
const exe=process.env.CHROME_PATH||'/usr/bin/google-chrome';
const browser=await puppeteer.launch({headless:true,executablePath:exe,protocolTimeout:0,
 args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=swiftshader','--enable-unsafe-swiftshader','--mute-audio','--window-size=1080,1920']});
const page=await browser.newPage();
await page.setViewport({width:1080,height:1920,deviceScaleFactor:1});
page.on('pageerror',e=>console.log('PAGE ERROR',e.message));
page.on('console',m=>{if(m.type()==='error')console.log('CONSOLE',m.text());});
await page.goto(`http://127.0.0.1:${port}/scene.html`,{waitUntil:'load',timeout:120000});
await page.waitForFunction('window.ready===true',{timeout:120000});
await new Promise(r=>setTimeout(r,3000));
if(process.env.TIMES){
 for(const ts of process.env.TIMES.split(',')){const t=Number(ts);
  await page.evaluate(tt=>window.renderFrame(tt),t);
  await new Promise(r=>setTimeout(r,250));
  await page.screenshot({path:path.join(outDir,`qa-${t.toFixed(2)}.png`),type:'png'});
  console.log('qa',t,'done');}
}else{
 for(let f=from;f<=to;f++){
  await page.evaluate(tt=>window.renderFrame(tt),f/FPS);
  await page.screenshot({path:path.join(outDir,`f${String(rawFrom+(f-from)).padStart(4,'0')}.png`),type:'png'});
  if(f%30===0)console.log('frame',f,'/',to);}
}
await browser.close();server.close();console.log('ALL DONE',from,to);
