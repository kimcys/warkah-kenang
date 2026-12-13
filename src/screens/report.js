import { displayNames } from "../lib/names.js";
import {venuePublic} from '../lib/venue-reading.js';
import { managementTrail } from "../lib/management-trail.js";
import { managementReturnPath } from "../lib/dashboard-navigation.js";
import { h, icon, toast } from "../lib/dom.js";
import { getStore } from "../lib/store.js";
import { REACTIONS, LEGACY_REACTIONS, totalReactions } from "../lib/reactions.js";
import { daysLeft } from "../lib/expiry.js";
import { t, getLang, langLinks } from "../lib/i18n.js";
import { roughBars } from "../lib/rough-notes.js";
import { countUp } from "../lib/gsap-motion.js";

// Engagement report: how the day went, from the approved memories. The link can be shared with family: it shows the
// same things the memory wall shows (approved items and guest names), nothing private.
const HOUR = 3600000;
const MY = 8 * HOUR;   // Malaysia time (UTC+8), also for guests who open the link elsewhere
const hourLabel = (hour) => `${hour % 12 || 12}${hour < 12 ? "am" : "pm"}`;
const dayLabel = (day) => new Date(day * 24 * HOUR - MY + 12 * HOUR).toLocaleDateString(getLang() === "en" ? "en-MY" : "ms-MY", { day: "numeric", month: "short", timeZone: "Asia/Kuala_Lumpur" });

