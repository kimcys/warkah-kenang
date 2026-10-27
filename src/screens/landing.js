import { h, icon } from "../lib/dom.js";
import { getStore } from "../lib/store.js";
import { t, langSwitch, getLang } from "../lib/i18n.js";
import { timeLabel } from "../lib/when.js";
import { quizFor } from "../lib/quiz.js";
import { toneOf } from "../lib/frames.js";

// Landing (what a guest sees after scanning the QR): a maroon seal-style header with the couple, the main action
// lifted over its edge, and the latest memories as small tiles.
export function landing({ event, slug, go, rerender }) {
  const { couple } = event;
  const strip = h("div", { class: "strip", "aria-live": "polite" });
  const count = h("span", {}, "0");

  getStore().listMemories(slug, { status: "approved" }).then((items) => {
    count.textContent = String(items.length);
    strip.replaceChildren(
      ...(items.length ? items.slice(0, 8).map(miniTile) : [h("p", { class: "muted pad" }, t("Jadilah yang pertama meninggalkan kenangan."))])
    );
  });

  const hasQuiz = quizFor(event, getStore().getSettings?.(slug)).length > 0;
  const deco = event.theme?.decoration || "minimal";
  const when = [timeLabel(event.time, getLang()), event.venue].filter(Boolean).join(" · ");
  const hero = h("section", { class: `hero${event.coverUrl ? " has-cover" : ""}` },
      h("div", { class: "hero-lang" }, langSwitch(rerender, { dark: true })),
      h("div", { class: "monogram", "aria-hidden": "true" }, h("div", {}, `${couple.first[0]}&${couple.second[0]}`)),
      h("p", { class: "hero-eyebrow" }, `${t("Majlis Perkahwinan")} · ${event.dateLabel}`),
      h("h1", { class: "names" }, couple.first, " ", h("i", {}, "&"), " ", couple.second),
      h("div", { class: "rule" }),
      when ? h("p", { class: "hero-when" }, when) : null,
      h("p", { class: "tagline" }, t("Tinggalkan sedikit kenangan bersama kami")),
      event.welcome ? h("p", { class: "welcome" }, event.welcome) : null,
      event.hashtag ? h("p", { class: "hashtag" }, event.hashtag) : null
  );
  if (event.coverUrl) hero.style.setProperty("--cover", `url(${JSON.stringify(event.coverUrl)})`);
  const main = h("main", { class: `page landing deco-${deco}` },
    hero,
    h("div", { class: "cta" },
      // The API says when the couple has closed uploads (legacy events do not send this, so only an explicit false counts).
      event.uploadsOpen === false
        ? h("p", { class: "closed-note" }, t("Muat naik ditutup. Anda masih boleh melihat dinding kenangan."))
        : h("button", { class: "btn cream big", onclick: () => go(`/${slug}/create`) }, icon("camera"), t("Cipta Kenangan")),
      h("div", { class: `cta-row${hasQuiz ? "" : " one"}` },
        h("button", { class: "btn light", onclick: () => go(`/${slug}/wall`) }, icon("images"), t("Lihat"), " · ", count),
        hasQuiz ? h("button", { class: "btn light", onclick: () => go(`/${slug}/quiz`) }, icon("quiz"), t("Teka Pengantin")) : null)
    ),
    h("section", { class: "recent" },
      h("div", { class: "row" }, h("h2", {}, t("Kenangan setakat ini")), h("a", { class: "link", href: `/${slug}/wall`, onclick: (e) => { e.preventDefault(); go(`/${slug}/wall`); } }, t("Lihat semua"))),
      strip
    ),
    h("img", { class: "credit", src: "/brand/credit-light.png", alt: t("Kad oleh warkah · warkah.web.app") })
  );
  // An optional welcome screen before the page (the couple turns it on in the dashboard). Shown once per visit; the preview forces it.
  const forced = new URLSearchParams(location.search).has("welcome");
  const seenKey = `kenang-welcome-${slug}`;
  let seen = false;
  try { seen = sessionStorage.getItem(seenKey) === "1"; } catch { /* private mode */ }
  if (event.welcomeScreen && (forced || !seen)) {
    const enter = () => {
      try { sessionStorage.setItem(seenKey, "1"); } catch { /* private mode */ }
      screen.classList.add("leaving");
      setTimeout(() => screen.remove(), 500);
    };
    const screen = h("div", { class: "welcome-screen", role: "dialog", "aria-label": t("Selamat datang") },
      h("div", { class: "hero-lang" }, langSwitch(rerender, { dark: true })),
      h("div", { class: "monogram", "aria-hidden": "true" }, h("div", {}, `${couple.first[0]}&${couple.second[0]}`)),
      h("p", { class: "hero-eyebrow" }, `${t("Majlis Perkahwinan")} · ${event.dateLabel}`),
      h("h1", { class: "names" }, couple.first, " ", h("i", {}, "&"), " ", couple.second),
      h("div", { class: "rule" }),
      h("p", { class: "tagline" }, event.welcome || t("Tinggalkan sedikit kenangan bersama kami")),
      when ? h("p", { class: "hero-when" }, when) : null,
      h("button", { class: "btn cream big", onclick: enter }, t("Masuk")));
    if (event.coverUrl) screen.style.setProperty("--cover", `url(${JSON.stringify(event.coverUrl)})`);
    main.append(screen);
  }
  return main;
}

// small tile for the "so far" strip: framed photo, dark clip, or a wish on paper / maroon
function miniTile(m) {
  if (m.type === "photo" || m.type === "strip") return h("div", { class: "mini photo" }, h("img", { src: m.mediaUrl, alt: "", loading: "lazy" }));
  if (m.type === "video" || m.type === "boomerang") return h("div", { class: "mini clip" }, h("span", { class: "playdot" }, icon("play")), h("small", {}, m.type === "video" ? t("Video") : t("Boomerang")));
  if (m.type === "voice") return h("div", { class: "mini wish tone-maroon" }, icon("mic"), h("small", {}, m.name || t("Tetamu")));
  return h("div", { class: `mini wish tone-${toneOf(m)}` }, h("p", {}, `“${m.message}”`), h("small", {}, m.name || t("Tetamu")));
}
