import { h } from './dom.js';
import { getLang } from './i18n.js';
import { sitePhoto } from './site-photos.js';
import { celebrationStyleState } from './marketing-cultures.js';
import { marketingCard, marketingSampleEvent } from './marketing-experience.js';
import { openMemoryViewer } from './memory-viewer.js';
import { mountCulturalShowcase } from './cultural-showcase/index.js';

export const SHOWCASE_PHOTO_SLOTS = ['hands-stage', 'park-sitting', 'bw-steps', 'sofa-kiss', 'pelamin-wide', 'standing'];

export function weddingPhotography({ state = celebrationStyleState } = {}) {
  const root = h('section', { id: 'weddings', class: 'wk-ui wcs-root', 'data-sec': 'weddings', 'data-showcase': '' });
  const photos = SHOWCASE_PHOTO_SLOTS.map(slot => {
    const photo = sitePhoto(slot);
    return photo && { ...photo, slot, id: `editorial-${slot}`, type: 'photo', sample: true,
      frame: 'polaroid', mediaUrl: photo.src, name: 'Aiman & Alyana', message: '' };
  }).filter(Boolean);
  const component = mountCulturalShowcase(root, { lang: getLang(), state, photos,
    idPrefix: `wcs-${crypto.randomUUID()}`,
    openPhoto: (start, onChange, onClose) => openMemoryViewer({ list: photos, start, sample: true,
      event: marketingSampleEvent(), renderCard: memory => marketingCard(memory, { viewer: true }),
      onChange: (_, index) => onChange(index), onClose }) });
  return { el: root, cleanup: () => component.destroy() };
}
