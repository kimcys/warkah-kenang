import { SHOWCASE } from './states.js';

// Presentation state only. Invalid/legacy values never leak into artwork paths.
export function normalizedShowcaseState(value = {}, photoCount = 0) {
  const culture = SHOWCASE.cultures.includes(value?.culture) ? value.culture : 'malay';
  const events = Object.fromEntries(SHOWCASE.cultures.map(id => [id,
    SHOWCASE.events[id].includes(value?.events?.[id]) ? value.events[id] : SHOWCASE.defaultEvent[id]]));
  const photo = Number.isInteger(value?.photo) && photoCount > 0 ? ((value.photo % photoCount) + photoCount) % photoCount : 0;
  return { culture, events, photo, entered: value?.entered === true };
}
