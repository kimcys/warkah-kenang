import { h, icon } from "./dom.js";
import { t } from "./i18n.js";
import { outbox, isExpired } from "./outbox.js";
import { uploadError } from "./guest-errors.js";
import { confirmDialog } from "./confirm.js";
import { currentDemoVariant, matchesDemoVariant } from "./demo-context.js";

export function receiptState(receipt) {
  if (!receipt?.id || !["approved","pending","rejected"].includes(receipt.status)) return "unknown";
  if (receipt.local) return "local";
  if (receipt.private) return "private";
  if (receipt.eventClosed) return "closed";
  return receipt.status === "approved" ? "published" : receipt.status === "pending" ? "pending" : receipt.status === "rejected" ? "hidden" : "unknown";
}
const labels = { closed: "Dihantar · tempoh dinding telah tamat", local: "Demo sahaja · disimpan pada pelayar ini", private: "Dihantar · untuk pengantin sahaja", published: "Dihantar · kini di dinding kenangan", pending: "Dihantar · akan dipaparkan selepas diluluskan pengantin", hidden: "Dihantar · tidak dipaparkan di dinding", unknown: "Belum disahkan diterima" };
// A demo (local) receipt is labelled like a real one; receiptState still tells them apart for the code that needs to.
export const receiptLabel = (receipt) => labels[receiptState(receipt?.local ? { ...receipt, local: false } : receipt)];

export function recoveryLink({ slug, go, demoVariant = currentDemoVariant() }) {
  const root = h("div", { class: "upload-recovery-link", hidden: true });
  if (slug === "demo") return root; // the demo looks like a real event: no device-receipts shortcut
  outbox().read(slug).then(({ entries }) => {
    entries = entries.filter(entry => (slug !== 'demo' || matchesDemoVariant(entry, demoVariant)) && !entry.receipt);
    if (!entries.length) return;
    root.hidden = false;
    root.append(h("a", { href: `/${slug}/create?recovery=1`, onclick: (e) => { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); go(`/${slug}/create?recovery=1`); } }, t("Kiriman pada peranti ini · {n}", { n: entries.length })));
  });
  return root;
}

