import { describe, it, expect } from 'vitest';
import { ownerPaymentState } from '../../src/lib/owner-payment.js';
import { setLang } from '../../src/lib/i18n.js';
const wedding = { id:'wedding-one', entitlement:{package:'preview'} };
const offer = {package:'foto',amountSen:7900};
describe('owner payment wayfinding',()=>{
 it('treats free access as valid and takes its price from the authorized offer',()=>{
  const s=ownerPaymentState(wedding,{offers:[offer]});
  expect(s).toMatchObject({state:'free',href:'/app/upgrade/wedding-one',action:'Aktifkan Premium · RM79'});
  expect(s.detail).toContain('terus guna Percuma');expect(s.title).not.toMatch(/hutang|tertunggak|wajib/i);
  expect(ownerPaymentState(wedding,{offers:[{...offer,amountSen:8000}]}).action).toContain('RM80');
 });
 it('does not invent a price or a payment failure when billing cannot load',()=>{
  const s=ownerPaymentState(wedding,null);expect(s.state).toBe('free');expect(s.action).not.toMatch(/RM/);
  expect(ownerPaymentState({id:'missing'},null).state).toBe('unknown');
  expect(ownerPaymentState({id:'unknown',entitlement:{package:'invented'}},null).state).toBe('unknown');
 });
 it('uses a pending order to check status instead of creating another checkout',()=>{
  const s=ownerPaymentState(wedding,{pendingPayment:{id:'order-one',weddingId:wedding.id,status:'pending'},offers:[offer]});
  expect(s).toMatchObject({state:'pending',href:'/app/billing/success?order=order-one',action:'Semak status bayaran'});
  expect(s.detail).toContain('sebelum membuat bayaran lagi');
 });
 it('never labels activated or historical paid access as unpaid, even with an old pending order',()=>{
  for(const pkg of ['foto','penuh'])expect(ownerPaymentState(wedding,{entitlement:{package:pkg},pendingPayment:{id:'stale',status:'pending'}}).state).toBe('active');
 });
 it('shows failure without claiming the user was not charged, and isolates wedding identities',()=>{
  expect(ownerPaymentState(wedding,{orders:[{status:'failed',weddingId:wedding.id}]}).state).toBe('failed');
  expect(ownerPaymentState(wedding,{pendingPayment:{id:'other',status:'pending',weddingId:'other'},orders:[{status:'failed',weddingId:'other'}]}).state).toBe('free');
  expect(ownerPaymentState(wedding,{orders:[{status:'paid'}]}).state).toBe('free'); // payment alone cannot override the entitlement
 });
 it('translates at render time and keeps user/event identifiers unchanged',()=>{
  try{setLang('en');const s=ownerPaymentState(wedding,{offers:[offer]});expect(s.title).toBe('Free plan · Premium not active');expect(s.action).toBe('Activate Premium · RM79');expect(s.href).toContain('wedding-one');}
  finally{setLang('ms');}
 });
});
