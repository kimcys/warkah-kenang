import { guestDestination } from '../lib/guest-navigation.js';
import { guestHeader } from '../lib/guest-shell.js';
import { recoveryLink } from "../lib/upload-recovery.js";
import { h } from "../lib/dom.js";
import { t, langSwitch } from "../lib/i18n.js";
import { envelope, linerFor, initialsOf } from "../lib/envelope.js";

// Guest wall access states. Local recovery remains accessible independently of publication or event availability.
export function statusPage({ kind = "notfound", event, slug = event?.slug, go, rerender }) {
  const recover=path=>go(guestDestination(slug,"create",`${location.pathname}${location.search}`)+"?recovery=1");
  const bar = h("div", { class: "gl-bar" }, h("span", {}), langSwitch(rerender || (() => location.reload())));
  if (kind === "sealed") {
    const names = `${event.couple.first} & ${event.couple.second}`;
    const env = envelope({ initials: initialsOf(event.couple.first, event.couple.second), liner: linerFor(event.theme?.decoration), state: "returned", letter: { eyebrow: event.name, names: [event.couple.first, event.couple.second], line: "" } });
    const closing=env.play("close"); // the words are on the page from the start; the envelope seals beside them
    const page=h("main", { class: "st" }, guestHeader({event,slug,go,onLanguage:rerender}),
      h("div", { class: "st-body st-sealed" },
        env.el,
        h("h1", {}, t("Dimeterai")),
        h("span", { class: "rl" }),
        h("p", { class: "plain" }, t("Dinding ini sudah ditutup.")),
        h("p", { class: "thanks" }, t("Terima kasih kerana meraikan {names}. Tempoh perkongsian majlis ini telah tamat.", { names })), recoveryLink({ slug, go:recover })));page.cleanup=()=>closing.cancel();return page;
  }
  return h("main", { class: "st" }, bar,
    h("div", { class: "st-body" },
      h("div", { class: "st-ring", "aria-hidden": "true" }),
      h("h1", {}, t("Warkah ini tidak dijumpai")),
      h("p", { class: "lead" }, t("Pautan mungkin tersalah eja, atau majlis ini belum dibuka.")),
      h("button", { class: "btn primary", onclick: () => go("/join") }, t("Masukkan kod majlis")), slug ? recoveryLink({ slug, go:recover }) : null));
}