/** Always leaves export and discard separate: requesting a download does not prove a saved file. */
export function recoveryPanel({ slug, retry, mount, supported = true, unavailable = "", showEmpty = true, pendingOnly = false, box = outbox(), onCopy, event = {}, demoVariant = event.demoVariant || currentDemoVariant() }) {
  const root = h("section", { class: "upload-recovery wk-ui wk-recovery-panel", "aria-label": t("Kiriman pada peranti ini") });
  let generation = 0, disposed = false, interacted = false, error = "";
  const urls = [], cards = [];
  const release = () => { cards.splice(0).forEach(card=>card.dispose());urls.splice(0).forEach((url) => URL.revokeObjectURL(url)); };
  const download = (blob, filename) => {
    const url = URL.createObjectURL(blob), a = h("a", { href: url, download: filename });
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000);
  };
  const paint = async () => {
    const current = ++generation;
    const { entries: savedEntries, error: storageError } = await box.read(slug);
    const entries = savedEntries.filter(entry => (slug !== 'demo' || matchesDemoVariant(entry, demoVariant)) && (!pendingOnly || !(entry.receipt || box.receipt?.(entry.clientId, slug))));
    if (disposed || current !== generation) return;
    root.hidden = !showEmpty && !entries.length && !storageError && !error && !interacted;
    const focusId = root.contains(document.activeElement) ? document.activeElement?.dataset.recoveryFocus : null;
    release();
    root.replaceChildren(h("header", { class: "recovery-head" }, h("span", { class: "recovery-badge", "aria-hidden": "true" }, icon("clock")),
      h("div", {}, h("p", { class: "recovery-eyebrow" }, t("Menunggu dihantar")), h("h2", { tabindex: "-1" }, t("Kiriman pada peranti ini")))),h("p",{class:"recovery-lead"},t("Cubaan semula berhenti selepas 24 jam. Fail tersimpan tidak dipadam secara automatik.")),
      h("details",{class:"recovery-how"},h("summary",{},t("Cara pemulihan berfungsi")),h("p", {}, t("Cubaan semula automatik berjalan apabila halaman hantar majlis ini terbuka dan talian pulih, dengan semakan setiap 20 saat. Had masa cubaan semula ialah 24 jam. Selepas itu, salinan kekal sehingga anda membuangnya atau storan pelayar dipadam.")),
      h("p", {}, t(slug === "demo" ? "Kiriman demo hanya disimpan dalam pelayar pada peranti ini. Tiada kiriman dihantar ke pelayan atau peranti lain." : "Kiriman yang belum disahkan mungkin sudah diterima pelayan. Cubaan semula menggunakan ID yang sama; membuka dinding sahaja tidak menjalankan cubaan semula."))));
    if (!supported) root.append(h("p", {}, unavailable || t("Majlis lama ini tidak menyokong pemulihan resit yang selamat. Cubaan semula automatik dihentikan; semak dengan pengantin sebelum menghantar kiriman baharu.")));
    if (storageError || error) root.append(h("p", { role: "alert", class: "recovery-error" }, error || t("Storan pelayar tidak tersedia atau penuh. Kiriman baharu mungkin tidak dapat dipulihkan selepas halaman ditutup.")));
    if (!entries.length) root.append(h("p", {}, t("Tiada kiriman tersimpan untuk majlis ini pada peranti ini.")));
    for (const saved of entries) {
      const localReceipt=box.receipt?.(saved.clientId,slug);const entry=localReceipt&&!saved.receipt?{...saved,receipt:localReceipt}:saved;
      const busy = box.busy(entry.clientId,slug);
      const expired = !entry.receipt && isExpired(entry);
      const failure = uploadError({ code: entry.errorCode, status: entry.errorStatus });
      const state = entry.receipt ? receiptState(entry.receipt) : busy ? "uploading" : expired ? "expired" : entry.blocked ? "blocked" : "queued";
      const label = entry.receipt ? t(receiptLabel(entry.receipt)) : busy ? t("Menghantar…") : expired ? t("Tempoh cubaan semula tamat") : entry.blocked ? t(supported ? "Gagal dihantar · perlu tindakan anda" : "Perlu tindakan anda") : t("Menunggu pada peranti ini");
      const chip = state === "published" ? "wk-chip-ok" : state === "blocked" || state === "expired" ? "wk-chip-bad" : state === "uploading" || state === "queued" || state === "pending" ? "wk-chip-wait" : "wk-chip-info";
      let mediaUrl="";if(entry.blob&&entry.blob.type?.startsWith("image/")){mediaUrl=URL.createObjectURL(entry.blob);urls.push(mediaUrl);}
      const kind = entry.memory.type === "message" ? "pen" : entry.memory.type === "voice" ? "voice" : entry.memory.type === "video" ? "video" : entry.memory.type === "boomerang" ? "boomerang" : "photo";
      const thumb = h("span", { class: `recovery-thumb${mediaUrl ? " has-img" : ""}`, "aria-hidden": "true" }, mediaUrl ? h("img", { src: mediaUrl, alt: "" }) : icon(kind));
      const note = entry.receipt ? t("Status ini ialah resit sewaktu kiriman diterima. Pengantin boleh mengubah keterlihatan selepas itu.")
        : expired ? t("Cubaan semula telah dihentikan. Simpan salinan jika perlu; kiriman ini tidak dipadam secara automatik.")
        : entry.blocked ? t(failure.text) : t("Belum disahkan diterima. Kiriman ini tidak dianggap telah diterbitkan.");
      const excerpt = entry.memory.type === "message" && entry.memory.message ? h("p", { class: "recovery-excerpt" }, `“${entry.memory.message}”`) : null;
      const article = h("article", { class: "recovery-item", "data-client-id": entry.clientId, "data-state": state },
        h("div", { class: "recovery-row" }, thumb, h("div", { class: "recovery-info" },
          h("h3", {}, entry.memory.name || t("Tetamu")),
          h("p", { class: `recovery-status wk-chip ${chip}`, role: "status" }, label),
          excerpt)),
        h("p", { class: "recovery-note" }, note));
      if(localReceipt&&!saved.receipt)article.append(h("p",{class:"recovery-note",role:"status"},t("Resit disahkan dalam lawatan ini tetapi belum disimpan pada peranti. Muat turun salinan jika diperlukan.")));
      const actions = h("div", { class: "recovery-actions" }), more = h("div", { class: "recovery-more" });
      if (!entry.receipt && !expired && !entry.blocked && supported) actions.append(h("button", { type: "button", class: "btn primary slim", disabled: busy || entry.retryAt > Date.now(), "data-recovery-focus": `retry-${entry.clientId}`, onclick: async () => { try{await retry(entry);}catch{error=t("Kiriman belum disahkan");}finally{if(!disposed)paint();} } }, icon("send"), t("Cuba hantar semula")));
      if (!entry.receipt && entry.retryAt > Date.now() && !entry.blocked && !expired) article.append(h("p", { class: "recovery-note" }, t("Sila tunggu sebentar sebelum cubaan seterusnya. Kiriman anda masih disimpan.")));
      if(onCopy)actions.append(h("button",{type:"button",class:"btn light slim",disabled:busy||(entry.memory.type!=="message"&&!entry.blob),onclick:()=>onCopy(entry)},icon("copy"),t("Ubah sebagai kenangan baharu")));
      if (entry.blob) more.append(h("button", { type: "button", class: "recovery-link", onclick: () => {
        const ext = ({ "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "video/mp4": "mp4", "audio/mp4": "m4a", "audio/ogg": "ogg", "audio/webm": "webm", "video/webm": "webm" })[entry.blob.type.split(";")[0]] || "bin";
        download(entry.blob, `kenangan.${ext}`);
      } }, icon("download"), t("Muat turun salinan fail")));
      more.append(h("button", { type: "button", class: "recovery-link", onclick: () => download(new Blob([JSON.stringify({ name: entry.memory.name, message: entry.memory.message, captions: entry.memory.captions || "" }, null, 2)], { type: "text/plain" }), "kenangan.txt") }, icon("download"), t("Muat turun teks")),
        h("button", { type: "button", class: "recovery-link danger", disabled: busy, "data-recovery-focus": `discard-${entry.clientId}`, onclick: async () => {
          if (!await confirmDialog({ title: t("Buang salinan pada peranti ini?"), text: t(slug === "demo" ? "Ini menghentikan cubaan semula. Kenangan demo yang telah disimpan tidak dipadam. Muat turun salinan dahulu jika diperlukan." : "Ini menghentikan cubaan semula pada peranti ini. Kiriman yang sudah diterima pelayan tidak dipadam. Muat turun salinan dahulu jika diperlukan."), confirmLabel: t("Buang salinan"), danger: true })) return;
          interacted = true;
          error = await box.discard(entry.clientId, slug) ? "" : t("Salinan tidak dapat dibuang. Cuba lagi; ia masih disenaraikan."); await paint(); root.querySelector("h2")?.focus();
        } }, icon("close"), t("Buang salinan")));
      if (actions.childElementCount) article.append(actions);
      article.append(more); root.append(article); continue;

    }
    if (focusId) [...root.querySelectorAll("[data-recovery-focus]")].find((el) => el.dataset.recoveryFocus === focusId)?.focus({ preventScroll: true });
  };
  const unsubscribe = box.subscribe(paint);
  const tick = setInterval(() => { if (root.isConnected) paint(); }, 20000);
  root.dispose = () => { disposed = true; unsubscribe(); clearInterval(tick); release(); };
  mount?.(root.dispose);
  root.refresh = paint;
  paint(); return root;
}
