import {cassettePlayer} from './cassette-player.js';
import {cassetteArt} from './cassette-art.js';
import {wishNote} from './wish-note.js';
import {clipFilm} from './clip-film.js';
import { h } from "./dom.js";
import { t } from "./i18n.js";
import { reducedMotion } from "./motion.js";
import { memoryPresentation } from "./memory-presentation.js";

const playing = new Set();
const SENDER = { photo: "Foto daripada {name}", strip: "Jalur gambar daripada {name}", boomerang: "Boomerang daripada {name}", video: "Video daripada {name}", message: "Ucapan daripada {name}", voice: "Nota suara daripada {name}" };
const names = { photo: "Foto", strip: "Jalur gambar", boomerang: "Boomerang", video: "Video", message: "Ucapan", voice: "Nota suara" };

/** One presentation, no transport or publication logic. Call dispose on replacement/unmount.
 * Native media controls retain seeking, sound, pause and platform playback support.
 */
export function memoryCard(memory, { event = {}, size = "full", autoplay = false, active = true, imageAlt, preload, poster: suppliedPoster, aspectRatio, sources = [] } = {}) {
  let value = { ...memory }, disposed = false, posterUrl = "";
  const p = memoryPresentation(value, event), type = p.type, id = crypto.randomUUID();
  const visual = ["photo", "strip", "video", "boomerang"].includes(type), clip = ["video", "boomerang"].includes(type);
  const limited = type !== "message" && (value.waiting || !value.mediaUrl);
  const title = h("span", { class: "wk-memory-kind" }, value.sample?`${t("Contoh")} · ${t(names[type] || "Kenangan")}`:t(names[type] || "Kenangan"));
  const frame = h("div", { class: "wk-memory-frame", "data-frame": p.frame, "data-baked": String(p.baked) });
  const viewport = h("div", { class: "wk-memory-viewport" });
  const caption = h("p", { class: "wk-memory-caption" });
  const sender = h("p", { class: "wk-memory-sender", id: `memory-${id}` });
  const info = h("p", { class: "wk-memory-info" });
  const status = h("p", { class: "wk-memory-status", role: "status" });
  const root = h("article", { class: `wk-ui wk-memory-card ${size === "thumb" ? "is-thumb" : "is-full"}`, "aria-labelledby": sender.id, "data-type": type, "data-legacy": String(p.legacy), "data-render-version": p.snapshot.v }, title);
  for (const [key, colour] of Object.entries(p.snapshot.style)) root.style.setProperty(`--mc-${key}`, colour);
  let media = null, cassette = null, art = null, film = null, textBody = null;
  let transport = null;
  if (type === "message") {
    const note=wishNote({tone:value.frame,className:"wk-memory-wish",compact:size==="thumb"});textBody=note.querySelector(".wk-wish-text");root.append(note);
  } else if (limited) {
    if(type==="voice"){art=cassetteArt({name:value.name,compact:true});root.append(art.el);}
    if (["photo", "strip"].includes(type) && value.thumb) root.append(h("img", { class: "wk-memory-receipt-thumb", src: value.thumb, alt: t("Kenangan") }));
    root.append(h("p", { class: "wk-memory-warning" }, t("Salinan ini hanya mempunyai resit atau gambar kecil. Media penuh tidak tersedia pada peranti ini.")));
  } else if (type === "voice") {
    if(size==="thumb"){art=cassetteArt({name:value.name,compact:true});root.append(art.el);}else{cassette=cassettePlayer({src:value.mediaUrl||"",name:value.name,preload:preload??"metadata",sources});media=cassette.media;root.append(cassette.el);}
  } else {
    if (clip) {
      media = h("video", { src: value.mediaUrl || "", playsinline: true, preload: preload ?? (size === "thumb" ? "metadata" : "auto"), poster:suppliedPoster, loop: type === "boomerang", "aria-label": t(names[type]) });
      media.muted = type === "boomerang";
      // Real frame from this clip only. Canvas failure leaves the native first frame, never a sample photo.
      const poster = () => {
        if (disposed || suppliedPoster || posterUrl || !media.videoWidth) return;
        try {
          const canvas = document.createElement("canvas"), ratio = Math.min(1, 640 / media.videoWidth);
          canvas.width = media.videoWidth * ratio; canvas.height = media.videoHeight * ratio;
          canvas.getContext("2d").drawImage(media, 0, 0, canvas.width, canvas.height);
          canvas.toBlob(blob => { if (!disposed && blob) { posterUrl = URL.createObjectURL(blob); media.poster = posterUrl; root.dataset.poster = "clip"; } }, "image/jpeg", .8);
        } catch { root.dataset.poster = "native"; }
      };
      media.addEventListener("loadeddata", poster, { once: true });
      media.addEventListener("loadedmetadata", () => { if (size === "thumb" && !media.currentTime) try { media.currentTime = Math.min(.01, media.duration || .01); } catch { /* native first frame */ } });
      if (type === "boomerang") media.addEventListener("volumechange", () => { if (!media.muted) media.muted = true; });
      viewport.append(media);
      if (size !== "thumb") {
        media.controls = true; // full view: the browser's own controls (play, sound, full screen, seek) are the only ones
      }
    } else viewport.append(h("img", { src: value.mediaUrl || "", alt: imageAlt ?? (value.message || t("Kenangan")), loading: size === "thumb" ? "lazy" : "eager", draggable: "false" }));
    frame.append(viewport);
    if(clip){film=clipFilm(frame,viewport,media,{type,compact:size==='thumb'});if(aspectRatio)frame.style.setProperty('--wk-film-ratio',String(aspectRatio));}
    if (p.frame === "custom" && !p.baked) {
      if (p.overlayUrl) viewport.append(h("img", { class: "wk-memory-overlay", src: p.overlayUrl, alt: "", "aria-hidden": "true" }));
      else root.append(h("p", { class: "wk-memory-warning" }, t("Bingkai asal tidak tersedia. Media asal masih boleh dilihat.")));
    }
    if (!p.baked && p.frame !== "none" && p.frame !== "custom") frame.append(h("div", { class: "wk-memory-identity", "aria-label": t("Butiran majlis") }, h("strong", {}, p.snapshot.identity.names), h("span", {}, [p.snapshot.identity.event, p.snapshot.identity.date].filter(Boolean).join(" · "))));
    root.append(frame);
  }
  if (transport) frame.append(transport);
  root.append(sender, caption, info);
  if (!p.baked && (["none", "custom"].includes(p.frame) || !visual)) {
    const context = [p.snapshot.identity.event, p.snapshot.identity.date].filter(Boolean).join(" · ");
    if (context) root.append(h("p", { class: "wk-memory-context" }, context));
  }
  root.append(status);
  if (media) {
    media.addEventListener("play", () => { for (const other of playing) if (other !== media) other.pause(); playing.add(media); });
    media.addEventListener("pause", () => playing.delete(media));
    media.addEventListener("ended", () => playing.delete(media));
    media.addEventListener("error", () => { status.textContent = t("Media tidak dapat dimainkan. Cuba muat semula atau simpan fail asal."); });
  }
  function update(patch = {}) {
    value = { ...value, ...patch };
    cassette?.update({name:value.name});art?.update({name:value.name});
    // one sentence per type, so English reads "Wish from Aina" (the type labels alone are plural headings: "Wishes")
    sender.textContent = t(SENDER[type] || "Kenangan daripada {name}", { name: value.name || t("Tetamu") });
    if (textBody) textBody.textContent = value.message || "";
    caption.textContent = value.message || ""; caption.hidden = type === "message" || !String(value.message || "").trim();
    info.textContent = value.private ? t("Untuk pengantin sahaja") : value.waiting ? t("Salinan kiriman anda pada peranti ini") : ""; info.hidden = !value.private && !value.waiting;
  }
  update();
  // No moving gallery thumbnails, no video/voice autoplay and no autoplay under reduced motion.
  if (media && clip && type === "boomerang" && size !== "thumb" && autoplay && active && !reducedMotion()) queueMicrotask(() => { if (!disposed) media.play().catch(() => {}); });
  return { el: root, media, update, get posterUrl() { return posterUrl; }, pause: () => cassette?cassette.pause():media?.pause(), dispose() { disposed = true; film?.dispose();cassette?.dispose();media?.pause(); playing.delete(media); if (posterUrl) URL.revokeObjectURL(posterUrl); } };
}
