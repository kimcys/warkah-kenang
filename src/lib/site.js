import BUSINESS from "../../shared/business.json";

// Public-site facts. No WhatsApp or phone contact for now (owner, 22 Dec 2026): every "contact us" opens an e-mail to Warkah with the message written.
export const mailLink = (message, subject = "Warkah Kenang") => `mailto:${BUSINESS.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message)}`;

/** The public home and pricing pages only exist where the new API does (the couple's sign-up lives there). */
export const marketingOn = Boolean(import.meta.env.VITE_API);

/** Sets the browser title and the description shown in search results and link previews. */
export function setPageMeta(title, description) {
  document.title = title;
  for (const [sel, attr, value] of [['meta[name="description"]', "content", description], ['meta[property="og:title"]', "content", title], ['meta[property="og:description"]', "content", description]]) {
    document.querySelector(sel)?.setAttribute(attr, value);
  }
}
