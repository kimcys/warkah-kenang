import { toast } from "./dom.js";
import { t } from "./i18n.js";

/** Share a blob through the phone's share sheet (WhatsApp, Instagram Stories...), else download it. */
export async function shareOrSave(blob, filename, text = "") {
  const file = new File([blob], filename, { type: blob.type || "image/jpeg" });
  try {
    if (navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file], text });
      return;
    }
  } catch (err) {
    if (err?.name === "AbortError") return;
  }
  const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: filename });
  document.body.append(a); a.click(); a.remove();
  toast(t("Gambar disimpan"));
}

export async function fetchBlob(url) {
  return (await fetch(url)).blob();
}
