import { h, icon, toast } from "../lib/dom.js";
import { getStore } from "../lib/store.js";
import { memoryCard } from "./wall.js";

// Couple's page: approve / reject what guests added, download the approved ones.
// DEMO: open to anyone on this phone. In production this sits behind Firebase sign-in (owners of events/<slug>).
export function admin({ event, slug, go }) {
  const list = h("div", { class: "wall" });
  const store = getStore();
  const bar = h("div", { class: "note" });

  const load = async () => {
    const all = await store.listMemories(slug);
    const pending = all.filter((m) => m.status === "pending");
    const approved = all.filter((m) => m.status === "approved");
    bar.textContent = `${pending.length} menunggu kelulusan · ${approved.length} diluluskan`;
    const act = (m, status, label) => h("button", { class: `btn slim ${status === "approved" ? "primary" : "light"}`, onclick: async () => { await store.setStatus(slug, m.id, status); toast(status === "approved" ? "Diluluskan" : "Ditolak"); load(); } }, label);
    list.replaceChildren(
      ...(pending.length
        ? pending.map((m) => memoryCard(m, { actions: [act(m, "approved", "Luluskan"), act(m, "rejected", "Tolak")] }))
        : [h("p", { class: "muted" }, "Tiada kenangan menunggu kelulusan.")]),
      ...(approved.length ? [h("h2", { class: "serif full" }, "Diluluskan"), ...approved.map((m) => memoryCard(m, { actions: [h("a", { class: "btn light slim", href: m.mediaUrl, download: `kenangan-${m.id.slice(0, 6)}.jpg` }, icon("download"), "Muat turun")] }))] : [])
    );
  };
  load();

  return h("main", { class: "page wallpage" },
    h("header", { class: "bar" },
      h("button", { class: "iconbtn", "aria-label": "Kembali", onclick: () => go(`/${slug}`) }, icon("back")),
      h("h1", { class: "serif" }, "Dashboard Pasangan")
    ),
    bar,
    h("p", { class: "muted center" }, "Mod demo: tanpa log masuk. Versi sebenar memerlukan log masuk pasangan."),
    list
  );
}
