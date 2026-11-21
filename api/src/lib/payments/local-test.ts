/** Deliberately local-only: never enable test fulfilment on the production domain. */
export function localChipTest(env: Pick<Cloudflare.Env,'PAYMENT_MODE'|'PUBLIC_ORIGIN'|'CHIP_ALLOW_TEST'>): boolean {
 if(env.PAYMENT_MODE!=='chip-test'||env.CHIP_ALLOW_TEST!=='true')return false;
 try{const url=new URL(env.PUBLIC_ORIGIN);return ['localhost','127.0.0.1','[::1]'].includes(url.hostname)&&['http:','https:'].includes(url.protocol);}catch{return false;}
}
