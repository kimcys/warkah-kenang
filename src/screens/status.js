import { displayNames } from "../lib/names.js";
import { recoveryLink } from "../lib/upload-recovery.js";
import { h } from "../lib/dom.js";
import { REMOVAL_DAYS } from "../../shared/access.ts";
import { t, langSwitch } from "../lib/i18n.js";
import { envelope, linerFor, initialsOf } from "../lib/envelope.js";

// Guest wall access states. Local recovery remains accessible independently of publication or event availability.
export function statusPage({ kind = "notfound", event, slug = event?.slug, go, rerender }) {
  const bar = h("div", { class: "gl-bar" }, h("span", {}), langSwitch(rerender || (() => location.reload())));
  if (kind === "sealed") {
    const names = `${displayNames(event.couple.first, event.couple.second)}`;
    const env = envelope({ initials: initialsOf(event.couple.first, event.couple.second), liner: linerFor(event.theme?.decoration), state: "returned", letter: { eyebrow: event.name, names: [event.couple.first, event.couple.second], line: "" } });
    env.play("close"); // the words are on the page from the start; the envelope seals beside them
    return h("main", { class: "st" }, bar,
      h("div", { class: "st-body st-sealed" },
        env.el,
        h("h1", {}, t("Dimeterai")),
        h("span", { class: "rl" }),
        h("p", { class: "plain" }, t("Dinding ini sudah ditutup.")),
        h("p", { class: "thanks" }, t("Terima kasih kerana meraikan {names}. Tempoh perkongsian majlis ini telah tamat.", { names })), recoveryLink({ slug, go })));
  }
  // the event existed, but its data was deleted automatically REMOVAL_DAYS after its date (api/src/lib/cleanup.ts)
  if (kind === "removed") {
    return h("main", { class: "st" }, bar,
      h("div", { class: "st-body" },
        h("div", { class: "st-ring", "aria-hidden": "true" }),
        h("h1", {}, t("Majlis ini telah dipadam")),
        h("p", { class: "lead" }, t("Semua kenangan majlis ini dipadam secara automatik {n} hari selepas tarikh majlis.", { n: REMOVAL_DAYS })),
        h("button", { class: "btn primary", onclick: () => go("/join") }, t("Masukkan kod majlis")), slug ? recoveryLink({ slug, go }) : null));
  }
  return h("main", { class: "st" }, bar,
    h("div", { class: "st-body" },
      h("div", { class: "st-ring", "aria-hidden": "true" }),
      h("h1", {}, t("Warkah ini tidak dijumpai")),
      h("p", { class: "lead" }, t("Pautan mungkin tersalah eja, atau majlis ini belum dibuka.")),
      h("button", { class: "btn primary", onclick: () => go("/join") }, t("Masukkan kod majlis")), slug ? recoveryLink({ slug, go }) : null));
}
