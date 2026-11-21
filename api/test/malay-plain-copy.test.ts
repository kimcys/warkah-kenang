import {afterEach,describe,it,expect} from 'vitest';
import MS from '../../src/lib/i18n-ms-plain.js';
import EN from '../../src/lib/i18n-en.js';
import {t,setLang,setEventKind} from '../../src/lib/i18n.js';
afterEach(()=>{setLang('ms');setEventKind(null);});
describe('everyday BM interface copy',()=>{
 it.each([
 ['Hentikan','Henti'],['Hentikan nota suara','Henti nota suara'],['Hentikan dan kembali ke mula','Henti dan kembali ke mula'],['Audio dihentikan','Audio berhenti'],
 ['Nyahsenyap audio','Buka bunyi'],['Nyahpilih semua','Batalkan semua pilihan'],['Kedudukan main balik','Pilih bahagian rakaman'],['Kelantangan audio','Kuat bunyi'],['Palet warna','Pilihan warna'],['Pratonton','Lihat dulu'],['Kapsyen','Pesanan tambahan'],['Swafoto','Selfie'],['Pemasa','Kira detik'],['Susun atur','Susunan gambar']
 ])('simplifies %s', (source,result)=>{setLang('ms');expect(t(source)).toBe(result);});
 it('retains every interpolation placeholder and the existing English translation',()=>{
  const placeholders=(s:string)=>[...s.matchAll(/\{[^{}]+\}/g)].map(m=>m[0]).sort();
  for(const[source,result]of Object.entries(MS)){
   expect(placeholders(result),source).toEqual(placeholders(source));
   setLang('en');expect(t(source),source).toBe((EN as Record<string,string>)[source]||source);
  }
 });
 it('never rewrites guest content or native-script names inserted into interface text',()=>{
  setLang('ms');const names='Pratonton Palet Kapsyen 林 தமிழ்';
  expect(t('Terima kasih kerana meraikan kami. Semua kenangan telah diserahkan kepada {names}.',{names})).toContain(names);
  expect(t('Unknown key: {value}',{value:names})).toBe(`Unknown key: ${names}`);expect(t('constructor')).toBe('constructor');
 });
 it('keeps printed receipts and unknown/payment copy intact',()=>{
  setLang('ms');for(const text of ['RESIT KENANGAN','SIMPAN RESIT INI','Resit kedai dengan senarai majlis, nama dan tarikh','Resit bayaran RM79'])expect(t(text)).toBe(text);
 });
 it('preserves uncertainty, receipt privacy and local-only storage meaning',()=>{
  setLang('ms');expect(t('Belum disahkan diterima. Kiriman ini tidak dianggap telah diterbitkan.')).toBe('Kiriman belum disahkan diterima dan belum boleh dianggap dipaparkan kepada tetamu.');
  expect(t('Resit: untuk pengantin sahaja')).toContain('untuk pengantin sahaja');
  expect(t('Kiriman demo hanya disimpan dalam pelayar pada peranti ini. Tiada kiriman dihantar ke pelayan atau peranti lain.')).toContain('Kiriman tidak dihantar ke pelayan');
 });
});
