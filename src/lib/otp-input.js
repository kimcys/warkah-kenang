import { h } from "./dom.js";

/**
 * A one-time-code input: one box per digit. Typing moves on, Backspace goes back, the arrow keys, Home and End move between boxes,
 * and pasting (or an SMS autofill that fills one box with the whole code) spreads the digits across. Digits only.
 * `onChange(code)` runs on every change; `onComplete(code)` once all boxes are filled.
 */
export function otpInput({ id = "otp", label, length = 6, value = "", disabled = false, error = "", onChange, onComplete } = {}) {
  const digits = Array.from({ length }, (_, i) => value[i] || "");
  const cells = digits.map((d, i) => h("input", {
    id: i === 0 ? id : `${id}-${i + 1}`, class: "wk-otp-cell", type: "text", inputmode: "numeric", pattern: "[0-9]*",
    autocomplete: i === 0 ? "one-time-code" : "off", maxlength: i === 0 ? length : 1, value: d, disabled,
    "aria-label": `${label || ""} ${i + 1} / ${length}`.trim(), "data-i": String(i)
  }));
  const errorNode = h("p", { class: "wk-error wk-otp-error", id: `${id}-error`, "aria-live": "polite", hidden: !error }, error);
  const group = h("div", { class: "wk-otp-cells", role: "group", "aria-labelledby": `${id}-label`, "aria-describedby": error ? errorNode.id : null }, ...cells);
  const labelNode = h("p", { class: "wk-otp-label", id: `${id}-label` }, label || "");
  const el = h("div", { class: "wk-field wk-otp" }, labelNode, group, errorNode);
  const code = () => digits.join("");
  const focusCell = (i) => { const c = cells[Math.max(0, Math.min(length - 1, i))]; c.focus(); c.select(); };
  const sync = () => { cells.forEach((c, i) => { c.value = digits[i]; }); onChange?.(code()); if (code().length === length) onComplete?.(code()); };
  // put a run of digits into the boxes from `start`; the focus lands after the last one written
  const fill = (start, text) => {
    const all = String(text).replace(/\D/g, "");
    if (all.length >= length) start = 0; // a whole code always fills from the first box
    const run = all.slice(0, length - start);
    if (!run) return false;
    [...run].forEach((d, k) => { digits[start + k] = d; });
    sync();
    focusCell(Math.min(start + run.length, length - 1));
    return true;
  };
  cells.forEach((cell, i) => {
    cell.addEventListener("input", () => {
      const typed = cell.value.replace(/\D/g, "");
      if (!typed) { digits[i] = ""; sync(); return; }
      // several characters at once: autofill from an SMS, or a paste that arrived as input
      if (typed.length > 1) { digits[i] = ""; fill(i, typed); return; }
      digits[i] = typed; sync(); if (i < length - 1) focusCell(i + 1);
    });
    cell.addEventListener("keydown", (e) => {
      if (e.key === "Backspace") {
        if (digits[i]) { digits[i] = ""; sync(); e.preventDefault(); } else if (i > 0) { digits[i - 1] = ""; sync(); focusCell(i - 1); e.preventDefault(); }
      } else if (e.key === "Delete") { digits[i] = ""; sync(); e.preventDefault(); }
      else if (e.key === "ArrowLeft") { focusCell(i - 1); e.preventDefault(); }
      else if (e.key === "ArrowRight") { focusCell(i + 1); e.preventDefault(); }
      else if (e.key === "Home") { focusCell(0); e.preventDefault(); }
      else if (e.key === "End") { focusCell(length - 1); e.preventDefault(); }
      else if (e.key.length === 1 && !/\d/.test(e.key) && !e.ctrlKey && !e.metaKey) e.preventDefault(); // letters never land in a box
    });
    cell.addEventListener("paste", (e) => { e.preventDefault(); fill(i, e.clipboardData?.getData("text") || ""); });
    cell.addEventListener("focus", () => cell.select());
    // a tap on a box after the first empty one still starts at the first empty box, like a single field would
    cell.addEventListener("pointerdown", () => { const first = digits.findIndex((d) => !d); if (first > -1 && i > first) setTimeout(() => focusCell(first)); });
  });
  return {
    el, input: cells[0], cells,
    get value() { return code(); },
    clear() { digits.fill(""); sync(); },
    setError(message = "") { errorNode.textContent = message; errorNode.hidden = !message; cells.forEach((c) => c.setAttribute("aria-invalid", String(!!message))); },
    setDisabled(on) { cells.forEach((c) => { c.disabled = !!on; }); },
    focus() { focusCell(Math.max(0, digits.findIndex((d) => !d))); }
  };
}
