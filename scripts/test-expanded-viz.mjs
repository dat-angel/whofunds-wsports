import {chromium} from "playwright";
import {useRenderCache} from "./render-cache.mjs";
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
const root=path.resolve(import.meta.dirname,"..");
const server=http.createServer((req,res)=>{
  const p=path.join(root,new URL(req.url,"http://localhost").pathname);
  if(!fs.existsSync(p)||fs.statSync(p).isDirectory()){res.writeHead(404);res.end();return}
  res.setHeader("Content-Type",p.endsWith(".js")?"text/javascript":p.endsWith(".css")?"text/css":"text/html");
  fs.createReadStream(p).pipe(res)
});
await new Promise(r=>server.listen(0,"127.0.0.1",r));
const b=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH,args:["--no-sandbox"]}:{});
try {
  for(const width of [1280,390]){
    const page=await b.newPage({viewport:{width,height:1200}});
    const errors=[];page.on("pageerror",e=>errors.push(e.message));await useRenderCache(page);
    await page.goto("http://127.0.0.1:"+server.address().port+"/visualizations.html");
    await page.waitForSelector("#net-chart svg");
    for(const t of await page.evaluate(()=>WF_DATA.teamOrder)) assert.equal(await page.locator("#mix-chart svg text").filter({hasText:new RegExp("^"+t.replace("Golden State ","G.S. ").replace("Las Vegas ","L.V. ")+"$")}).count(),1);
    assert.equal(await page.locator("#net-chart [data-node]").count(),36);
    await page.locator('[data-scope="all"]').click();await page.waitForTimeout(250);
    const total=await page.evaluate(()=>new Set(WF_DATA.network.edges.flatMap(e=>["s:"+e.sponsor,"p:"+e.property])).size);
    assert.equal(await page.locator("#net-chart [data-node]").count(),total);
    await page.locator("#net-league").selectOption("WNBA teams");
    await page.waitForTimeout(150);
    for(const t of await page.evaluate(()=>WF_DATA.teamOrder)) assert.equal(await page.locator('[data-node="p:'+t+'"]').count(),1);
    assert.equal(await page.locator('[data-node="p:Unrivaled"]').count(),0);
    assert.ok(await page.locator("#matrix-chart svg").count());
    assert.deepEqual(errors,[]);
    console.log("PASS browser "+width+"px: all teams, all nodes, filtering, full matrix, no uncaught errors");
    await page.close();
  }
} finally {await b.close();server.close()}
