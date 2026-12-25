import { h, toast } from "../lib/dom.js";
import { packageName } from "../lib/packages.js";
import { isSignedOut } from "../lib/account-form.js";
import { grantError, money } from "../lib/billing-view.js";
import { t } from "../lib/i18n.js";
import { uiDialog } from "../lib/ui.js";
import { staffShell } from "../lib/staff-shell.js";
import { activationSnapshot, upgradeAvailable } from "../lib/staff-model.js";

/** API-only activation. Offers mean upgrade availability, never payment or wall state. */
export async function staffView(ctx) {
  const { api, go, show, signIn } = ctx;
  let disposed = false, seq = 0, timer = 0, busy = false, selected = "", queryValue = "", records = [], error = "", searching = false, lastGrant = null, dialog;
  const drafts = new Map();
  let content, query, results, panel, count, root;
  const active = () => !disposed && (!ctx.isActive || ctx.isActive());
  const cleanup = () => { disposed = true; seq++; clearTimeout(timer); dialog?.destroy(); };
  function paint() {
    if (!active()) return;
    const allowed = api.user?.role === "admin";
    content = h("div", { class: "wk-staff-activation" }, h("h1", { class: "wk-page-title" }, t("Aktifkan pakej")));
    if (!allowed) content.append(h("p", { class: "wk-status", role: "alert" }, t("Halaman ini hanya untuk admin.")));
    else {
      query = h("input", { class: "wk-input", id: "staff-search", type: "search", value: queryValue, maxlength: 100, disabled: busy, autocomplete: "off", oninput: e => { queryValue = e.target.value; seq++; clearTimeout(timer); timer = setTimeout(search, 250); } });
      content.append(h("p", {}, t("Cari pelanggan yang menghubungi Warkah melalui e-mel, kemudian aktifkan pakej selepas bayaran diterima.")),
        h("form", { class: "wk-staff-search", onsubmit: e => { e.preventDefault(); clearTimeout(timer); search(); } }, h("label", { for: query.id }, t("Nama, e-mel, ID perkahwinan atau slug majlis")), query, h("button", { class: "wk-btn", type: "submit", disabled: busy }, t("Cari"))),
        h("p", { class: "wk-hint" }, t("Gunakan nama, e-mel, ID atau bahagian pautan selepas /.")));
      count = h("p", { role: "status", "aria-live": "polite" });
      results = h("div", { class: "wk-staff-results" }); panel = h("section", { class: "wk-staff-panel", id: "staff-customer" });
      content.append(count, h("div", { class: "wk-staff-columns" }, results, panel));
    }
    // the staff menu is for staff: a host who opens /app/admin sees only the refusal and the way back to their own events
    const next = allowed
      ? staffShell({ content, user: api.user, section: "activation", go, onLanguage: paint, onSignOut: async () => { if (busy) return; await api.signOut(); if (active()) go("/app?intent=signin"); } })
      : h("div", { class: "wk-ui wk-staff-shell wk-staff-denied" }, h("main", { class: "wk-staff-main" }, content,
          h("a", { class: "wk-btn", href: "/app", onclick: (e) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return; e.preventDefault(); go("/app"); } }, t("Kembali ke majlis saya"))));
    next.cleanup = cleanup;
    // Language refresh replaces only this screen's DOM, not the account lifecycle.
    if (root?.isConnected) { root.replaceWith(next); root = next; } else { root = next; show(root); }
    if (allowed) render();
  }
  function render(focus = false) {
    if (!active() || !results) return;
    count.textContent = searching ? t("Mencari…") : (error ? t(error) : "") || (queryValue.trim() ? t("{n} padanan", { n: records.length }) : t("{n} majlis terbaru", { n: records.length }));
    results.replaceChildren(...records.map(w => h("button", { type: "button", class: `wk-staff-result${selected === w.id ? " is-selected" : ""}`, "aria-pressed": String(selected === w.id), "aria-controls": panel.id, disabled: busy || searching,
      onclick: () => { selected = w.id; render(true); } }, h("strong", {}, w.names), h("span", {}, w.ownerEmail), h("span", {}, packageName(w.entitlement?.package)),
      h("small", {}, t(upgradeAvailable(w) ? "Boleh naik taraf" : "Tiada naik taraf")), h("span", {}, (w.offers || []).map(o => `${o.label} ${money(o.amountSen)}`).join(" · ")))));
    if (!records.length) results.append(h("p", {}, searching ? t("Memuatkan…") : error ? t("Semak sambungan dan cuba lagi.") : t("Tiada padanan. Semak ejaan, e-mel atau slug majlis.")));
    if (error) results.append(h("button", { class: "wk-btn", type: "button", onclick: search }, t("Cuba lagi")));
    const w = records.find(w => w.id === selected);
    content.dataset.customer = String(Boolean(w && !searching && !error));
    panel.replaceChildren();
    if (!w || searching || error) { panel.append(h("h2", {}, t("Pilih pasangan")), h("p", {}, t("Semak identiti dan tawaran sebelum merekodkan pembayaran."))); return; }
    const heading = h("h2", { tabindex: -1 }, w.names);
    panel.append(h("button", { class: "wk-btn wk-staff-return", type: "button", disabled: busy, onclick: () => { selected = ""; render(); [...results.children].find(n => n.textContent.includes(w.names))?.focus(); } }, t("Kembali ke hasil carian")), heading,
      h("p", {}, w.ownerEmail), h("code", {}, w.id), h("p", {}, packageName(w.entitlement?.package)),
      h("p", { class: "wk-status", "data-tone": "info" }, t("Status naik taraf ditentukan oleh tawaran. Ia tidak mengesahkan pembayaran, akses dinding atau penerimaan kiriman.")),
      h("h3", {}, t("Majlis dalam akaun")),
      h("ul", { class: "wk-staff-events" }, (w.events || []).map(e => h("li", {}, h("strong", {}, e.name), h("a", { href: `/${encodeURIComponent(e.slug)}`, target: "_blank", rel: "noopener" }, `/${e.slug} ↗`), h("small", {}, t("Tarikh, akses dinding dan pembersihan: tidak diketahui dalam respons ini."))))),
      h("p", { class: "wk-hint" }, t("Akses dikira daripada tarikh setiap majlis di Malaysia. Naik taraf tidak memulihkan fail yang dipadam, majlis yang dipadam atau membuka semula suis kiriman yang ditutup.")));
    if (lastGrant?.id === w.id) panel.append(h("div", { class: "wk-status", "data-tone": "ok", role: "status" }, t("Pengaktifan disahkan oleh pelayan."), h("span", {}, `${lastGrant.label} · ${money(lastGrant.amount)} · ${lastGrant.orderId}`)));
    for (const o of w.offers || []) panel.append(offer(w, o));
    if (!upgradeAvailable(w)) panel.append(h("p", {}, t("Tiada naik taraf tersedia. Ini tidak bermaksud dinding sedang dibuka.")));
    if (focus) heading.focus();
  }
  function offer(w, o) {
    const key = `${w.id}:${o.package}`;
    if (!drafts.has(key)) drafts.set(key, { amount: String(o.amountSen / 100), note: "", error: "", amountTouched: false });
    const draft = drafts.get(key);
    if (!draft.amountTouched) draft.amount = String(o.amountSen / 100);
    const id = crypto.randomUUID();
    const amount = h("input", { class: "wk-input", id: `amount-${id}`, type: "text", inputmode: "decimal", value: draft.amount, oninput: e => { draft.amount = e.target.value; draft.amountTouched = true; warn.textContent = mismatch(); } });
    const note = h("input", { class: "wk-input", id: `note-${id}`, type: "text", maxlength: 200, value: draft.note, oninput: e => { draft.note = e.target.value; } });
    const mismatch = () => { try { return activationSnapshot(w, o, draft).different ? t("Jumlah berbeza daripada tawaran. Sahkan jumlah yang benar-benar diterima.") : ""; } catch { return ""; } };
    const warn = h("p", { class: "wk-hint", role: "status" }, mismatch());
    const err = h("p", { class: "wk-error", role: "alert" }, t(draft.error));
    const button = h("button", { class: "wk-btn-primary wk-staff-primary", type: "submit" }, t("Semak pengaktifan"));
    const fields = h("fieldset", { disabled: busy || searching }, h("legend", {}, o.label), h("p", {}, t("Tawaran pelayan: {amount}", { amount: money(o.amountSen) })),
      h("label", { for: amount.id }, t("Jumlah diterima (RM)")), amount, h("p", { class: "wk-hint" }, t("Kosong menggunakan jumlah tawaran. RM0 dibenarkan jika benar-benar tiada bayaran.")), warn,
      h("label", { for: note.id }, t("Catatan (pilihan)")), note, err, button);
    return h("form", { class: "wk-staff-offer", onsubmit: async e => {
      e.preventDefault(); if (busy || !active()) return;
      let snapshot; try { snapshot = activationSnapshot(w, o, draft); } catch { draft.error = "Masukkan jumlah sah antara RM0 dan RM100000, dan catatan sehingga 200 aksara."; err.textContent = t(draft.error); return; }
      busy = true; clearTimeout(timer); seq++; draft.error = ""; err.textContent = ""; render();
      const cancel = h("button", { type: "button", class: "wk-btn", onclick: () => dialog.close("cancel") }, t("Batal"));
      const confirm = h("button", { type: "button", class: "wk-btn-primary wk-staff-primary" }, t("Aktifkan"));
      const confirmationError = h("p", { role: "alert", class: "wk-error" });
      let sending = false;
      dialog = uiDialog({ title: t("Aktifkan {label}?", { label: snapshot.label }), description: snapshot.names,
        content: h("div", { class: "wk-staff-confirm" }, h("p", {}, t("Jumlah diterima: {amount}.", { amount: money(snapshot.received) })), h("p", {}, snapshot.payload.note || t("Tiada catatan")),
          h("p", {}, t("Akses pakej: {n} hari selepas tarikh setiap majlis, bukan dari hari pengaktifan.", { n: snapshot.accessDays })), h("p", {}, t("Fail yang telah dibersihkan tidak dipulihkan. Suis kiriman yang ditutup kekal ditutup.")), confirmationError),
        actions: [cancel, confirm], onClose: () => { busy = false; dialog?.el.remove(); if (active()) { render(true); query.disabled = false; } } });
      // While a grant is in flight, keep the named confirmation present. Escape never starts another grant.
      dialog.el.addEventListener("cancel", e => { if (sending) { e.preventDefault(); e.stopImmediatePropagation(); } }, { capture: true });
      confirm.onclick = async () => {
        if (sending || !active()) return; sending = true; confirm.disabled = true; cancel.disabled = true; dialog.el.querySelector('.wk-dialog-head button').disabled = true; confirm.textContent = t("Mengaktifkan…");
        try {
          const res = await api.adminGrant(snapshot.weddingId, snapshot.payload);
          if (!active()) return;
          records = records.map(record => record.id === snapshot.weddingId ? res.wedding : record);
          lastGrant = { id: snapshot.weddingId, label: packageName(res.granted.package), amount: res.granted.amountSen, orderId: res.granted.orderId };
          drafts.delete(key); toast(t("Pakej diaktifkan")); dialog.close("confirmed");
        } catch (err) {
          if (!active()) return;
          if (isSignedOut(err)) { dialog.close("cancel"); return signIn(); }
          confirmationError.textContent = grantError(err); confirm.disabled = false; cancel.disabled = false; dialog.el.querySelector('.wk-dialog-head button').disabled = false; confirm.textContent = t("Cuba lagi");
        } finally { sending = false; }
      };
      query.disabled = true; dialog.open({ initialFocus: cancel });
    } }, fields);
  }
  async function search() {
    if (busy || !active()) return;
    const mine = ++seq; searching = true; error = ""; render();
    try { const found = await api.adminSearch(queryValue.trim()); if (!active() || mine !== seq) return; records = found; if (!found.some(w => w.id === selected)) selected = found.length === 1 ? found[0].id : ""; }
    catch (e) { if (!active() || mine !== seq) return; if (isSignedOut(e)) return signIn(); error = e.status === 403 ? "Akaun ini bukan admin." : "Tidak dapat mencari. Cuba lagi."; records = []; }
    finally { if (active() && mine === seq) { searching = false; render(); } }
  }
  ctx.languageRefresh?.(paint); paint(); if (api.user?.role === "admin") search();
}
