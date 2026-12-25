import guestShell from '../../src/lib/guest-shell.js?raw';
import quizScreen from '../../src/screens/quiz.js?raw';
import uploadRecovery from "../../src/lib/upload-recovery.js?raw";
import shelf from "../../src/lib/shelf.js?raw";
import managementTrail from "../../src/lib/management-trail.js?raw";
import setupChecklist from "../../src/lib/setup-checklist.js?raw";
import readyView from "../../src/lib/ready-view.js?raw";
import { describe, expect, it } from "vitest";
import EN from "../../src/lib/i18n-en.js";
import accountForm from "../../src/lib/account-form.js?raw";
import accountScreen from "../../src/screens/account.js?raw";
import adminScreen from "../../src/screens/admin.js?raw";
import billingScreen from "../../src/screens/billing.js?raw";
import billingView from "../../src/lib/billing-view.js?raw";
import confirmLib from "../../src/lib/confirm.js?raw";
import wallScreen from "../../src/screens/wall.js?raw";
import landingScreen from "../../src/screens/landing.js?raw";
import joinScreen from "../../src/screens/join.js?raw";
import hubScreen from "../../src/screens/hub.js?raw";
import statusScreen from "../../src/screens/status.js?raw";
import createScreen from "../../src/screens/create.js?raw";
import marketingScreen from "../../src/screens/marketing.js?raw";
import coverCrop from "../../src/screens/cover-crop.js?raw";
import editForm from "../../src/lib/edit-form.js?raw";
import editScreen from "../../src/screens/edit.js?raw";
import exportLib from "../../src/lib/export.js?raw";
import keepsakeScreen from "../../src/screens/keepsake.js?raw";
import reelLib from "../../src/lib/reel.js?raw";
import reportScreen from "../../src/screens/report.js?raw";
import signinScreen from "../../src/screens/signin.js?raw";
import standeeScreen from "../../src/screens/standee.js?raw";
import staffScreen from "../../src/screens/staff.js?raw";
import themesLib from "../../src/lib/themes.js?raw";
import ownerShell from "../../src/lib/owner-shell.js?raw";
import ownerEvents from "../../src/lib/owner-events.js?raw";
import createWizard from "../../src/lib/create-wizard.js?raw";
import memoryReview from "../../src/lib/memory-review.js?raw";
import stripEditor from "../../src/lib/strip-editor.js?raw";
import captureWorkspace from "../../src/lib/capture-workspace.js?raw";
import memoryCard from "../../src/lib/memory-card.js?raw";
import pwaLib from "../../src/lib/pwa.js?raw";
import voiceMerge from "../../src/lib/voice-merge.js?raw";

// Every text the couple's screens wrap in t("...") must have an English line, or the English interface silently shows Malay.
const FILES: Record<string, string> = {
  "lib/guest-shell.js":guestShell,"screens/quiz.js":quizScreen,"lib/memory-card.js": memoryCard, "lib/capture-workspace.js": captureWorkspace, "lib/strip-editor.js": stripEditor, "lib/memory-review.js": memoryReview,
  "lib/pwa.js": pwaLib, "lib/owner-shell.js": ownerShell, "lib/owner-events.js": ownerEvents, "lib/create-wizard.js": createWizard,
  "lib/upload-recovery.js": uploadRecovery, "lib/setup-checklist.js": setupChecklist, "lib/ready-view.js": readyView,
  "screens/account.js": accountScreen, "screens/admin.js": adminScreen, "screens/billing.js": billingScreen, "screens/cover-crop.js": coverCrop,
  "screens/edit.js": editScreen, "screens/keepsake.js": keepsakeScreen, "screens/report.js": reportScreen, "screens/signin.js": signinScreen,
  "screens/standee.js": standeeScreen, "screens/staff.js": staffScreen, "lib/account-form.js": accountForm, "lib/billing-view.js": billingView,
  "lib/edit-form.js": editForm, "lib/export.js": exportLib, "lib/reel.js": reelLib, "lib/themes.js": themesLib, "lib/voice-merge.js": voiceMerge, "lib/confirm.js": confirmLib, "screens/wall.js": wallScreen,
  "screens/landing.js": landingScreen, "screens/join.js": joinScreen, "screens/hub.js": hubScreen, "screens/status.js": statusScreen, "screens/create.js": createScreen, "screens/marketing.js": marketingScreen
};
const KEY = /\bt\(\s*(["'`])((?:\\.|(?!\1)[^\\\n])*)\1/g;
/** Source without its comments (a comment that mentions t("...") must not count as a translated string). */
function withoutComments(src: string): string {
  let out = "", quote = "";
  for (let i = 0; i < src.length; i++) {
    const c = src[i], next = src[i + 1];
    if (quote) { out += c; if (c === "\\") { out += next ?? ""; i++; } else if (c === quote) quote = ""; continue; }
    if (c === '"' || c === "'" || c === "`") { quote = c; out += c; continue; }
    if (c === "/" && next === "/") { while (i < src.length && src[i] !== "\n") i++; out += "\n"; continue; }
    if (c === "/" && next === "*") { i += 2; while (i < src.length && !(src[i] === "*" && src[i + 1] === "/")) i++; i++; continue; }
    out += c;
  }
  return out;
}
const unescape = (s: string) => s.replace(/\\(["'`\\])/g, "$1").replace(/\\n/g, "\n");

describe("the couple's screens are fully translated", () => {
  for (const [name, src] of Object.entries(FILES)) {
    it(name, () => {
      const keys = [...withoutComments(src).matchAll(KEY)].map((m) => unescape(m[2]));
      expect(keys.filter((k) => k.includes("${")), "use {name} placeholders, not template expressions").toEqual([]);
      const missing = keys.filter((k) => k.trim().length > 1 && !(k in (EN as Record<string, string>)));
      expect([...new Set(missing)]).toEqual([]);
    });
  }
  it("really scans the screens (guards against a regex that silently matches nothing)", () => {
    const total = Object.values(FILES).reduce((n, src) => n + [...withoutComments(src).matchAll(KEY)].length, 0);
    expect(total).toBeGreaterThan(400);
  });
  it("keeps placeholders the same in Malay and English", () => {
    const bad: string[] = [];
    for (const [ms, en] of Object.entries(EN as Record<string, string>)) {
      const a = (ms.match(/\{\w+\}/g) || []).sort().join(), b = (en.match(/\{\w+\}/g) || []).sort().join();
      if (a !== b) bad.push(`${ms} => ${en}`);
    }
    expect(bad).toEqual([]);
  });
});
