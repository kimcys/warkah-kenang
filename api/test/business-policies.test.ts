import {describe,it,expect} from 'vitest';
import instagram from '../../src/assets/social/instagram.svg?raw';
import threads from '../../src/assets/social/threads.svg?raw';
import tiktok from '../../src/assets/social/tiktok.svg?raw';
const socialArtwork:Record<string,string>={instagram,threads,tiktok};
import BUSINESS from '../../shared/business.json';
import {LEGAL} from '../../src/lib/legal-content.js';
import {REMOVAL_DAYS} from '../../shared/access';
import {POLICY_ROUTES,policyKind} from '../../src/lib/policy-routes.js';
import {isValidSlug} from '../../shared/slugs';
import config from '../wrangler.toml?raw';
const text=(kind:keyof typeof LEGAL,lang:'ms'|'en')=>{const d=LEGAL[kind][lang];return [d.intro,...d.sections.flatMap((s:{h:string;p?:string[];ul?:string[]})=>[s.h,...(s.p||[]),...(s.ul||[])])].join('\n');};
describe('owner-confirmed Warkah policies and contact',()=>{
 it('uses the complete business identity in both languages',()=>{for(const lang of ['ms','en']as const)for(const kind of ['privacy','terms','contact']as const){const value=text(kind,lang);for(const part of [BUSINESS.name,BUSINESS.registration,BUSINESS.registrationAlternate,BUSINESS.address,BUSINESS.email])expect(value).toContain(part);expect(value).not.toMatch(/whatsapp|\+60 ?1\d/i);}});
 it('has email as Warkah\'s only contact: no WhatsApp or phone number anywhere in the business facts',()=>{expect(BUSINESS.email).toBe('hello@warkah.com.my');expect(JSON.stringify(BUSINESS)).not.toMatch(/whatsapp|phone|\+60/i);expect(config).not.toContain('CONTACT_WHATSAPP');});
 it('uses existing reserved route prefixes, with exact matching and no new event collisions',()=>{for(const[key,path]of Object.entries(POLICY_ROUTES)){expect(policyKind(path)).toBe(key);expect(policyKind(path+'/')).toBe(key);expect(isValidSlug(path.split('/')[1])).toBe(false);}expect(policyKind('/customer-event')).toBeNull();expect(policyKind('/customer-event/terma')).toBeNull();expect(policyKind('/terma/something-else')).toBeNull();});
 it('retains the public legal section anchors that existing links may use',()=>{expect(LEGAL.privacy.ms.sections.some((s:{id:string})=>s.id==='hak')).toBe(true);expect(LEGAL.terms.ms.sections.some((s:{id:string})=>s.id==='harga')).toBe(true);});
 it('is a no-refunds policy that still preserves failures, overpayments and statutory rights',()=>{
  expect(text('refund','ms')).toContain('muktamad dan tidak dikembalikan');expect(text('refund','en')).toContain('final and non-refundable');
  expect(text('refund','ms')).toContain('walaupun majlis belum digunakan');expect(text('refund','en')).toContain('even if the event has not yet been used');
  expect(text('refund','ms')).toContain('Bayaran berganda atau lebihan dipulangkan');expect(text('refund','en')).toContain('Duplicate or excess payments are returned');
  expect(text('refund','ms')).toContain('kegagalan Warkah');expect(text('refund','en')).toContain('Warkah’s failure');
  for(const kind of ['terms','refund']as const){expect(text(kind,'ms')).toMatch(/hak pengguna/i);expect(text(kind,'en')).toMatch(/consumer rights/i);}
  expect(text('refund','ms')).toContain('3–5 hari bekerja');expect(text('refund','ms')).toContain('7–14 hari bekerja');
 });
 it('states that payment is online through CHIP and does not advertise a retired plan',()=>{expect(text('terms','ms')).toContain('Bayaran dibuat dalam talian melalui CHIP');expect(text('terms','en')).toContain('Payment is made online through CHIP');expect(text('terms','ms')).not.toContain('pindahan bank');expect(text('terms','ms')).not.toContain('Dua Majlis');});
 it('separates no promotional email, marketing content permission and manual support retention',()=>{expect(text('privacy','ms')).toContain('tidak menggunakan e-mel promosi');expect(text('privacy','en')).toContain('do not use promotional email');expect(text('privacy','ms')).toContain('12 bulan selepas kes ditutup');expect(text('privacy','en')).toContain('12 months after case closure');expect(text('privacy','ms')).toContain('tidak memberi Warkah kebenaran automatik');expect(text('privacy','en')).toContain('does not automatically permit Warkah');});
 it('states one 60-day removal for every package, covers and frames included, after the wall locks',()=>{for(const lang of ['ms','en']as const)for(const kind of ['privacy','terms']as const)expect(text(kind,lang)).toContain(`${REMOVAL_DAYS}`);expect(text('privacy','ms')).toContain(`${REMOVAL_DAYS} hari selepas tarikh majlis, fail serta teks kenangan`);expect(text('privacy','en')).toContain(`${REMOVAL_DAYS} days after the event date, memory files and text`);expect(text('privacy','ms')).toContain('sama bagi Percuma dan Premium, termasuk gambar muka depan');expect(text('privacy','en')).toContain('the same for Free and Premium, covers and frame assets included');for(const lang of ['ms','en']as const)expect(text('privacy',lang)).not.toMatch(/kira-kira 30 hari lagi|another 30 days/);});
 it('uses exactly the supplied social destinations and attribution-bearing local SVGs',()=>{
  expect(BUSINESS.social.map(s=>s.url)).toEqual(['https://www.instagram.com/warkah.my','https://www.threads.com/@warkah.my','https://www.tiktok.com/@warkah.my']);
  for(const {id}of BUSINESS.social){const svg=socialArtwork[id];expect(svg).toContain('Font Awesome Free v7.3.1');expect(svg).toContain('fill="currentColor"');expect(svg).not.toMatch(/<script|<image|onload=/i);}
 });
});
