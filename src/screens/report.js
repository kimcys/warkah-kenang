import { h, icon, toast } from "../lib/dom.js";
import { getStore } from "../lib/store.js";
import { REACTIONS, totalReactions } from "../lib/reactions.js";
import { daysLeft } from "../lib/expiry.js";

// Engagement report: how the day went, from the approved memories. The link can be shared with family: it shows the
// same things the memory wall shows (approved items and guest names), nothing private.
const HOUR = 3600000;
const MY = 8 * HOUR;   // Malaysia time (UTC+8), also for guests who open the link elsewhere
const hourLabel = (hour) => `${hour % 12 || 12}${hour < 12 ? "am" : "pm"}`;
const dayLabel = (day) => new Date(day * 24 * HOUR - MY + 12 * HOUR).toLocaleDateString("ms-MY", { day: "numeric", month: "short", timeZone: "Asia/Kuala_Lumpur" });

export function report({ event, slug, go }) {
  const body = h("div", { class: "report" }, h("p", { class: "muted center" }, "Menyediakan laporan…"));

  getStore().listMemories(slug, { status: "approved" }).then((all) => {
    const guestItems = all.filter((m) => m.source !== "couple");
    const count = (...types) => guestItems.filter((m) => types.includes(m.type)).length;
    const guests = new Map();
    for (const m of guestItems) {
      const name = (m.name || "").trim();
      if (!name) continue;
      const key = name.toLowerCase();
      guests.set(key, { name: guests.get(key)?.name || name, n: (guests.get(key)?.n || 0) + 1, likes: (guests.get(key)?.likes || 0) + totalReactions(m.reactions) });
    }
    const reactionTotals = {};
    for (const m of all) for (const [e, n] of Object.entries(m.reactions || {})) reactionTotals[e] = (reactionTotals[e] || 0) + n;
    const reactionCount = totalReactions(reactionTotals);
    const topEmoji = REACTIONS.filter((e) => reactionTotals[e]).sort((a, b) => reactionTotals[b] - reactionTotals[a])[0];

    // uploads per hour (per day when the memories span more than two days)
    const times = guestItems.map((m) => m.createdAt + MY);
    const spanHours = times.length ? Math.floor(Math.max(...times) / HOUR) - Math.floor(Math.min(...times) / HOUR) + 1 : 0;
    const perDay = spanHours > 48;
    const unit = perDay ? 24 * HOUR : HOUR;
    const buckets = new Map();
    for (const t of times) buckets.set(Math.floor(t / unit), (buckets.get(Math.floor(t / unit)) || 0) + 1);
    const first = times.length ? Math.floor(Math.min(...times) / unit) : 0;
    const last = times.length ? Math.floor(Math.max(...times) / unit) : 0;
    const series = [];
    for (let k = first; k <= last && times.length; k++) series.push([k, buckets.get(k) || 0]);
    const peak = series.reduce((best, cur) => (cur[1] > best[1] ? cur : best), [0, 0]);
    const labelOf = (k) => (perDay ? dayLabel(k) : `${hourLabel(((k % 24) + 24) % 24)}`);
    const peakText = peak[1] ? (perDay ? `${dayLabel(peak[0])}` : `${dayLabel(Math.floor(peak[0] / 24))}, ${hourLabel(((peak[0] % 24) + 24) % 24)}–${hourLabel((((peak[0] + 1) % 24) + 24) % 24)}`) : "";

    const top = [...guests.values()].sort((a, b) => b.n - a.n || b.likes - a.likes).slice(0, 5);
    const liked = [...all].filter((m) => totalReactions(m.reactions) > 0).sort((a, b) => totalReactions(b.reactions) - totalReactions(a.reactions)).slice(0, 6);
    const stat = (n, label) => h("div", {}, h("strong", {}, String(n)), h("span", {}, label));
    const maxBar = Math.max(1, ...series.map(([, n]) => n));
    const labelEvery = Math.ceil(series.length / 8);

    body.replaceChildren(
      h("section", { class: "stats big" },
        stat(guests.size, "tetamu"), stat(guestItems.length, "kenangan"), stat(count("photo", "strip"), "gambar"),
        stat(count("video", "boomerang"), "video"), stat(count("message"), "ucapan"), stat(count("voice"), "nota suara"),
        stat(reactionCount, topEmoji ? `reaksi ${topEmoji}` : "reaksi")),
      h("section", { class: "panel" },
        h("h2", { class: "serif" }, perDay ? "Kenangan setiap hari" : "Kenangan setiap jam"),
        series.length
          ? h("div", {},
              h("div", { class: "bars", role: "img", "aria-label": `Carta bar: kenangan ${perDay ? "setiap hari" : "setiap jam"}. Kemuncak ${peakText}, ${peak[1]} kenangan.` },
                series.map(([k, n]) => h("div", { class: `bar-col${n === peak[1] ? " peak" : ""}`, title: `${labelOf(k)}: ${n}` },
                  h("span", { class: "bar-n" }, n ? String(n) : ""),
                  h("i", { style: `height:${Math.max(n ? 6 : 1, (n / maxBar) * 100)}%` })))),
              h("div", { class: "bar-axis" }, series.map(([k], i) => h("span", {}, i % labelEvery === 0 ? labelOf(k) : ""))),
              h("p", { class: "muted center" }, `Paling meriah: ${peakText} (${peak[1]} kenangan)`))
          : h("p", { class: "muted" }, "Belum ada kenangan.")),
      h("section", { class: "panel" },
        h("h2", { class: "serif" }, "Penyumbang teratas"),
        top.length
          ? h("ol", { class: "rank" }, top.map((g) => h("li", {}, h("strong", {}, g.name), h("span", {}, `${g.n} kenangan${g.likes ? ` · ${g.likes} reaksi` : ""}`))))
          : h("p", { class: "muted" }, "Belum ada penyumbang.")),
      h("section", { class: "panel" },
        h("h2", { class: "serif" }, "Paling disukai"),
        liked.length
          ? h("div", { class: "fav" }, liked.map((m) => h("figure", {},
              m.type === "photo" || m.type === "strip" ? h("img", { src: m.mediaUrl, alt: "", loading: "lazy" })
                : m.type === "video" || m.type === "boomerang" ? h("video", { src: m.mediaUrl, muted: true, playsinline: true, preload: "metadata" })
                : h("blockquote", { class: "serif" }, `“${(m.message || "").slice(0, 90)}${(m.message || "").length > 90 ? "…" : ""}”`),
              h("figcaption", {}, `${m.name || "Tetamu"} · `, REACTIONS.filter((e) => m.reactions?.[e]).map((e) => `${e}${m.reactions[e]}`).join(" ")))))
          : h("p", { class: "muted" }, "Belum ada reaksi."))
    );
  }).catch((err) => { console.error(err); body.replaceChildren(h("p", { class: "muted center" }, "Laporan tidak dapat disediakan.")); });

  const left = daysLeft(event);
  const link = `${location.origin}/${slug}/report`;
  return h("main", { class: "page wallpage" },
    h("header", { class: "bar no-print" },
      h("button", { class: "iconbtn", "aria-label": "Kembali", onclick: () => go(`/${slug}/admin`) }, icon("back")),
      h("h1", { class: "serif" }, "Laporan kenangan")),
    h("section", { class: "album-cover" },
      h("p", { class: "eyebrow" }, "LAPORAN"),
      h("h2", { class: "sheet-names" }, `${event.couple.first} & ${event.couple.second}`),
      h("p", { class: "sheet-date" }, event.dateLabel),
      left !== null ? h("p", { class: "muted" }, `Pautan ini aktif ${left} hari lagi.`) : null),
    h("div", { class: "quick no-print" },
      h("button", { class: "btn light slim", onclick: async () => {
        if (navigator.share) { try { await navigator.share({ title: `Laporan kenangan ${event.couple.first} & ${event.couple.second}`, url: link }); return; } catch (e) { if (e?.name === "AbortError") return; } }
        await navigator.clipboard?.writeText(link); toast("Pautan disalin");
      } }, icon("download"), "Kongsi pautan"),
      h("button", { class: "btn light slim", onclick: () => window.print() }, icon("download"), "Cetak / PDF")),
    body
  );
}
