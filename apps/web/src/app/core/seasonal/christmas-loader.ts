/** Desktop shows `.brand`; at 860px and below the header shows `.mobile-brand`. */
const MOBILE_HEADER = "(max-width: 860px)";
export const CHRISTMAS_SCRIPT_SRC = "/christmas.js";

/**
 * Adds the seasonal decorations script (public/christmas.js) to the page,
 * configured for the ATHLON header. The script itself decides whether it is
 * the season (Dec 1 – Jan 10, or ?xmas=1). Never on admin pages.
 */
export function loadChristmasDecorations(document: Document): void {
  const window = document.defaultView;
  if (!window || window.location.pathname.startsWith("/admin")) return;
  if (document.querySelector(`script[src="${CHRISTMAS_SCRIPT_SRC}"]`)) return;
  const mobile = window.matchMedia?.(MOBILE_HEADER).matches ?? false;
  Object.assign(window, {
    XMAS_CONFIG: {
      hatTarget: mobile ? ".mobile-brand" : ".brand .favicon-logo",
      // 40px hat on the 64px desktop logo (30px minimum on mobile).
      hatScale: 0.625,
      // Santa hat and heavy white snow (≈2.5× the script's default
      // density, 35% faster), no string lights over the content.
      lights: false,
      snowColor: "#ffffff",
      snowMax: 260,
      snowDensity: 4500,
      snowSpeed: 1.35,
      // Snow starts under the fixed header. A see-through layer covering
      // the very top of the screen makes iPhone Safari (iOS 26) show the
      // page through its top bar instead of matching the black header.
      snowTop: "var(--header-height, 0px)",
    },
  });
  const script = document.createElement("script");
  script.src = CHRISTMAS_SCRIPT_SRC;
  script.defer = true;
  document.body.appendChild(script);
}
