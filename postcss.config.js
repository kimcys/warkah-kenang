import tailwindcss from "tailwindcss";
import autoprefixer from "autoprefixer";

// Tailwind's transform/ring defaults are needed even with Preflight disabled. Limit those
// variable initializers to the opt-in root as well; nothing is added to legacy animations.
export function scopedTailwindDefaults() {
  return {
    postcssPlugin: "warkah-scoped-tailwind-defaults",
    Once(root) {
      root.walkRules((rule) => {
        if (!rule.nodes?.length || !rule.nodes.every((node) => node.type === "decl" && node.prop.startsWith("--tw-"))) return;
        if (rule.selector === "*, ::before, ::after") {
          rule.selector = ".wk-ui, .wk-ui *, .wk-ui::before, .wk-ui::after, .wk-ui *::before, .wk-ui *::after";
        } else if (rule.selector === "::backdrop") rule.selector = ".wk-ui::backdrop";
      });
    },
  };
}

export default { plugins: [tailwindcss(), scopedTailwindDefaults(), autoprefixer()] };