export function report({ event, slug, go,mount }) {
  let alive=true;mount?.(()=>{alive=false;});
  const v3 = slug === "demo";   // the accepted redesign (one report card: stats, bar charts, link) is for the demo only
  const link = `${location.origin}/${slug}/report`;
  const share = async () => {
    if (navigator.share) { try { await navigator.share({ title: t("Laporan kenangan {names}", { names: `${displayNames(event.couple.first, event.couple.second)}` }), url: link }); return; } catch (e) { if (e?.name === "AbortError") return; } }
    try{if(!navigator.clipboard?.writeText)throw new Error("clipboard_unavailable");await navigator.clipboard.writeText(link);toast(t("Pautan disalin"));}catch{toast(t("Pilih dan salin pautan laporan yang dipaparkan."));}
  };
  const copyLink = async () => { try{if(!navigator.clipboard?.writeText)throw new Error("clipboard_unavailable");await navigator.clipboard.writeText(link);toast(t("Pautan disalin"));}catch{toast(t("Pilih dan salin pautan laporan yang dipaparkan."));} };
  const body = h("div", { class: v3 ? "v3-rp-body" : "report" }, h("p", { class: "muted center" }, t("Menyediakan laporan…")));

  getStore().listMemories(slug, { status: "approved" }).then((rows) => {
    if(!alive)return;const all=venuePublic(rows);
    const guestItems = all.filter((m) => m.source !== "couple");
    const count = (...types) => guestItems.filter((m) => types.includes(m.type)).length;
    const guests = new Map();
    for (const m of guestItems) {
      const name = (m.name || "").trim();
      if (!name) continue;
      const key = name.toLowerCase();
      const g = guests.get(key);
      guests.set(key, { name: g?.name || name, n: (g?.n || 0) + 1, likes: (g?.likes || 0) + totalReactions(m.reactions) });
    }
    const reactionTotals = {};
    for (const m of all) for (const [e, n] of Object.entries(m.reactions || {})) reactionTotals[e] = (reactionTotals[e] || 0) + n;
    const reactionCount = totalReactions(reactionTotals);
    const topEmoji = [...REACTIONS, ...LEGACY_REACTIONS].filter((e) => reactionTotals[e]).sort((a, b) => reactionTotals[b] - reactionTotals[a])[0];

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
    const labelOf = (k) => (perDay ? dayLabel(k) : hourLabel(((k % 24) + 24) % 24));
    const peakText = peak[1] ? (perDay ? dayLabel(peak[0]) : `${hourLabel(((peak[0] % 24) + 24) % 24)}–${hourLabel((((peak[0] + 1) % 24) + 24) % 24)}`) : "";
    const span = times.length && !perDay ? `${hourLabel(((Math.floor(Math.min(...times) / HOUR) % 24) + 24) % 24)} – ${hourLabel(((Math.floor(Math.max(...times) / HOUR) % 24) + 24) % 24)}` : "";

    const top = [...guests.values()].sort((a, b) => b.n - a.n || b.likes - a.likes).slice(0, 5);
    const liked = [...all].filter((m) => totalReactions(m.reactions) > 0).sort((a, b) => totalReactions(b.reactions) - totalReactions(a.reactions)).slice(0, 6);
    const stat = (n, label) => h("div", {}, h("strong", {}, String(n)), h("span", {}, label));
    const maxBar = Math.max(1, ...series.map(([, n]) => n));
    const labelEvery = Math.ceil(series.length / 8);

    if (v3) {
      const kinds = [[t("Foto & jalur"), count("photo", "strip")], [t("Ucapan"), count("message")], [t("Video & boomerang"), count("video", "boomerang")], [t("Nota suara"), count("voice")]].filter(([, n]) => n);
      const maxKind = Math.max(1, ...kinds.map(([, n]) => n));
      const lang = getLang() === "en";
      const bigStat = (n, label) => h("div", { class: "v3-stat v3-rp-stat" }, h("b", {}, String(n)), h("span", {}, label));
      body.replaceChildren(
        h("div", { class: "v3-rp-stats" }, bigStat(guests.size, lang ? "Guests" : "Tetamu"), bigStat(guestItems.length, lang ? "Memories" : t("Kenangan")), bigStat(reactionCount, topEmoji ? t("Reaksi {e}", { e: topEmoji }) : t("Reaksi")), bigStat(count("voice"), t("Nota suara"))),
        h("div", { class: "v3-rp-charts" },
          h("section", { class: "v3-rp-sec" },
            h("div", { class: "v3-rp-sechead" }, h("h3", { class: "v3-t-h3" }, perDay ? t("Mengikut hari") : t("Mengikut jam")), peakText ? h("span", { class: "v3-t-meta" }, t("Paling meriah {x}", { x: peakText })) : null),
            series.length
              ? h("div", {},
                  h("div", { class: "v3-rp-bars", role: "img", "aria-label": t("Carta bar kenangan {by}. Kemuncak {x}, {n} kenangan.", { by: perDay ? t("mengikut hari") : t("mengikut jam"), x: peakText, n: peak[1] }) },
                    series.map(([k, n]) => h("div", { class: `v3-rp-col${n === peak[1] ? " peak" : ""}`, title: `${labelOf(k)}: ${n}` }, h("b", {}, n ? String(n) : ""), h("i", { style: `height:${Math.max(n ? 4 : 1, (n / maxBar) * 100)}%` })))),
                  h("div", { class: "v3-rp-axis" }, series.map(([k], i) => h("span", {}, i % labelEvery === 0 ? labelOf(k) : ""))))
              : h("p", { class: "v3-t-body" }, t("Belum ada kenangan.")),
            span ? h("p", { class: "v3-t-meta" }, t("Kenangan masuk antara {x}", { x: span })) : null),
          h("section", { class: "v3-rp-sec" },
            h("h3", { class: "v3-t-h3" }, t("Mengikut jenis")),
            kinds.length ? kinds.map(([label, n]) => h("div", { class: "v3-rp-kind" }, h("span", {}, label), h("div", { class: "v3-progress" }, h("i", { style: `width:${Math.round((n / maxKind) * 100)}%` })), h("b", {}, String(n)))) : h("p", { class: "v3-t-body" }, t("Belum ada kenangan.")))),
        top.length || liked.length ? h("div", { class: "v3-rp-charts" },
          h("section", { class: "v3-rp-sec" },
            h("h3", { class: "v3-t-h3" }, t("Penyumbang teratas")),
            top.length ? top.map((g, i) => h("div", { class: "v3-rp-top" }, h("span", { class: "v3-rp-rank" }, String(i + 1)), h("strong", {}, g.name), h("span", { class: "v3-t-meta" }, t("{n} kenangan", { n: g.n }) + (g.likes ? t(" · {n} reaksi", { n: g.likes }) : "")))) : h("p", { class: "v3-t-body" }, t("Belum ada penyumbang."))),
          h("section", { class: "v3-rp-sec" },
            h("h3", { class: "v3-t-h3" }, t("Paling disukai")),
            liked.length
              ? h("div", { class: "v3-rp-fav" }, liked.slice(0, 4).map((m) => h("figure", {},
                  m.type === "photo" || m.type === "strip" ? h("img", { src: m.mediaUrl, alt: "", loading: "lazy" })
                    : m.type === "video" || m.type === "boomerang" ? h("video", { src: m.mediaUrl, muted: true, playsinline: true, preload: "metadata" })
                    : h("blockquote", {}, `“${(m.message || "").slice(0, 90)}${(m.message || "").length > 90 ? "…" : ""}”`),
                  h("figcaption", {}, `${m.name || t("Tetamu")} · `, [...REACTIONS, ...LEGACY_REACTIONS].filter((e) => m.reactions?.[e]).map((e) => `${e}${m.reactions[e]}`).join(" "))))) : h("p", { class: "v3-t-body" }, t("Belum ada reaksi.")))) : null,
        h("section", { class: "v3-rp-link no-print" },
          h("label", { for: "v3-rp-lnk" }, t("Pautan laporan")),
          h("div", { class: "v3-rp-linkrow" }, h("input", { id: "v3-rp-lnk", class: "v3-input", type: "text", readonly: true, value: link }), h("button", { type: "button", class: "v3-btn v3-btn-secondary", onclick: copyLink }, icon("copy"), t("Salin pautan"))),
          h("span", { class: "v3-t-meta" }, t("Sesiapa yang ada pautan boleh melihat ringkasan ini. Foto peribadi tidak dipaparkan."))));
      const stopBars = roughBars(body.querySelectorAll(".v3-rp-col")); mount?.(stopBars); countUp([...body.querySelectorAll(".v3-rp-stat *")].filter((n) => !n.children.length));
      return;
    }
    body.replaceChildren(
      h("section", { class: "rstrip" },
        stat(guests.size, getLang() === "en" ? "Guests" : "Tetamu"), stat(guestItems.length, getLang() === "en" ? "Memories" : t("Kenangan")), stat(reactionCount, topEmoji ? t("Reaksi {e}", { e: topEmoji }) : t("Reaksi")), stat(count("voice"), t("Suara"))),
      h("section", { class: "rsec" },
        h("div", { class: "rsechead" }, h("h2", {}, perDay ? t("Mengikut hari") : t("Mengikut jam")), peakText ? h("span", {}, t("Paling meriah {x}", { x: peakText })) : null),
        series.length
          ? h("div", {},
              h("div", { class: "bars", role: "img", "aria-label": t("Carta bar kenangan {by}. Kemuncak {x}, {n} kenangan.", { by: perDay ? t("mengikut hari") : t("mengikut jam"), x: peakText, n: peak[1] }) },
                series.map(([k, n]) => h("div", { class: `bar-col${n === peak[1] ? " peak" : ""}`, title: `${labelOf(k)}: ${n}` },
                  h("span", { class: "bar-n" }, n ? String(n) : ""), h("i", { style: `height:${Math.max(n ? 6 : 1, (n / maxBar) * 100)}%` })))),
              h("div", { class: "bar-axis" }, series.map(([k], i) => h("span", {}, i % labelEvery === 0 ? labelOf(k) : ""))))
          : h("p", { class: "muted" }, t("Belum ada kenangan.")),
        span ? h("p", { class: "muted center" }, t("Kenangan masuk antara {x}", { x: span })) : null),
      h("section", { class: "rsec" },
        h("h2", {}, t("Penyumbang teratas")),
        top.length ? top.map((g, i) => h("div", { class: "toprow" }, h("span", { class: "rank" }, String(i + 1)), h("strong", {}, g.name), h("span", { class: "tsub" }, t("{n} kenangan", { n: g.n }) + (g.likes ? t(" · {n} reaksi", { n: g.likes }) : "")))) : h("p", { class: "muted" }, t("Belum ada penyumbang."))),
      h("section", { class: "rsec" },
        h("h2", {}, t("Paling disukai")),
        liked.length
          ? h("div", { class: "fav" }, liked.map((m) => h("figure", {},
              m.type === "photo" || m.type === "strip" ? h("img", { src: m.mediaUrl, alt: "", loading: "lazy" })
                : m.type === "video" || m.type === "boomerang" ? h("video", { src: m.mediaUrl, muted: true, playsinline: true, preload: "metadata" })
                : h("blockquote", {}, `“${(m.message || "").slice(0, 90)}${(m.message || "").length > 90 ? "…" : ""}”`),
              h("figcaption", {}, `${m.name || t("Tetamu")} · `, [...REACTIONS, ...LEGACY_REACTIONS].filter((e) => m.reactions?.[e]).map((e) => `${e}${m.reactions[e]}`).join(" ")))))
          : h("p", { class: "muted" }, t("Belum ada reaksi.")))
    );
    const stopBars = roughBars(body.querySelectorAll(".bar-col")); mount?.(stopBars);
  }).catch((err) => { console.error(err); body.replaceChildren(h("p", { class: "muted center" }, t("Laporan tidak dapat disediakan."))); });

  const left = daysLeft(event);
  const dateLong = (() => { try { return new Date(`${event.date}T12:00:00+08:00`).toLocaleDateString(getLang() === "en" ? "en-MY" : "ms-MY", { day: "numeric", month: "long", year: "numeric" }); } catch { return event.dateLabel; } })();
  if (v3) return h("main", { class: "page reportpage wk-ui wk-tool-page v3-rp" },
    managementTrail({ slug, go, current: t("Laporan kenangan"), tab: new URLSearchParams(location.search).get("returnTab") || (new URLSearchParams(location.search).has("setup") ? "persediaan" : "ringkasan") }),
    h("header", { class: "v3-rp-head no-print" }, h("h1", {}, t("Laporan kenangan")),
      h("div", { class: "v3-rp-actions" }, langLinks(),
        h("button", { type: "button", class: "v3-btn v3-btn-secondary", onclick: share }, icon("share"), t("Kongsi")),
        h("button", { type: "button", class: "v3-btn v3-btn-primary", onclick: () => window.print() }, icon("print"), t("Cetak")))),
    h("article", { class: "v3-card v3-rp-card" },
      h("div", { class: "v3-rp-title" },
        h("span", { class: "v3-eyebrow" }, t("Laporan Kenangan")),
        h("h2", {}, `${displayNames(event.couple.first, event.couple.second)}`),
        h("span", { class: "v3-t-body v3-rp-date" }, dateLong),
        left !== null ? h("span", { class: "v3-t-meta" }, t("Pautan ini aktif {n} hari lagi.", { n: left })) : null),
      body));
  return h("main", { class: "page reportpage wk-ui wk-tool-page" },
    managementTrail({ slug, go, current: t("Laporan kenangan"), tab: new URLSearchParams(location.search).get("returnTab") || (new URLSearchParams(location.search).has("setup") ? "persediaan" : "ringkasan") }),
    h("header", { class: "bar no-print" }, h("button", { class: "iconbtn", "aria-label": t("Kembali"), onclick: () => go(managementReturnPath(slug, { returnTo: new URLSearchParams(location.search).get("returnTo"), returnTab: new URLSearchParams(location.search).get("returnTab"), setup: new URLSearchParams(location.search).has("setup") })) }, icon("back")), h("h1", {}, t("Laporan kenangan")), langLinks()),
    h("section", { class: "rhead" },
      h("p", { class: "eyebrow" }, t("Laporan Kenangan")),
      h("h2", {}, `${displayNames(event.couple.first, event.couple.second)}`),
      h("p", { class: "rdate" }, dateLong),
      left !== null ? h("p", { class: "muted" }, t("Pautan ini aktif {n} hari lagi.", { n: left })) : null,
      h("div", { class: "rbtns no-print" },
        h("button", { class: "btn light slim", onclick: async () => {
          if (navigator.share) { try { await navigator.share({ title: t("Laporan kenangan {names}", { names: `${displayNames(event.couple.first, event.couple.second)}` }), url: link }); return; } catch (e) { if (e?.name === "AbortError") return; } }
          try{if(!navigator.clipboard?.writeText)throw new Error("clipboard_unavailable");await navigator.clipboard.writeText(link);toast(t("Pautan disalin"));}catch{toast(t("Pilih dan salin pautan laporan yang dipaparkan."));}
        } }, icon("share"), t("Kongsi")),
        h("button", { class: "btn light slim", onclick: () => window.print() }, icon("download"), t("Cetak")),h("input",{type:"text",readonly:true,value:link,"aria-label":t("Pautan laporan")}))),
    body
  );
}
