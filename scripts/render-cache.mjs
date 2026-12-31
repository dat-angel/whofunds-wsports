import path from "node:path";
import fs from "node:fs";
export async function useRenderCache(page) {
  const cache=process.env.WF_RENDER_CACHE;
  if (!cache) return;
  await page.route("https://cdn.jsdelivr.net/npm/d3@7.9.0/dist/d3.min.js", r=>r.fulfill({path:path.join(cache,"d3.min.js"),contentType:"application/javascript"}));
  await page.route("https://fonts.googleapis.com/**", r=>r.fulfill({path:path.join(cache,"fonts.css"),contentType:"text/css"}));
  await page.route("https://fonts.gstatic.com/**", r=>{
    const file=path.join(cache,path.basename(new URL(r.request().url()).pathname));
    if(!fs.existsSync(file)) throw new Error("Uncached font: "+file);
    return r.fulfill({path:file,contentType:"font/ttf",headers:{"Access-Control-Allow-Origin":"*"}});
  });
}
