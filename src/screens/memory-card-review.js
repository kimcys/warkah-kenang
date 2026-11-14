// Development-only preview of actual memories in this browser's existing demo store.
import { h } from "../lib/dom.js";
import { getStore } from "../lib/store.js";
import { loadEvent } from "../lib/events.js";
import { memoryCard } from "../lib/memory-card.js";
import { langSwitch, t } from "../lib/i18n.js";

export async function memoryCardReview() {
  const root = h("main", { class: "wk-ui wk-memory-review", style: "padding:24px;background:#FBF7F0;min-height:100vh" });
  const event = await loadEvent("demo"), memories = await getStore().listMemories("demo");
  const cards = memories.map(memory => memoryCard(memory, { event }));
  root.append(h("header", {}, h("h1", { class: "wk-page-title" }, "MemoryCard · local demo"), langSwitch(() => location.reload()),
    h("p", {}, t("Mod demo: perubahan disimpan dalam pelayar ini sahaja.")), h("a", { href: "/demo/wall" }, t("Lihat kenangan tetamu"))),
    h("div", { style: "display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr));gap:32px;margin-top:32px;align-items:start" }, cards.map(card => card.el)));
  root.cleanup = () => cards.forEach(card => card.dispose()); return root;
}
