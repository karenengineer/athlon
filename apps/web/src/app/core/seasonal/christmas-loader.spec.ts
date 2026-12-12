import {
  CHRISTMAS_SCRIPT_SRC,
  loadChristmasDecorations,
} from "./christmas-loader";

describe("loadChristmasDecorations", () => {
  type XmasWindow = Window & { XMAS_CONFIG?: Record<string, unknown> };
  const scripts = () =>
    document.querySelectorAll(`script[src="${CHRISTMAS_SCRIPT_SRC}"]`);
  const config = () => (window as XmasWindow).XMAS_CONFIG;
  const originalMatchMedia = window.matchMedia;

  afterEach(() => {
    scripts().forEach((script) => script.remove());
    delete (window as XmasWindow).XMAS_CONFIG;
    window.matchMedia = originalMatchMedia;
    window.history.replaceState(null, "", "/");
  });

  const mockMedia = (matches: boolean) => {
    window.matchMedia = vi.fn().mockReturnValue({ matches }) as never;
  };

  it("adds the script once, configured for the desktop logo", () => {
    mockMedia(false);
    window.history.replaceState(null, "", "/hy");
    loadChristmasDecorations(document);
    loadChristmasDecorations(document);
    expect(scripts()).toHaveLength(1);
    expect((scripts()[0] as HTMLScriptElement).defer).toBe(true);
    expect(config()).toEqual({
      hatTarget: ".brand .favicon-logo",
      hatScale: 0.625,
      lights: false,
      snowColor: "#ffffff",
      snowMax: 260,
      snowDensity: 4500,
      snowSpeed: 1.35,
      snowTop: "var(--header-height, 0px)",
    });
  });

  it("puts the hat on the mobile logo at phone widths", () => {
    mockMedia(true);
    loadChristmasDecorations(document);
    expect(config()?.["hatTarget"]).toBe(".mobile-brand");
    expect(window.matchMedia).toHaveBeenCalledWith("(max-width: 860px)");
  });

  it("works where matchMedia is unavailable", () => {
    window.matchMedia = undefined as never;
    expect(() => loadChristmasDecorations(document)).not.toThrow();
    expect(scripts()).toHaveLength(1);
  });

  it("never loads on admin pages", () => {
    window.history.replaceState(null, "", "/admin/orders");
    loadChristmasDecorations(document);
    expect(scripts()).toHaveLength(0);
    expect(config()).toBeUndefined();
  });
});
