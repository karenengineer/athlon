import { signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { I18nService } from "../../core/i18n/i18n.service";
import { PwaService } from "../../core/pwa/pwa.service";
import { PwaBanners } from "./pwa-banners";

describe("PwaBanners", () => {
  const pwa = {
    online: signal(true),
    install: signal<"none" | "prompt" | "ios">("none"),
    iosBrowser: signal<"safari" | "chrome" | "other">("safari"),
    updateReady: signal(false),
    promptInstall: vi.fn(),
    dismissInstall: vi.fn(),
    markInstalled: vi.fn(),
    reload: vi.fn(),
  };

  beforeEach(() => {
    pwa.online.set(true);
    pwa.install.set("none");
    pwa.updateReady.set(false);
    pwa.iosBrowser.set("safari");
    vi.clearAllMocks();
    TestBed.configureTestingModule({
      imports: [PwaBanners],
      providers: [{ provide: PwaService, useValue: pwa }],
    });
    TestBed.inject(I18nService).setLocale("en");
  });

  function render(quiet = false, part: "offline" | "floating" = "floating") {
    const fixture = TestBed.createComponent(PwaBanners);
    fixture.componentRef.setInput("quiet", quiet);
    fixture.componentRef.setInput("part", part);
    fixture.detectChanges();
    return {
      fixture,
      el: fixture.nativeElement as HTMLElement,
    };
  }

  it("shows nothing by default", () => {
    expect(render().el.textContent?.trim()).toBe("");
  });

  it("tells the shopper they are offline and the basket is saved", () => {
    pwa.online.set(false);
    pwa.install.set("prompt");
    const { el } = render(false, "offline");
    expect(
      el.querySelector("[data-testid=pwa-offline]")?.textContent,
    ).toContain("You're offline. Your basket is saved");
    // The in-flow offline notice never also renders the floating card.
    expect(el.querySelector("[data-testid=pwa-install]")).toBeNull();
    expect(render().el.querySelector("[data-testid=pwa-offline]")).toBeNull();
  });

  it("offers a reload when a new version is ready", () => {
    pwa.updateReady.set(true);
    pwa.install.set("prompt");
    const { el } = render();
    expect(el.querySelector("[data-testid=pwa-install]")).toBeNull();
    (
      el.querySelector("[data-testid=pwa-update] button") as HTMLElement
    ).click();
    expect(pwa.reload).toHaveBeenCalled();
  });

  it("waits while another card (the cookie banner) is open, then shows one card", async () => {
    pwa.updateReady.set(true);
    pwa.install.set("prompt");
    const fixture = TestBed.createComponent(PwaBanners);
    fixture.componentRef.setInput("held", true);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector("[data-testid=pwa-update]")).toBeNull();
    expect(el.querySelector("[data-testid=pwa-install]")).toBeNull();
    expect(document.body.classList.contains("bottom-card-open")).toBe(false);

    fixture.componentRef.setInput("held", false);
    fixture.detectChanges();
    await fixture.whenStable();
    expect(el.querySelector("[data-testid=pwa-update]")).not.toBeNull();
    expect(el.querySelector("[data-testid=pwa-install]")).toBeNull();
    // The floating buttons are lifted above the card, not drawn over it.
    expect(document.body.classList.contains("bottom-card-open")).toBe(true);

    fixture.destroy();
    expect(document.body.classList.contains("bottom-card-open")).toBe(false);
  });

  it("offers install where the browser supports it, and can be dismissed", () => {
    pwa.install.set("prompt");
    const { el } = render();
    expect(el.textContent).toContain("Install the ATHLON app");
    (
      el.querySelector("[data-testid=pwa-install-button]") as HTMLElement
    ).click();
    expect(pwa.promptInstall).toHaveBeenCalled();
    (
      el.querySelector("[data-testid=pwa-install-dismiss]") as HTMLElement
    ).click();
    expect(pwa.dismissInstall).toHaveBeenCalled();
  });

  it("shows the Share → Add to Home Screen hint on iPhone", () => {
    pwa.install.set("ios");
    const { el } = render();
    expect(el.textContent).toContain("Tap Share, then “Add to Home Screen”");
    expect(el.querySelector("[data-testid=pwa-install-button]")).toBeNull();
  });

  it.each([
    [
      "safari",
      "Tap Share at the bottom of the screen. On iOS 26, tap ••• first.",
      false,
      true,
    ],
    ["chrome", "Tap Share in the address bar at the top.", true, false],
    ["other", "Open the browser menu and tap Share.", false, false],
  ] as const)(
    "shows step-by-step iPhone guide for %s",
    (browser, shareStep, arrow, sheetAtTop) => {
      pwa.install.set("ios");
      pwa.iosBrowser.set(browser);
      const { fixture, el } = render();
      expect(el.querySelector("[data-testid=pwa-ios-guide]")).toBeNull();

      (el.querySelector("[data-testid=pwa-ios-howto]") as HTMLElement).click();
      fixture.detectChanges();
      const guide = el.querySelector("[data-testid=pwa-ios-guide]")!;
      expect(guide.getAttribute("role")).toBe("dialog");
      expect(guide.textContent).toContain("Add ATHLON to your Home Screen");
      expect(
        guide.querySelector("[data-testid=pwa-guide-step-share]")?.textContent,
      ).toBe(shareStep);
      expect(guide.textContent).toContain("“Add to Home Screen”");
      expect(guide.classList.contains("top")).toBe(sheetAtTop);
      expect(el.querySelector(".guide-arrow") !== null).toBe(arrow);

      const done = el.querySelector(
        "[data-testid=pwa-guide-done]",
      ) as HTMLElement;
      expect(done.textContent?.trim()).toBe("I've added it");
      done.click();
      fixture.detectChanges();
      expect(el.querySelector("[data-testid=pwa-ios-guide]")).toBeNull();
      // "I've added it" remembers the home-screen icon: no more asking.
      expect(pwa.markInstalled).toHaveBeenCalledTimes(1);
      expect(pwa.dismissInstall).not.toHaveBeenCalled();
    },
  );

  it("closes the guide with Escape or a tap outside", () => {
    pwa.install.set("ios");
    const { fixture, el } = render();
    const open = () => {
      (el.querySelector("[data-testid=pwa-ios-howto]") as HTMLElement).click();
      fixture.detectChanges();
    };
    open();
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    fixture.detectChanges();
    expect(el.querySelector("[data-testid=pwa-ios-guide]")).toBeNull();
    open();
    (el.querySelector(".guide-backdrop") as HTMLElement).click();
    fixture.detectChanges();
    expect(el.querySelector("[data-testid=pwa-ios-guide]")).toBeNull();
  });

  it("has no How? button where the browser can install directly", () => {
    pwa.install.set("prompt");
    expect(render().el.querySelector("[data-testid=pwa-ios-howto]")).toBeNull();
  });

  it("stays out of the way during checkout", () => {
    pwa.install.set("prompt");
    expect(
      render(true).el.querySelector("[data-testid=pwa-install]"),
    ).toBeNull();
  });
});
