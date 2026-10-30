import QRCode from "qrcode";

/**
 * QR for the guest link of an event, as a PNG data URL. For anything printed use pure black (the default for print) on white, with
 * error correction "Q": a code that has been folded, scuffed or lit by a spotlight still scans.
 */
export function qrDataUrl(url, { size = 600, dark = "#1c1c1c", level = "M" } = {}) {
  return QRCode.toDataURL(url, { width: size, margin: 1, errorCorrectionLevel: level, color: { dark, light: "#ffffff" } });
}

/** The QR for a printed sheet or the Live Wall: black on white, never the couple's colours. */
export const printQr = (url, size = 1600) => qrDataUrl(url, { size, dark: "#000000", level: "Q" });
