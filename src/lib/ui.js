// Opt-in redesign components. Use inside .wk-ui; native dialog supplies modal focus/inert behaviour.
import { h } from "./dom.js";
import { t } from "./i18n.js";

let nextId = 0;
const uid = (kind) => `wk-${kind}-${++nextId}`;
const buttonClasses = { primary: "wk-btn-primary", secondary: "wk-btn", quiet: "wk-btn wk-btn-quiet", danger: "wk-btn-danger" };

/** Native button with explicit caller-owned busy state. No action is retried or saved implicitly. */
export function uiButton({ label, variant = "secondary", type = "button", onClick, disabled = false, busy = false, busyLabel, id, ariaLabel } = {}) {
  const text = h("span");
  const el = h("button", { type, id, class: buttonClasses[variant] || buttonClasses.secondary, "aria-label": ariaLabel }, text);
  let state = { label, disabled, busy, busyLabel };
  const update = (patch = {}) => {
    state = { ...state, ...patch };
    el.disabled = !!(state.disabled || state.busy);
    el.setAttribute("aria-disabled", String(el.disabled));
    el.setAttribute("aria-busy", String(!!state.busy));
    text.textContent = state.busy && state.busyLabel ? state.busyLabel : state.label || "";
  };
  el.addEventListener("click", (event) => { if (!el.disabled) onClick?.(event); });
  update();
  return Object.assign(el, { update });
}

/** Label/hint/error associations survive validation updates. Value stays on the native control. */
export function uiField({ id = uid("field"), label, hint = "", error = "", as = "input", type = "text", value = "", required = false, disabled = false, options = [], onInput, inputProps = {} } = {}) {
  const tag = ["input", "textarea", "select"].includes(as) ? as : "input";
  const input = h(tag, { ...inputProps, id, type: tag === "input" ? type : null, class: "wk-input", required, disabled });
  if (tag === "select") for (const option of options) input.append(h("option", { value: option.value, disabled: option.disabled }, option.label));
  input.value = value;
  const hintNode = h("p", { class: "wk-hint", id: `${id}-hint` }, hint);
  const errorNode = h("p", { class: "wk-error", id: `${id}-error`, "aria-live": "polite" });
  const el = h("div", { class: "wk-field" }, h("label", { for: id }, label), input, hintNode, errorNode);
  const setError = (message = "") => {
    errorNode.textContent = message;
    errorNode.hidden = !message;
    hintNode.hidden = !hint;
    input.setAttribute("aria-invalid", String(!!message));
    const descriptions = [hint && hintNode.id, message && errorNode.id].filter(Boolean);
    if (descriptions.length) input.setAttribute("aria-describedby", descriptions.join(" "));
    else input.removeAttribute("aria-describedby");
    input.setCustomValidity(message);
  };
  input.addEventListener("input", (event) => onInput?.(input.value, event));
  setError(error);
  return { el, input, setError, setDisabled: (on) => { input.disabled = !!on; } };
}

/** Caller supplies factual status; inserted user text is always textContent, never HTML. */
export function uiStatus({ title = "", message = "", tone = "info", urgent = false } = {}) {
  const heading = h("strong"), body = h("p");
  const el = h("div", { class: "wk-status", role: urgent ? "alert" : "status", "aria-live": urgent ? "assertive" : "polite", "aria-atomic": "true" }, heading, body);
  const update = (patch = {}) => {
    ({ title, message, tone } = { title, message, tone, ...patch });
    el.dataset.tone = ["info", "ok", "wait", "bad", "muted"].includes(tone) ? tone : "info";
    heading.textContent = title; heading.hidden = !title;
    body.textContent = message; body.hidden = !message;
  };
  update();
  return { el, update };
}

/** Reflects persistence controlled by the caller. Never changes to 'saved' on a timer. */
export function uiSaveIndicator({ state = "idle", onRetry } = {}) {
  const message = h("span", { class: "wk-save-message", role: "status", "aria-live": "polite", "aria-atomic": "true" });
  const retry = uiButton({ label: t("Cuba lagi"), onClick: () => onRetry?.() });
  const el = h("div", { class: "wk-save" }, message, retry);
  const update = (next, detail = "") => {
    if (!["idle", "saving", "saved", "error"].includes(next)) throw new TypeError("Unknown save state");
    el.dataset.state = next;
    el.setAttribute("aria-busy", String(next === "saving"));
    message.textContent = detail || t({ idle: "Belum disimpan", saving: "Menyimpan…", saved: "Disimpan", error: "Gagal disimpan. Cuba lagi." }[next]);
    // Move focus before hiding an activated retry button.
    if (next !== "error" && document.activeElement === retry) { message.tabIndex = -1; message.focus(); }
    retry.hidden = next !== "error" || !onRetry;
  };
  update(state);
  return { el, update };
}

