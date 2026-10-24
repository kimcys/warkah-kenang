import QRCode from "qrcode";

/** QR for the guest link of an event, as a PNG data URL. */
export function qrDataUrl(url, { size = 600, dark = "#1c1c1c" } = {}) {
  return QRCode.toDataURL(url, { width: size, margin: 1, errorCorrectionLevel: "M", color: { dark, light: "#ffffff" } });
}
