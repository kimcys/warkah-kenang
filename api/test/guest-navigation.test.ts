import {describe,it,expect} from 'vitest';
import {guestVisit,guestDestination,guestReturn,sameEventPath,rememberHub,changeEventPath,saveGuestPage,readGuestPage,publicMemories} from '../../src/lib/guest-navigation.js';
describe('guest navigation is event scoped and never authorizes publication',()=>{
 it('keeps welcomes, comment drafts and page positions independent',()=>{
  guestVisit('g-a').welcomed=true;guestVisit('g-a').comments.set('one',{text:'林 தமிழ்'});
  const state={y:680,filter:'voice',opened:'one'};saveGuestPage('g-a','wall',state);state.y=0;
  expect(readGuestPage('g-a','wall')).toEqual({y:680,filter:'voice',opened:'one'});
  expect(readGuestPage('g-b','wall')).toBeNull();expect(guestVisit('g-b').welcomed).toBe(false);expect(guestVisit('g-b').comments.size).toBe(0);
 });
 it('quiz and device recovery return to their event caller',()=>{
  expect(guestDestination('g-c','quiz','/g-c/wall?filter=photo')).toBe('/g-c/quiz');
  expect(guestReturn('g-c','quiz')).toBe('/g-c/wall?filter=photo');
  guestDestination('g-c','quiz','/g-c/quiz');expect(guestReturn('g-c','quiz')).toBe('/g-c/wall?filter=photo');
  guestDestination('g-c','create','/another/wall');expect(guestReturn('g-c','create')).toBe('/g-c');
  expect(guestReturn('g-d','quiz')).toBe('/g-d');
 });
 it.each(['https://evil.test/g-c','//evil.test/g-c','/g-c/admin','/g-c/slideshow','/g-c/wall/extra','/app','javascript:alert(1)'])('refuses unsafe or owner return %s',path=>expect(sameEventPath(path,'g-c')).toBeNull());
 it('only links to a known wedding picker after selecting its actual event',()=>{
  expect(changeEventPath('g-e')).toBe('/join');rememberHub('g-e','wedding-one');expect(changeEventPath('g-e')).toBe('/w/wedding-one');expect(changeEventPath('g-f')).toBe('/join');rememberHub('g-e','../../other');expect(changeEventPath('g-e')).toBe('/w/wedding-one');
 });
 it('public UI excludes private, waiting, pending and rejected even in a malformed adapter list',()=>{
  const rows=[{id:'a',status:'approved'},{id:'b',status:'pending'},{id:'c',status:'rejected'},{id:'d',status:'approved',private:true},{id:'e',waiting:true},{id:'legacy'}];
  expect(publicMemories(rows).map((m:any)=>m.id)).toEqual(['a','legacy']);expect(rows).toHaveLength(6);
 });
});
