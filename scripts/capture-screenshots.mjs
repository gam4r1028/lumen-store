import fs from 'node:fs/promises';
import path from 'node:path';
import { chromium, devices } from 'playwright';
const raw=await fs.readFile('data/apps.json','utf8');
const apps=JSON.parse(raw.replace(/^\uFEFF/,'')).apps;
const browser=await chromium.launch({headless:true,...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{})});
const context=await browser.newContext({...devices['iPhone 13'],viewport:{width:390,height:844},deviceScaleFactor:3});
for(const app of apps){
  const page=await context.newPage();
  const dir=path.join('assets',app.id,'screens');
  try{if((await fs.readdir(dir)).length)continue}catch{}
  try{
    await page.goto(app.url,{waitUntil:'domcontentloaded',timeout:30000});
    await page.waitForTimeout(2200);
    const title=(await page.title()).toLowerCase();
    const text=(await page.locator('body').innerText({timeout:5000}).catch(()=>'' )).trim();
    if(/captcha|access denied|403|robot check|verify you are human/i.test(title+' '+text.slice(0,1200))||text.length<100)throw Error('пустая страница или блокировка');
    const out=path.join('assets','auto',app.id);await fs.mkdir(out,{recursive:true});
    await page.screenshot({path:path.join(out,'01.png'),fullPage:false,animations:'disabled'});
    await page.evaluate(()=>window.scrollBy({top:window.innerHeight,behavior:'instant'}));await page.waitForTimeout(550);
    await page.screenshot({path:path.join(out,'02.png'),fullPage:false,animations:'disabled'});console.log('OK '+app.id);
  }catch(e){console.log('SKIP '+app.id+': '+e.message)}finally{await page.close().catch(()=>{})}
}
await browser.close();
