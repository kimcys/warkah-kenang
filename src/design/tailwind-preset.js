/**
 * Warkah UI — Tailwind preset (Stage 11 handoff, v2)
 * Scope: marketing, account, couple dashboard, staff AND guest pages
 * (join, event home, camera, strip editor, review, results, gallery, viewer, quiz, venue screen).
 * Adapted from the supplied Stage 11 preset: ESM, opt-in font/action tokens and
 * Warkah's existing reduced-motion attribute. No global focus or reset plugin.
 * Component styles: src/styles/guest-components.css. No prototype state/runtime is imported.
 */
export default {
  theme: {
    screens: { md: '768px', lg: '1024px', xl: '1280px' }, // phone < 768 · tablet 768–1023 (rail → tabs) · desktop ≥ 1024
    extend: {
      colors: {
        paper: '#FBF7F0',        // page background
        sheet: '#FFFDF9',        // inputs, menus, dialogs, cards
        cream: '#F5EDE0',        // selected rail item, sunken areas
        line: { DEFAULT: '#E6DACB', gold: '#CDB88A', control: '#8F7B68' }, // control = input borders (3.6:1)
        ink: { DEFAULT: '#2B1B18', 2: '#5C4A3E', 3: '#6E5A4A' },            // 15.4 / 7.9 / 6.1 : 1 on paper
        maroon: { DEFAULT: 'var(--wk-action, #6B2119)', press: 'var(--wk-action-press, #561A14)', tint: 'var(--wk-action-tint, #F3E4DF)' },   // primary actions, links, active nav
        gold: { DEFAULT: 'var(--wk-accent, #B98A3E)', ink: '#7A5A1E' },                        // gold = decorative only (2.9:1); gold-ink for text
        staff: { bar: '#2B1B18', sub: '#3A2723', text: '#E0C9A0' },
        // guest camera surround (dark only around live media; theme paper stays cream)
        camera: { DEFAULT: '#1E1412', 2: '#2B1F1C', line: '#4A3A35', text: '#CDBFB2' },
        // memory-card frames (presentation only; already-framed legacy stills are never re-framed)
        frame: { polaroid: '#FFFFFF', minimal: '#FFFFFF', botanical: '#E3EAD7', maroon: '#6B2119', songket: '#6B2119' },
        paper2: { sage: '#CBD5BF' }, // sample strip paper; real papers come from the event's enabled list
        status: {
          ok: '#3F4A1E', 'ok-bg': '#EAEEDB',          // published, saved, active
          wait: '#7A4E0E', 'wait-bg': '#F7E9CF',      // pending, unsaved, ending soon
          bad: '#8A2A1C', 'bad-bg': '#F6E4DE',        // failed, destructive
          info: '#2F4A6B', 'info-bg': '#E4EBF2',      // private, demo, upgrade available
          muted: '#5C4A3E', 'muted-bg': '#EFE7DC',    // hidden, rejected, closed, no upgrades
        },
      },
      fontFamily: {
        sans: ['var(--wk-font-sans)'],
        serif: ['var(--wk-font-serif)'],
      },
      // rem-based so browser zoom and Warkah's existing A+ control (125%) scale text
      fontSize: {
        'display-xl': ['4rem', { lineHeight: '4.25rem', fontWeight: '600' }],   // phone: 2.75rem / 3rem
        display: ['2.75rem', { lineHeight: '3.25rem', fontWeight: '600' }],     // phone: 2.125rem / 2.5rem
        title: ['2rem', { lineHeight: '2.5rem', fontWeight: '600' }],           // phone: 1.75rem / 2.125rem
        heading: ['1.25rem', { lineHeight: '1.75rem', fontWeight: '600' }],
        label: ['1rem', { lineHeight: '1.5rem', fontWeight: '600' }],
        body: ['1rem', { lineHeight: '1.625rem' }],
        support: ['0.875rem', { lineHeight: '1.375rem' }],
        caption: ['0.8125rem', { lineHeight: '1.25rem', fontWeight: '600' }],   // smallest allowed
      },
      aspectRatio: { memory: '4 / 5', tv: '16 / 9' },
      zIndex: { viewer: '40', dialog: '70', toast: '80' },
      spacing: { 18: '4.5rem', 62: '15.5rem' }, // 4 px base scale is Tailwind's default; rail = 248 px (w-62)
      maxWidth: { content: '60rem', form: '40rem' },
      minHeight: { target: '2.75rem', control: '3rem', row: '3.5rem' }, // 44 min · 48 buttons/inputs · 56 setting rows
      borderRadius: { control: '10px', card: '12px', overlay: '16px', print: '2px' },
      boxShadow: {
        raised: '0 8px 24px -16px rgba(43,27,24,.35)',
        overlay: '0 24px 60px -16px rgba(43,27,24,.45)',
      },
      transitionDuration: { quick: '120ms', standard: '200ms', slow: '280ms' },
      transitionTimingFunction: { warkah: 'cubic-bezier(.2,.7,.2,1)' },
      outlineOffset: { focus: '3px' },
    },
  },
  plugins: [
    function ({ addVariant }) {
      // Use the existing preference attribute. No second .rm/storage setting.
      addVariant('rm', ['html[data-reduce-motion] &', '@media (prefers-reduced-motion: reduce)']);
    },
  ],
};
