import preset from "./src/design/tailwind-preset.js";
import { guestClasses } from "./src/design/guest-classes.js";

export default {
  presets: [preset],
  content: ["./index.html", "./src/**/*.{js,html}"],
  prefix: "tw-",
  important: ".wk-ui",
  corePlugins: { preflight: false },
  safelist: guestClasses,
};
