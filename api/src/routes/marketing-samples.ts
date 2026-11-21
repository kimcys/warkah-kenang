import { Hono } from 'hono';
import type { AppEnv } from '../lib/session';
import manifest from '../../../shared/marketing-samples.json';
const assets = Object.values(manifest).flatMap(v => Object.values(v).filter((a): a is {file:string;mime:string;bytes:number} => typeof a === 'object' && a !== null && 'file' in a));
/** Only approved public samples. Never forwards arbitrary paths to the SPA asset fallback. */
export const marketingSampleRoutes = new Hono<AppEnv>();
marketingSampleRoutes.on(['GET','HEAD'], '/:file', async c => {
 const asset=assets.find(a=>a.file===c.req.param('file'));
 if(!asset)return c.notFound();
 if(!c.env.ASSETS)return c.text('Sample unavailable',503);
 const request=new Request(c.req.url,{headers:{'Accept-Encoding':'identity'}});
 const result=await c.env.ASSETS.fetch(request);
 const data=new Uint8Array(await result.arrayBuffer());
 const ascii=(start:number,end:number)=>String.fromCharCode(...data.slice(start,end));
 const valid=asset.mime==='image/webp'?ascii(0,4)==='RIFF'&&ascii(8,12)==='WEBP':asset.mime==='audio/ogg'?ascii(0,4)==='OggS':ascii(4,8)==='ftyp';
 if(!result.ok||data.length!==asset.bytes||!valid)return c.text('Sample unavailable',503);
 const headers=new Headers({'Content-Type':asset.mime,'Content-Length':String(data.length),'Accept-Ranges':'bytes','Cache-Control':'public, max-age=31536000, immutable','X-Content-Type-Options':'nosniff','ETag':`"${asset.file}"`});
 const range=c.req.header('Range'),ifRange=c.req.header('If-Range');
 let start=0,end=data.length-1,status=200;
 if(range&&(!ifRange||ifRange===headers.get('ETag'))){
  const match=/^bytes=(\d*)-(\d*)$/.exec(range);
  if(match&&(match[1]||match[2])){
   start=match[1]?Number(match[1]):Math.max(0,data.length-Number(match[2]));
   end=match[1]&&match[2]?Math.min(Number(match[2]),data.length-1):data.length-1;
  }
  if(!match||(!match[1]&&!match[2])||(!match[1]&&Number(match[2])===0)||!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start>end||start>=data.length){
   headers.set('Content-Range',`bytes */${data.length}`);headers.set('Content-Length','0');return new Response(null,{status:416,headers});
  }
  status=206;headers.set('Content-Range',`bytes ${start}-${end}/${data.length}`);headers.set('Content-Length',String(end-start+1));
 }
 return new Response(c.req.method==='HEAD'?null:data.slice(start,end+1),{status,headers});
});
