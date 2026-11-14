import { rememberHub } from '../lib/guest-navigation.js';
import { guestReading } from '../lib/guest-shell.js';
import { h } from "../lib/dom.js";
import { getStore } from "../lib/store.js";
import { applyTheme } from "../lib/events.js";
import { langSwitch, t, getLang } from "../lib/i18n.js";
import { timeLabel, longDate, isToday } from "../lib/when.js";
import { linerCss, linerFor } from "../lib/envelope.js";
import { statusPage } from "./status.js";

// /w/<wedding link>: one address for a whole wedding (akad, reception...). All its events share one colour set and lining; each card
// has its own cover, name, date, time and place, and only today's event has a filled button.
export function hub({ go, slug, rerender,mount }) {
  let alive=true;mount?.(()=>{alive=false;});const reading=guestReading({slug:`hub-${slug}`,screen:"pick",mount,rerender});
  const root = h("main", { class: "jn wk-ui wk-guest-entry wk-guest-hub" }, h("p", { class: "muted center pad2" }, t("Memuatkan…")));
  const api = getStore().account;
  (async () => {
    let data = null;
    try { data = await api?.loadHub(slug); } catch (e) { console.error(e); }
    if(!alive)return;
    if (!data) { root.replaceWith(statusPage({ kind: "notfound", go, rerender })); return; }
    const { wedding, events } = data;
    applyTheme({ theme: wedding.theme, couple: { first: wedding.partner1, second: wedding.partner2 } });
    const lang = getLang();
    const liner = linerCss(linerFor(wedding.theme?.decoration));
    const card = (e) => {
      const today = isToday(e.date) && !e.closed;
      const cover = h("div", { class: "hb-cover", "aria-hidden": "true" });
      if (e.coverUrl) cover.style.backgroundImage = `url(${JSON.stringify(e.coverUrl)})`; else cover.style.background = liner;
      const when = [longDate(e.date, lang) || e.dateLabel, timeLabel(e.time, lang)].filter(Boolean).join(" · ");
      const info = h("div", { class: "info" },
        h("div", { class: "ttl" }, h("h2", {}, e.name), today ? h("span", { class: "hb-stat live" }, t("Hari ini")) : null),
        when ? h("span", { class: "meta" }, when) : null,
        e.venue ? h("span", { class: "meta" }, e.venue) : null,
        e.closed ? h("span", { class: "hb-stat" }, `${t("Dimeterai")} · ${t("Dinding ini sudah ditutup.")}`) : null,
        today ? h("span", { class: "go" }, t("Buka warkah")) : null);
      const cls = `hb-card${today ? " today" : " compact"}${e.closed ? " shut" : ""}`;
      return e.closed
        ? h("div", { class: cls }, cover, info)
        : h("a", { class: cls, href: `/${e.slug}`, onclick: (ev) => { ev.preventDefault(); rememberHub(e.slug,slug);go(`/${e.slug}`); } }, cover, info);
    };
    root.replaceChildren(
      h("div", { class: "gl-bar" }, h("span", {}), langSwitch(reading.language)),
      h("div", { class: "hb-top" },
        h("span", { class: "eb" }, t("Majlis perkahwinan")),
        h("span", { class: "nm" }, wedding.partner1, " ", h("i", {}, "&"), " ", wedding.partner2),
        h("span", { class: "rl" }),
        h("p", {}, t("Pilih majlis yang anda hadiri."))),
      h("div", { class: "hb-list" }, events.length?events.map(card):h("p",{role:"status"},t("Tiada majlis tersedia melalui pautan ini. Semak kod dengan penganjur."))),h("a",{href:"/join",class:"wk-btn",onclick:e=>{e.preventDefault();go("/join");}},t("Masukkan kod majlis")));reading.restore();
  })();
  return root;
}
