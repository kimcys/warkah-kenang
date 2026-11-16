import { describe, expect, it } from 'vitest';
import { demoSamples, demoSeedChanges, DEMO_PHOTOS } from '../../src/lib/demo-samples.js';
import { DEFAULT_DEMO_VARIANT, demoVariantOf, matchesDemoVariant, demoContextKey, demoPath } from '../../src/lib/demo-context.js';
import { createOutbox } from '../../src/lib/outbox.js';
import { rememberMine, readMine } from '../../src/lib/mine.js';
import { captureSession } from '../../src/lib/capture-session.js';
import { newSubmissionCopy } from '../../src/lib/submission-contract.js';

describe('demo catalog and existing records', () => {
  it('uses the 24 actual per-pack filenames, distinct stable IDs and deterministic dates', () => {
    const samples = demoSamples(12345678);
    expect(samples).toHaveLength(26);
    expect(new Set(samples.map(m => m.id)).size).toBe(26);
    expect(demoSamples(12345678)).toEqual(samples);
    for (const [demoVariant, files] of Object.entries(DEMO_PHOTOS)) {
      const photos = samples.filter(m => m.demoVariant === demoVariant && m.type === 'photo');
      expect(photos.map(m => 'mediaUrl' in m ? m.mediaUrl : null)).toEqual(files.map(file => `/demo-media/malay/${demoVariant}/${file}.webp`));
    }
    expect(DEMO_PHOTOS['suit-dress']).not.toContain('venue-1');
  });
  it('repairs all five known missing Suit assets in place, preserving interactions and edited/native captions', () => {
    const replacements: Record<string, string> = { decor: 'details', 'venue-1': 'outdoor-1', 'venue-2': 'outdoor-2', 'reception-1': 'couple-4', 'reception-2': 'couple-5' };
    const old = Object.keys(replacements).map(file => ({ slug: 'demo', sample: true, variant: 'suit-dress', id: `demo-sample-suit-dress-${file}`, type: 'photo', name: '林 தமிழ்', message: 'Native caption 敬茶', comments: [{ id: 'comment', text: 'Keep me' }], reactions: { '❤️': 4 }, status: 'rejected', createdAt: 1, mediaUrl: `/demo-media/malay/suit-dress/${file}.webp` }));
    const writes: any[] = demoSeedChanges(old, 10000);
    for (const [index, file] of Object.keys(replacements).entries()) {
      const fixed = writes.find(m => m.id === old[index].id)!;
      const { variant, ...preserved } = old[index];
      expect(fixed).toMatchObject({ ...preserved, demoVariant: 'suit-dress', mediaUrl: `/demo-media/malay/suit-dress/${replacements[file]}.webp` });
      expect(fixed).not.toHaveProperty('variant');
      expect(writes.find(m => m.id === `demo-sample-suit-dress-${replacements[file]}`)).toBeUndefined();
    }
    expect(old[0].variant).toBe('suit-dress');
  });
  it('does not rewrite personal or real-event records, or overwrite an existing seed edit', () => {
    const personal = { id: 'guest', slug: 'demo', message: 'Native 林', demoVariant: 'suit-dress' };
    const real = { id: 'demo-sample-real', slug: 'real-event', sample: true, message: 'Keep real data' };
    const sample = { ...demoSamples(1)[0], message: 'Edited caption', reactions: { '❤️': 2 } };
    const writes: any[] = demoSeedChanges([personal, real, sample]);
    expect(writes.some(m => m.id === personal.id || m.id === real.id)).toBe(false);
    expect(writes.find(m => m.id === sample.id)).toMatchObject({ message: 'Edited caption', reactions: { '❤️': 2 } });
  });
  it('supports existing v1/v2 records and assigns unassigned content to the original collection only', () => {
    expect(demoVariantOf({ variant: 'suit-dress' })).toBe('suit-dress');
    expect(demoVariantOf({ id: 'demo-sample-suit-wish-v2' })).toBe('suit-dress');
    expect(demoVariantOf({ id: 'demo-sample-suit-dress-hero' })).toBe('suit-dress');
    expect(demoVariantOf({ memory: { message: 'old queued wish' } })).toBe(DEFAULT_DEMO_VARIANT);
    expect(matchesDemoVariant({ id: 'demo-sample-cake-v1' }, 'chinese')).toBe(false);
    expect(matchesDemoVariant({ name: 'Legacy guest' }, DEFAULT_DEMO_VARIANT)).toBe(true);
  });
  it('does not resurrect locally removed samples when upgrading an already initialized v2 catalog', () => {
    const existing = demoSamples(1).slice(1);
    const writes: any[] = demoSeedChanges(existing, 2, { previousCatalog: true });
    expect(writes).toHaveLength(25);
    expect(writes.some(m => m.id === demoSamples(1)[0].id)).toBe(false);
  });
});

