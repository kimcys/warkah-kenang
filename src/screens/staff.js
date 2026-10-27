import { h, toast } from "../lib/dom.js";
import { packageName } from "../lib/packages.js";
import { isSignedOut } from "../lib/account-form.js";
import { grantError, money, parseRinggit } from "../lib/billing-view.js";

// Staff tool at /app/admin: find the couple who wrote to us on WhatsApp and activate the package they paid for.
// Only accounts with the admin role get past the server (api/src/routes/admin.ts); this screen also refuses everyone else.
export async function staffView(ctx) {
  const { api, go, show, page, header, signIn, wide } = ctx;
  const back = () => go("/app");
  if (api.user?.role !== "admin") {
    show(page(header("Aktifkan pakej", back), h("p", { class: "muted center pad2" }, "Halaman ini hanya untuk admin.")));
    return;
  }

  const results = h("div", { class: "staff-results" });
  const status = h("p", { class: "muted pad20" });
  const query = h("input", { type: "search", placeholder: "E-mel pasangan, pautan majlis atau ID", autocomplete: "off", "aria-label": "Cari" });

  /** One wedding: who, what they have, and a row per package it could be moved to. */
  function weddingPanel(w) {
    const panel = h("section", { class: "panel" });
    const draw = (wedding) => {
      panel.replaceChildren(
        h("h2", { class: "serif" }, wedding.names),
        h("p", { class: "muted" }, `${wedding.ownerEmail} · ${packageName(wedding.entitlement?.package)}`),
        h("p", { class: "muted" }, wedding.events.length ? wedding.events.map((e) => `/${e.slug}`).join("  ") : "Belum ada majlis"),
        ...(wedding.offers.length ? wedding.offers.map((o) => offerRow(wedding, o)) : [h("p", { class: "muted" }, "Sudah pada pakej tertinggi.")]));
    };

    function offerRow(wedding, o) {
      const amount = h("input", { type: "text", inputmode: "decimal", value: String(o.amountSen / 100), "aria-label": `Jumlah diterima untuk ${o.label} (RM)` });
      const note = h("input", { type: "text", maxlength: 200, placeholder: "Catatan, cth. rujukan pindahan bank", "aria-label": "Catatan" });
      const err = h("p", { class: "err", role: "alert" });
      const btn = h("button", { class: "btn primary" }, `Aktifkan ${o.label}`);
      btn.addEventListener("click", async () => {
        err.textContent = "";
        const sen = parseRinggit(amount.value);
        if (Number.isNaN(sen)) { err.textContent = "Masukkan jumlah dalam ringgit, cth. 79 atau 70.50."; return; }
        const received = sen ?? o.amountSen;
        if (!confirm(`Aktifkan ${o.label} untuk ${wedding.names}?\nJumlah diterima: ${money(received)}.`)) return;
        btn.disabled = true; btn.textContent = "Mengaktifkan…";
        try {
          const res = await api.adminGrant(wedding.id, { package: o.package, ...(sen === null ? {} : { amountSen: sen }), ...(note.value.trim() ? { note: note.value.trim() } : {}) });
          toast("Pakej diaktifkan");
          draw(res.wedding);
        } catch (e) {
          if (isSignedOut(e)) return signIn();
          console.error(e);
          err.textContent = grantError(e);
          btn.disabled = false; btn.textContent = `Aktifkan ${o.label}`;
        }
      });
      return h("div", { class: "offerrow" },
        h("strong", {}, o.label),
        h("label", { class: "field flat" }, "Jumlah diterima (RM)", amount),
        h("label", { class: "field flat" }, "Catatan (pilihan)", note),
        err, btn);
    }

    draw(w);
    return panel;
  }

  async function search() {
    status.textContent = "Mencari…";
    results.replaceChildren();
    try {
      const found = await api.adminSearch(query.value.trim());
      status.textContent = found.length ? `${found.length} majlis perkahwinan${query.value.trim() ? "" : " terbaru"}` : "Tiada yang sepadan.";
      results.replaceChildren(...found.map(weddingPanel));
    } catch (e) {
      if (isSignedOut(e)) return signIn();
      console.error(e);
      status.textContent = e.status === 403 ? "Akaun ini bukan admin." : "Tidak dapat mencari. Cuba lagi.";
    }
  }

  const form = h("form", { class: "panel", onsubmit: (e) => { e.preventDefault(); search(); } },
    h("p", { class: "muted" }, "Cari pasangan yang menghubungi anda di WhatsApp, kemudian aktifkan pakej selepas anda menerima bayaran."),
    query, h("button", { class: "btn light", type: "submit" }, "Cari"));
  show(wide(page(header("Aktifkan pakej", back), form, status, results)));
  search();
}
