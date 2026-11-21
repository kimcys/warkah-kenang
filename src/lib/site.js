import BUSINESS from "../../shared/business.json";

// Public-site facts. The WhatsApp number is already shown to every couple on the upgrade page; the server holds the same value (CONTACT_WHATSAPP).
export const WHATSAPP = BUSINESS.whatsapp;
export const phoneLabel = BUSINESS.phoneLabel;
export const whatsappLink = (message) => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(message)}`;

/** The public home and pricing pages only exist where the new API does (the couple's sign-up lives there). */
export const marketingOn = Boolean(import.meta.env.VITE_API);

/** Sets the browser title and the description shown in search results and link previews. */
export function setPageMeta(title, description) {
  document.title = title;
  for (const [sel, attr, value] of [['meta[name="description"]', "content", description], ['meta[property="og:title"]', "content", title], ['meta[property="og:description"]', "content", description]]) {
    document.querySelector(sel)?.setAttribute(attr, value);
  }
}
