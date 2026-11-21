import {describe,it,expect} from 'vitest';
import {marketingSampleRoutes} from '../src/routes/marketing-samples';
import manifest from '../../shared/marketing-samples.json';
const asset=manifest.video.primary;
const data=new Uint8Array(asset.bytes);data.set([102,116,121,112],4);
const fake=(body:Uint8Array|string=data)=>({ASSETS:{fetch:async()=>new Response(body)}}) as unknown as Cloudflare.Env;
const get=(headers:Record<string,string>={},method='GET',env=fake(),file=asset.file)=>marketingSampleRoutes.request(`https://example.test/${file}`,{headers,method},env);
describe('approved marketing sample streaming',()=>{
 it('serves correct MIME, size and full body',async()=>{const r=await get();expect(r.status).toBe(200);expect(r.headers.get('content-type')).toBe('video/mp4');expect((await r.arrayBuffer()).byteLength).toBe(asset.bytes);});
 it.each([['bytes=0-9',0,9],['bytes=10-',10,asset.bytes-1],['bytes=-12',asset.bytes-12,asset.bytes-1],['bytes=0-999999999',0,asset.bytes-1]])('supports %s',async(range,start,end)=>{const r=await get({Range:range});expect(r.status).toBe(206);expect(r.headers.get('content-range')).toBe(`bytes ${start}-${end}/${asset.bytes}`);expect((await r.arrayBuffer()).byteLength).toBe(end-start+1);});
 it.each(['bytes=9-1','bytes=-0','bytes=-','bytes=0-1,4-5','bytes=999999999-','bad'])('rejects invalid %s',async range=>{const r=await get({Range:range});expect(r.status).toBe(416);expect(r.headers.get('content-range')).toBe(`bytes */${asset.bytes}`);});
 it('supports HEAD and If-Range',async()=>{const r=await get({},'HEAD');expect(r.headers.get('content-length')).toBe(String(asset.bytes));expect(await r.text()).toBe('');expect((await get({Range:'bytes=0-1','If-Range':'"old"'})).status).toBe(200);});
 it('rejects SPA HTML, absent binding and non-allowlisted paths',async()=>{expect((await get({},'GET',fake('<html>'))).status).toBe(503);expect((await get({},'GET',{} as Cloudflare.Env)).status).toBe(503);expect((await get({},'GET',fake(),'unknown.mp4')).status).toBe(404);});
});