describe('demo navigation and local identity', () => {
  it('preserves flags, fragments and explicit pack changes without modifying real-event or external links', () => {
    expect(demoPath('/demo/create?recovery=1#receipt', 'suit-dress')).toBe('/demo/create?recovery=1&event=suit-dress#receipt');
    expect(demoPath('/demo?event=baju-melayu-dress&welcome', 'suit-dress')).toBe('/demo?event=suit-dress&welcome='); // a retired pack in a link is replaced by the current one
    expect(demoPath('/demo?event=__proto__', 'suit-dress')).toBe('/demo?event=suit-dress');
    expect(demoPath('/real-event/create', 'suit-dress')).toBe('/real-event/create');
    expect(demoPath('https://outside.example/demo', 'suit-dress')).toBe('https://outside.example/demo');
  });
  it('keeps per-mode/auxiliary capture state separate for demo packs, with unchanged real-event keys', () => {
    const a = captureSession(demoContextKey('demo', 'baju-melayu-dress'), { message: 'Baju caption' });
    const b = captureSession(demoContextKey('demo', 'suit-dress'), { message: 'Suit caption' });
    expect(a).not.toBe(b);
    a.state.message = 'New Baju caption';
    expect(b.state.message).toBe('Suit caption');
    expect(captureSession(demoContextKey('demo', 'baju-melayu-dress'), {})).toBe(a);
    expect(demoContextKey('actual-event', 'indian')).toBe('actual-event');
  });
  it('filters personal receipts without losing another pack when saving a new receipt', () => {
    const data = new Map<string, string>();
    const storage = { getItem: (key: string) => data.get(key) || null, setItem: (key: string, value: string) => data.set(key, value) };
    rememberMine(storage, 'demo', { id: 'legacy', message: 'Original' }, 1000);
    rememberMine(storage, 'demo', { id: 'suit', demoVariant: 'suit-dress', message: 'Native 林' }, 1000);
    rememberMine(storage, 'demo', { id: 'retired', demoVariant: 'baju-melayu-dress', message: 'From a retired pack' }, 1000);
    // There is one pack now, so a receipt with no pack recorded belongs to it; a receipt from a retired pack stays kept but apart.
    expect(readMine(storage, 'demo', 1001, 'suit-dress').map((m: any) => m.id).sort()).toEqual(['legacy', 'suit']);
    expect(readMine(storage, 'demo', 1001, DEFAULT_DEMO_VARIANT).map((m: any) => m.id).sort()).toEqual(['legacy', 'suit']);
    expect(readMine(storage, 'demo', 1001, 'baju-melayu-dress').map((m: any) => m.id)).toEqual(['retired']);
    expect(readMine(storage, 'demo', 1001, 'no-such-pack')).toEqual([]);
    expect(JSON.parse(data.get('kenang-mine-demo')!)).toHaveLength(3);
  });
  it('preserves demo context, consent, captions and setup identity through intentional new copies', () => {
    const source = { clientId: 'old', slug: 'demo', setupTest: true, memory: { demoVariant: 'suit-dress', type: 'photo', message: 'Original caption', consent: { version: 'v1' } }, blob: new Blob(['file']) };
    const copy = newSubmissionCopy(source);
    expect(copy.clientId).not.toBe(source.clientId);
    expect(copy.memory.demoVariant).toBe('suit-dress');
    expect(copy.memory.consent).toEqual(source.memory.consent);
    expect(copy.setupTest).toBe(true);
    expect(copy.blob).toBe(source.blob);
  });
  it('flushes only the selected context, retaining the original snapshot across selector changes and overlap', async () => {
    const rows = new Map<string, any>();
    const box = createOutbox({ put: async (e: any) => { rows.set(e.clientId, e); }, all: async () => [...rows.values()], remove: async (id: string) => { rows.delete(id); } });
    const entry = (clientId: string, demoVariant?: string) => ({ clientId, slug: 'demo', createdAt: Date.now(), setupTest: true, memory: { demoVariant, type: 'message', name: 'Guest', message: 'Native 林', consent: { version: 'v1' } } });
    await box.add(entry('old', 'baju-melayu-dress')); // queued under a pack that has since been retired: it must never be sent as the current one
    await box.add(entry('suit', 'suit-dress'));
    const calls: any[] = [];
    const send = async (e: any) => { calls.push(e); return { id: e.clientId, status: 'approved', local: true }; };
    const selected = 'suit-dress';
    await box.flush('demo', send, { accept: e => matchesDemoVariant(e, selected) });
    expect(calls.map(e => e.clientId)).toEqual(['suit']);
    expect(rows.get('old').receipt).toBeUndefined();
    expect(rows.get('suit').memory.demoVariant).toBe('suit-dress');
    expect(rows.get('suit').setupTest).toBe(true);
    await box.flush('demo', send, { accept: e => matchesDemoVariant(e, selected) });
    expect(calls).toHaveLength(1);
  });
});
