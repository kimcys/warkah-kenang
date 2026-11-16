// The cover a guest page shows when the host has no photo of their own: a panel drawn in the event's own colours (rings on an ink-to-accent
// wash), never a stock picture of someone else. Used by the guest page and by the home page's example of it.

/** The drawn cover for a theme, as an image address (an inline SVG). */
export function drawnCover(theme = {}) {
  const ink = /^#[0-9a-f]{3,8}$/i.test(theme.ink || "") ? theme.ink : "#6B2119", acc = /^#[0-9a-f]{3,8}$/i.test(theme.accent || "") ? theme.accent : "#B98A3E";
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 1200" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${ink}"/><stop offset="1" stop-color="${acc}" stop-opacity=".92"/></linearGradient><radialGradient id="r" cx=".3" cy=".22" r=".75"><stop offset="0" stop-color="#fff" stop-opacity=".24"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs><rect width="900" height="1200" fill="url(#g)"/><rect width="900" height="1200" fill="url(#r)"/><g fill="none" stroke="#fff" stroke-opacity=".2" stroke-width="2"><circle cx="450" cy="520" r="200"/><circle cx="450" cy="520" r="250"/><circle cx="450" cy="520" r="300"/><circle cx="450" cy="520" r="350"/></g></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
