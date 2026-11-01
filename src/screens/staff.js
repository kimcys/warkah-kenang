import { confirmDialog } from "../lib/confirm.js";
import { h, icon, toast } from "../lib/dom.js";
import { packageName } from "../lib/packages.js";
import { isSignedOut } from "../lib/account-form.js";
import { grantError, money, parseRinggit } from "../lib/billing-view.js";
import { t } from "../lib/i18n.js";

// Staff tool at /app/admin: find the couple who wrote to us on WhatsApp and activate the package they paid for.
// Only accounts with the admin role get past the server (api/src/routes/admin.ts); this screen also refuses everyone else.
export async function staffView(ctx) {
  const { api, go, show, page, header, signIn, wide } = ctx;
  const back = () => go("/app");
  if (api.user?.role !== "admin") {
    show(page(header(t("Aktifkan pakej"), back), h("p", { class: "muted center pad2" }, t("Halaman ini hanya untuk admin."))));
    return;
  }

  const results = h("div", { class: "stf-list" });
  const count = h("p", { class: "stf-count", role: "status" });
  const query = h("input", { class: "stf-in", type: "text", inputmode: "search", enterkeyhint: "search", placeholder: t("cth. Aiman, aiman@gmail.com, aiman-alyana"), autocomplete: "off", "aria-label": t("Cari"), autofocus: true });
  const clear = h("button", { type: "button", class: "stf-clear", "aria-label": t("Kosongkan"), hidden: true, onclick: () => { query.value = ""; clear.hidden = true; search(); query.focus(); } }, icon("close"));
  let open = ""; let seq = 0;

  /** One wedding, as a row: who and which package; opened it shows the package's offers with one button each. */
  function weddingRow(w, only) {
    const row = h("section", { class: "stf-row" });
    let wedding = w;
    const draw = () => {
      const isOpen = only || open === wedding.id;
      const top = wedding.offers.length === 0;
      const st = top ? [t("Aktif"), "#2F7A4E"] : [t("Boleh diaktifkan"), "#B98A3E"];
      row.replaceChildren(...[
        h("button", { type: "button", class: "stf-head", "aria-expanded": String(isOpen), onclick: () => { open = open === wedding.id ? "" : wedding.id; redraw(); } },
          h("span", { class: "stf-t" }, h("b", {}, wedding.names), h("small", {}, [wedding.ownerEmail, ...wedding.events.map((e) => `/${e.slug}`)].join(" · "))),
          h("span", { class: "stf-st" }, h("i", { style: `background:${st[1]}` }), `${packageName(wedding.entitlement?.package)} · ${st[0]}`)),
        isOpen ? h("div", { class: "stf-body" },
          ...(wedding.offers.length ? wedding.offers.map((o) => offerRow(wedding, o)) : [h("div", { class: "stf-done" }, h("img", { src: "/brand/seal.webp", alt: "", width: 48, height: 48 }), h("span", {}, t("Sudah pada pakej tertinggi.")))])) : null].filter(Boolean));
    };
    const redraw = () => { for (const r of results.children) r.draw?.(); };
    row.draw = draw;
    row.update = (next) => { wedding = next; };
    function offerRow(wd, o) {
      const amount = h("input", { type: "text", inputmode: "decimal", value: String(o.amountSen / 100), "aria-label": t("Jumlah diterima untuk {label} (RM)", { label: o.label }) });
      const note = h("input", { type: "text", maxlength: 200, placeholder: t("Catatan, cth. rujukan pindahan bank"), "aria-label": t("Catatan") });
      const err = h("p", { class: "err", role: "alert" });
      const btn = h("button", { class: "hv-btn", type: "button" }, icon("check"), t("Aktifkan {label}", { label: o.label }));
      btn.addEventListener("click", async () => {
        err.textContent = "";
        const sen = parseRinggit(amount.value);
        if (Number.isNaN(sen)) { err.textContent = t("Masukkan jumlah dalam ringgit, cth. 79 atau 70.50."); return; }
        const received = sen ?? o.amountSen;
        if (!(await confirmDialog({ title: t("Aktifkan {label}?", { label: o.label }), text: `${wd.names}\n${t("Jumlah diterima: {amount}.", { amount: money(received) })}`, confirmLabel: t("Aktifkan") }))) return;
        btn.disabled = true; btn.lastChild.textContent = t("Mengaktifkan…");
        try {
          const res = await api.adminGrant(wd.id, { package: o.package, ...(sen === null ? {} : { amountSen: sen }), ...(note.value.trim() ? { note: note.value.trim() } : {}) });
          toast(t("Pakej diaktifkan"), "check");
          wedding = res.wedding; draw(); // the row now shows the seal: "Aktif"
        } catch (e) {
          if (isSignedOut(e)) return signIn();
          console.error(e);
          err.textContent = grantError(e);
          btn.disabled = false; btn.lastChild.textContent = t("Aktifkan {label}", { label: o.label });
        }
      });
      return h("div", { class: "stf-offer" }, h("b", {}, o.label),
        h("label", { class: "stf-f" }, h("span", {}, t("Jumlah diterima (RM)")), amount),
        h("label", { class: "stf-f" }, h("span", {}, t("Catatan (pilihan)")), note), err, btn);
    }
    draw();
    return row;
  }

  // search as you type: one answer at a time (a slow earlier answer never replaces a newer one); a single match opens by itself
  async function search() {
    const mine = ++seq; const q = query.value.trim();
    clear.hidden = !query.value;
    count.textContent = t("Mencari…");
    try {
      const found = await api.adminSearch(q);
      if (mine !== seq) return;
      count.textContent = found.length ? (q ? t("{n} padanan", { n: found.length }) : t("{n} majlis perkahwinan terbaru", { n: found.length })) : "";
      results.replaceChildren(...(found.length ? found.map((w) => weddingRow(w, found.length === 1)) : [h("div", { class: "stf-none" }, h("span", {}, t("Tiada padanan untuk {q}.", { q: `“${q}”` })), h("small", {}, t("Semak ejaan, atau cari dengan e-mel atau pautan majlis.")))]));
    } catch (e) {
      if (mine !== seq) return;
      if (isSignedOut(e)) return signIn();
      console.error(e);
      count.textContent = e.status === 403 ? t("Akaun ini bukan admin.") : t("Tidak dapat mencari. Cuba lagi.");
    }
  }
  let timer = 0;
  query.addEventListener("input", () => { clearTimeout(timer); clear.hidden = !query.value; timer = setTimeout(search, 250); });
  query.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); clearTimeout(timer); search(); } });

  show(wide(page(header(t("Aktifkan majlis"), back),
    h("div", { class: "stf" },
      h("p", { class: "stf-lead" }, t("Cari pasangan yang menghubungi anda di WhatsApp, kemudian aktifkan pakej selepas anda menerima bayaran.")),
      h("div", { class: "stf-search" }, icon("search"), query, clear), count, results))));
  search();
  requestAnimationFrame(() => query.focus());
}