/** Native modal: Escape is the safe close action, focus returns to the opener, no global key handler. */
export function uiDialog({ title, description = "", content, actions = [], onClose, alert = false } = {}) {
  const titleId = uid("dialog-title"), descriptionId = uid("dialog-description");
  const heading = h("h2", { id: titleId, class: "wk-dialog-title", tabindex: "-1" }, title);
  const closeButton = uiButton({ label: t("Tutup"), variant: "quiet", onClick: () => close("cancel") });
  const el = h("dialog", { class: "wk-ui wk-dialog", role: alert ? "alertdialog" : "dialog", "aria-modal": "true", "aria-labelledby": titleId, "aria-describedby": description ? descriptionId : null },
    h("div", { class: "wk-dialog-head" }, heading, closeButton),
    description ? h("p", { id: descriptionId, class: "wk-dialog-description" }, description) : null,
    content, actions.length ? h("div", { class: "wk-dialog-actions" }, actions) : null);
  let opener = null, active = false, reason = "cancel", disposed = false;
  function finish() {
    if (!active) return;
    active = false;
    if (opener?.isConnected && !opener.disabled && !opener.closest("[inert]")) opener.focus();
    onClose?.(reason);
  }
  function close(value = "cancel") {
    if (!active) return;
    reason = value;
    el.close(value);
    finish();
  }
  el.addEventListener("cancel", (event) => { event.preventDefault(); close("cancel"); });
  el.addEventListener("keydown", (event) => {
    if (event.key !== "Tab") return;
    const targets = [...el.querySelectorAll('button, [href], input, select, textarea, [tabindex]')]
      .filter((node) => node.tabIndex >= 0 && !node.matches(":disabled") && !node.closest("[hidden], [inert]") && node.getClientRects().length && getComputedStyle(node).visibility !== "hidden");
    const first = targets[0], last = targets.at(-1);
    if (!first) { event.preventDefault(); heading.focus(); }
    else if (event.shiftKey && (document.activeElement === first || !targets.includes(document.activeElement))) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && (document.activeElement === last || !targets.includes(document.activeElement))) { event.preventDefault(); first.focus(); }
  });
  // Native form method=dialog also reaches the close lifecycle.
  el.addEventListener("close", () => { if (!el.open) finish(); });
  return {
    el, close,
    open({ initialFocus, returnFocus = document.activeElement } = {}) {
      if (disposed) throw new Error("Dialog disposed");
      if (el.open) return;
      if (!el.isConnected) document.body.append(el);
      opener = returnFocus; reason = "cancel";
      el.showModal(); active = true;
      // A safe action or title precedes destructive actions in the focus order.
      (initialFocus && el.contains(initialFocus) ? initialFocus : closeButton).focus();
    },
    destroy() { close("destroy"); disposed = true; el.remove(); },
  };
}

/** Menu button pattern with roving focus, arrows/Home/End, Escape, outside click and cleanup. */
export function uiMenu({ label, items = [] } = {}) {
  const id = uid("menu");
  const trigger = uiButton({ label, onClick: () => list.hidden ? open() : close() });
  trigger.setAttribute("aria-haspopup", "menu"); trigger.setAttribute("aria-expanded", "false"); trigger.setAttribute("aria-controls", id);
  const list = h("div", { id, class: "wk-menu-list", role: "menu", "aria-label": label, hidden: true });
  const el = h("div", { class: "wk-menu" }, trigger, list);
  let disposed = false;
  const buttons = items.map((item) => {
    const button = h("button", { type: "button", class: "wk-menu-item", role: "menuitem", tabindex: "-1", disabled: item.disabled }, item.label);
    button.addEventListener("click", () => { if (button.disabled) return; close(); item.onSelect?.(); });
    list.append(button); return button;
  });
  const available = () => buttons.filter((button) => !button.disabled && !button.hidden);
  const outside = (event) => { if (!el.contains(event.target)) close(false); };
  const fit = () => {
    list.style.transform = "";
    const bounds = list.getBoundingClientRect();
    const shift = Math.max(8 - bounds.left, 0) - Math.max(bounds.right - (innerWidth - 8), 0);
    if (shift) list.style.transform = `translateX(${shift}px)`;
  };
  function open(last = false) {
    if (disposed) return;
    list.hidden = false; trigger.setAttribute("aria-expanded", "true");
    fit();
    const enabled = available(); (last ? enabled.at(-1) : enabled[0])?.focus();
    document.addEventListener("pointerdown", outside);
    window.addEventListener("resize", fit);
  }
  function close(restore = true) {
    if (list.hidden) return;
    list.hidden = true; trigger.setAttribute("aria-expanded", "false");
    document.removeEventListener("pointerdown", outside);
    window.removeEventListener("resize", fit);
    if (restore && trigger.isConnected) trigger.focus();
  }
  trigger.addEventListener("keydown", (event) => {
    if (["ArrowDown", "ArrowUp"].includes(event.key)) { event.preventDefault(); open(event.key === "ArrowUp"); }
    if (event.key === "Escape") close();
  });
  list.addEventListener("keydown", (event) => {
    const enabled = available(), index = enabled.indexOf(document.activeElement);
    if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); close(); }
    else if (event.key === "Tab") close(); // return to the trigger before the browser's normal Tab traversal
    else if (["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key) && enabled.length) {
      event.preventDefault();
      const next = event.key === "Home" ? 0 : event.key === "End" ? enabled.length - 1 : (index + (event.key === "ArrowUp" ? -1 : 1) + enabled.length) % enabled.length;
      enabled[next].focus();
    }
  });
  el.addEventListener("focusout", (event) => { if (event.relatedTarget && !el.contains(event.relatedTarget)) close(false); });
  return { el, trigger, open, close, destroy() { close(false); disposed = true; el.remove(); } };
}
