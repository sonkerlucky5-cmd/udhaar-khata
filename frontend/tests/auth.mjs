import {chromium} from 'playwright-core';
import {createServer} from 'node:http';
import assert from 'node:assert/strict';
import next from 'next';
const app=next({dev:false,dir:process.cwd()});
await app.prepare();
const server=createServer(app.getRequestHandler()).listen(0,'127.0.0.1');
await new Promise(resolve=>server.once('listening',resolve));
const url='http://127.0.0.1:'+server.address().port;
let browser;
try{
 browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome',headless:true});
 const page=await browser.newPage({viewport:{width:375,height:800}});
 page.setDefaultTimeout(8000);
 await page.route('**/*',r=>r.request().url().startsWith(url+'/')?r.continue():r.abort());
 await page.goto(url+'/login');
 await page.getByRole('button',{name:'English'}).click();
 await page.getByRole('heading',{name:'Sign in'}).waitFor();
 await page.getByRole('button',{name:'Show password'}).click();
 assert.equal(await page.locator('form input').last().getAttribute('type'),'text');
 console.log('PASS language and visibility');
 for(const path of ['login','signup','forgot','verify','unauthorized']){
 await page.goto(url+'/'+path);
 await page.getByRole('button',{name:'Hindi'}).waitFor();
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 if(['login','signup','forgot'].includes(path))assert.equal(await page.locator('form').evaluate(f=>f.checkValidity()),false);
 console.log('PASS',path);
 }
 for(const path of ['profile','staff','shops','invite','onboarding','reset','dashboard','customers']){
 await page.goto(url+'/'+path);
 await page.waitForURL(/\/login(\?|$)/);
 console.log('PASS guard',path);
 }
}finally{await browser?.close();server.closeAllConnections();server.close();await app.close()}
