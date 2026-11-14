// Page-session navigation only: never authorizes access, fetches media or starts a retry.
import { demoContextKey } from './demo-context.js';
const visits = new Map(), hubs = new Map(), callers = new Map();
export const guestVisit = (slug, demoVariant) => {
  const key = demoContextKey(slug, demoVariant);
  if (!visits.has(key)) visits.set(key, { welcomed:false, pages:new Map(), comments:new Map(), quiz:null });
  return visits.get(key);
};
export function rememberHub(eventSlug, hubSlug) { if (/^[a-z0-9][a-z0-9-]{1,40}$/.test(hubSlug)) hubs.set(eventSlug,hubSlug); }
export const changeEventPath = slug => hubs.has(slug) ? `/w/${hubs.get(slug)}` : '/join';
export function sameEventPath(path,slug) {
  try { const u=new URL(path,'https://local.invalid');return u.origin==='https://local.invalid'&&u.pathname.split('/').filter(Boolean)[0]===slug&&['','wall','create','quiz'].includes(u.pathname.split('/').filter(Boolean)[1]||'')&&u.pathname.split('/').filter(Boolean).length<=2?`${u.pathname}${u.search}${u.hash}`:null; } catch { return null; }
}
export function guestDestination(slug,screen,from) {
  const target=`/${slug}/${screen}`,safe=sameEventPath(from,slug)||`/${slug}`;if(safe.split(/[?#]/)[0]!==target)callers.set(`${demoContextKey(slug)}:${screen}`,safe);return target;
}
export const guestReturn = (slug,screen) => callers.get(`${demoContextKey(slug)}:${screen}`)||`/${slug}`;
export const publicMemories = list => list.filter(m=>!m.private&&!m.waiting&&(!m.status||m.status==='approved'));
export function saveGuestPage(slug,screen,state,demoVariant) { guestVisit(slug,demoVariant).pages.set(screen,structuredClone(state)); }
export const readGuestPage = (slug,screen,demoVariant) => guestVisit(slug,demoVariant).pages.get(screen)||null;
