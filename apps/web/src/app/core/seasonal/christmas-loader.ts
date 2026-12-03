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
      // A small hat that sits on top of the 64px / 44px round logo.
      hatScale: 0.6,
      // Minimal look: Santa hat and gentle white snow, no string lights
      // over the content.
      lights: false,
      snowColor: "#ffffff",
      snowMax: 70,
    },
  });
  const script = document.createElement("script");
  script.src = CHRISTMAS_SCRIPT_SRC;
  script.defer = true;
  document.body.appendChild(script);
}
