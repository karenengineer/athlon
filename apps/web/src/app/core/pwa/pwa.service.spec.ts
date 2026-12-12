import { TestBed } from "@angular/core/testing";
import { SwUpdate, VersionEvent } from "@angular/service-worker";
import { Subject } from "rxjs";
import {
  BeforeInstallPromptEvent,
  INSTALL_DISMISSED_KEY,
  INSTALLED_KEY,
  iosBrowser,
  isIosHomeScreenCapable,
  PwaService,
} from "./pwa.service";

const iphoneSafari =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1";

function fakeInstallEvent(outcome: "accepted" | "dismissed") {
  const event = new Event("beforeinstallprompt", {
    cancelable: true,
  }) as BeforeInstallPromptEvent;
  const prompt = vi.fn().mockResolvedValue(undefined);
  Object.assign(event, {
    prompt,
    userChoice: Promise.resolve({ outcome }),
  });
  return { event, prompt };
}

describe("PwaService", () => {
  afterEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  function create(providers: unknown[] = []) {
    TestBed.configureTestingModule({ providers: providers as never[] });
    return TestBed.inject(PwaService);
  }

  it("offers the browser install dialog and remembers a dismissal", async () => {
    const pwa = create();
    const { event, prompt } = fakeInstallEvent("dismissed");
    window.dispatchEvent(event);

    expect(event.defaultPrevented).toBe(true);
    expect(pwa.install()).toBe("prompt");
    await pwa.promptInstall();
    expect(prompt).toHaveBeenCalledTimes(1);
    expect(pwa.install()).toBe("none");
    expect(Number(localStorage.getItem(INSTALL_DISMISSED_KEY))).toBeGreaterThan(
      0,
    );
  });

  it("remembers an accepted install and does not ask again", async () => {
    const pwa = create();
    const { event } = fakeInstallEvent("accepted");
    window.dispatchEvent(event);
    await pwa.promptInstall();
    expect(pwa.install()).toBe("none");
    expect(Number(localStorage.getItem(INSTALLED_KEY))).toBeGreaterThan(0);

    TestBed.resetTestingModule();
    vi.spyOn(navigator, "userAgent", "get").mockReturnValue(iphoneSafari);
    expect(create().install()).toBe("none");
  });

  it("remembers the appinstalled event", () => {
    const pwa = create();
    window.dispatchEvent(fakeInstallEvent("accepted").event);
    window.dispatchEvent(new Event("appinstalled"));
    expect(pwa.install()).toBe("none");
    expect(localStorage.getItem(INSTALLED_KEY)).not.toBeNull();
  });

  it("stops the iPhone hint once the visitor says it was added", () => {
    vi.spyOn(navigator, "userAgent", "get").mockReturnValue(iphoneSafari);
    const pwa = create();
    expect(pwa.install()).toBe("ios");
    pwa.markInstalled();
    expect(pwa.install()).toBe("none");

    TestBed.resetTestingModule();
    expect(create().install()).toBe("none");
  });

  it("asks again a year after an install was remembered", () => {
    localStorage.setItem(
      INSTALLED_KEY,
      String(Date.now() - 366 * 24 * 60 * 60 * 1000),
    );
    vi.spyOn(navigator, "userAgent", "get").mockReturnValue(iphoneSafari);
    expect(create().install()).toBe("ios");
  });

  it("hides the suggestion when the browser reports the app as installed", async () => {
    const lookup = vi.fn().mockResolvedValue([{ platform: "webapp" }]);
    Object.defineProperty(navigator, "getInstalledRelatedApps", {
      value: lookup,
      configurable: true,
    });
    try {
      const pwa = create();
      window.dispatchEvent(fakeInstallEvent("accepted").event);
      await Promise.resolve();
      await Promise.resolve();
      expect(lookup).toHaveBeenCalled();
      expect(pwa.install()).toBe("none");
      expect(localStorage.getItem(INSTALLED_KEY)).not.toBeNull();
    } finally {
      delete (navigator as { getInstalledRelatedApps?: unknown })
        .getInstalledRelatedApps;
    }
  });

  it("stays quiet for 30 days after a dismissal", () => {
    localStorage.setItem(INSTALL_DISMISSED_KEY, String(Date.now() - 1000));
    const pwa = create();
    window.dispatchEvent(fakeInstallEvent("accepted").event);
    expect(pwa.install()).toBe("none");
  });

  it("asks again once the 30 days have passed", () => {
    localStorage.setItem(
      INSTALL_DISMISSED_KEY,
      String(Date.now() - 31 * 24 * 60 * 60 * 1000),
    );
    const pwa = create();
    window.dispatchEvent(fakeInstallEvent("accepted").event);
    expect(pwa.install()).toBe("prompt");
  });

  it("never suggests installing inside the installed app", () => {
    // jsdom has no matchMedia; the installed app reports standalone mode.
    Object.defineProperty(window, "matchMedia", {
      configurable: true,
      value: () => ({ matches: true }) as MediaQueryList,
    });
    try {
      const pwa = create();
      window.dispatchEvent(fakeInstallEvent("accepted").event);
      expect(pwa.install()).toBe("none");
    } finally {
      delete (window as { matchMedia?: unknown }).matchMedia;
    }
  });

  it("follows the browser's online and offline events", () => {
    const pwa = create();
    window.dispatchEvent(new Event("offline"));
    expect(pwa.online()).toBe(false);
    window.dispatchEvent(new Event("online"));
    expect(pwa.online()).toBe(true);
  });

  it("flags a ready update from the service worker", () => {
    const versionUpdates = new Subject<VersionEvent>();
    const pwa = create([
      {
        provide: SwUpdate,
        useValue: {
          isEnabled: true,
          versionUpdates,
          unrecoverable: new Subject(),
        },
      },
    ]);
    versionUpdates.next({
      type: "VERSION_DETECTED",
      version: { hash: "b" },
    });
    expect(pwa.updateReady()).toBe(false);
    versionUpdates.next({
      type: "VERSION_READY",
      currentVersion: { hash: "a" },
      latestVersion: { hash: "b" },
    });
    expect(pwa.updateReady()).toBe(true);
  });

  it.each([
    [iphoneSafari, 0, true],
    [
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15",
      5,
      true,
    ],
    // Chrome on iPhone (Share → Add to Home Screen works since iOS 16.4).
    [iphoneSafari.replace("Version/18.1", "CriOS/131.0"), 0, true],
    [iphoneSafari.replace("Version/18.1", "FxiOS/133.0"), 0, true],
    [`${iphoneSafari} Instagram 350.0`, 0, false],
    [iphoneSafari.replace("Safari/604.1", "[FBAN/FBIOS;FBAV/490.0]"), 0, false],
    [
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15",
      0,
      false,
    ],
    [
      "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36",
      5,
      false,
    ],
  ])(
    "detects iOS home-screen support for %s (touch %s)",
    (userAgent, touch, expected) => {
      expect(
        isIosHomeScreenCapable({
          userAgent,
          maxTouchPoints: touch,
        } as Navigator),
      ).toBe(expected);
    },
  );

  it.each([
    [iphoneSafari, "safari"],
    [iphoneSafari.replace("Version/18.1", "CriOS/131.0"), "chrome"],
    [iphoneSafari.replace("Version/18.1", "FxiOS/133.0"), "other"],
    [iphoneSafari.replace("Version/18.1", "EdgiOS/131.0"), "other"],
  ] as const)("knows where Share is for %s", (userAgent, browser) => {
    expect(iosBrowser(userAgent)).toBe(browser);
  });
});
