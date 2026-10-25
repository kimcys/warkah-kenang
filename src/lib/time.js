import { t } from "./i18n.js";

/** "baru sahaja", "5 min", "3 j", "2 hari": how long ago, short enough for a card footer. */
export function ago(ms, now = Date.now()) {
  const min = Math.floor((now - ms) / 60000);
  if (min < 1) return t("baru sahaja");
  if (min < 60) return t("{n} min", { n: min });
  const hr = Math.floor(min / 60);
  if (hr < 24) return t("{n} j", { n: hr });
  return t("{n} hari", { n: Math.floor(hr / 24) });
}
