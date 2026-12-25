import settings from "./settings.js";
import editor from "./editor.js";
import freePlan from "./free-plan.js";
import navigation from "./navigation.js";
import setup from "./setup.js";
// The couple's screens, translated in parts so each part can be written and checked on its own. Merged into the English dictionary by i18n-en.js.
import admin from "./admin.js";
import account from "./account.js";
import billing from "./billing.js";
import tools from "./tools.js";
import reports from "./reports.js";
import ownerRedesign from "./owner-redesign.js";
import dashboardRedesign from "./dashboard-redesign.js";
import pwa from "./pwa.js";
export default { ...pwa, ...settings, ...editor, ...freePlan, ...navigation, ...setup, ...admin, ...account, ...billing, ...tools, ...reports, ...ownerRedesign, ...dashboardRedesign };
