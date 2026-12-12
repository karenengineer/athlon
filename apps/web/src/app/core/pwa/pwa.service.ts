import { DOCUMENT, isPlatformBrowser } from "@angular/common";
import {
  DestroyRef,
  inject,
  Injectable,
  PLATFORM_ID,
  signal,
} from "@angular/core";
import { SwUpdate, VersionEvent } from "@angular/service-worker";

/** How long a dismissed install suggestion stays hidden. */
export const INSTALL_DISMISS_MS = 30 * 24 * 60 * 60 * 1000;
export const INSTALL_DISMISSED_KEY = "athlon_pwa_install_dismissed_v1";
/** Set once the app is known (or said) to be on the home screen / installed. */
export const INSTALLED_KEY = "athlon_pwa_installed_v1";
/** How long "installed" silences the suggestion (it may get removed later). */
export const INSTALLED_MS = 365 * 24 * 60 * 60 * 1000;

/** Chrome/Edge/Android event; not in the DOM typings. */
export interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  readonly userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

/**
 * iPhone/iPad browsers that can add a site to the home screen from their Share
 * menu (Safari, and Chrome/Edge/Firefox since iOS 16.4). iOS has no install
 * event, so these get a hint. In-app browsers (Instagram, Facebook, ...) cannot.
 */
export function isIosHomeScreenCapable(navigator: Navigator): boolean {
  const agent = navigator.userAgent;
  const ios =
    /iPad|iPhone|iPod/.test(agent) ||
    // iPadOS 13+ reports itself as a Mac with touch.
    (agent.includes("Macintosh") && navigator.maxTouchPoints > 1);
  if (!ios || !/Safari\//.test(agent)) return false;
  return !/FBAN|FBAV|FB_IAB|Instagram|Line\/|Twitter|TikTok|Snapchat|GSA\//.test(
    agent,
  );
}

/** Where the Share button lives differs per iOS browser. */
export type IosBrowser = "safari" | "chrome" | "other";

export function iosBrowser(userAgent: string): IosBrowser {
  if (/CriOS\//.test(userAgent)) return "chrome";
  if (/FxiOS|EdgiOS|OPiOS|YaBrowser|DuckDuckGo/.test(userAgent)) return "other";
  return "safari";
}

/**
 * Install suggestion, connectivity and new-version state for the storefront.
 * Everything here is browser-only; on the server it stays inert.
 */
@Injectable({ providedIn: "root" })
export class PwaService {
  private readonly document = inject(DOCUMENT);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  // Absent in tests and whenever the service worker is not provided.
  private readonly updates = inject(SwUpdate, { optional: true });
  private installEvent: BeforeInstallPromptEvent | null = null;

  /** False only when the browser reports no connection. */
  readonly online = signal(true);
  /** "prompt": the browser can install; "ios": show the Share hint. */
  readonly install = signal<"none" | "prompt" | "ios">("none");
  /** Set with install "ios": which step-by-step guide to show. */
  readonly iosBrowser = signal<IosBrowser>("safari");
  readonly updateReady = signal(false);

  constructor() {
    const window = this.document.defaultView;
    if (!this.browser || !window) return;
    const destroyRef = inject(DestroyRef);
    const listen = (target: EventTarget, type: string, fn: EventListener) => {
      target.addEventListener(type, fn);
      destroyRef.onDestroy(() => target.removeEventListener(type, fn));
    };

    this.online.set(window.navigator.onLine !== false);
    listen(window, "online", () => this.online.set(true));
    listen(window, "offline", () => this.online.set(false));

    // Opened as the installed app: remember it for this browser's storage
    // (shared with the browser tab on Android and desktop; iPhone keeps the
    // home-screen app's storage separate, so there the visitor tells us).
    if (this.standalone()) this.markInstalled();
    if (
      !this.standalone() &&
      !this.recently(INSTALL_DISMISSED_KEY, INSTALL_DISMISS_MS) &&
      !this.recently(INSTALLED_KEY, INSTALLED_MS)
    ) {
      listen(window, "beforeinstallprompt", (event) => {
        // Keep the browser's mini-infobar quiet; we offer our own button.
        event.preventDefault();
        this.installEvent = event as BeforeInstallPromptEvent;
        this.install.set("prompt");
      });
      if (isIosHomeScreenCapable(window.navigator)) {
        this.iosBrowser.set(iosBrowser(window.navigator.userAgent));
        this.install.set("ios");
      }
      void this.checkInstalledRelatedApps(window.navigator);
    }
    listen(window, "appinstalled", () => this.markInstalled());

    const updates = this.updates;
    if (updates?.isEnabled) {
      const subscription = updates.versionUpdates.subscribe(
        (event: VersionEvent) => {
          if (event.type === "VERSION_READY") this.updateReady.set(true);
        },
      );
      const unrecoverable = updates.unrecoverable.subscribe(() =>
        this.updateReady.set(true),
      );
      destroyRef.onDestroy(() => {
        subscription.unsubscribe();
        unrecoverable.unsubscribe();
      });
    }
  }

  /** Opens the browser's own install dialog. */
  async promptInstall(): Promise<void> {
    const event = this.installEvent;
    if (!event) return;
    this.installEvent = null;
    this.install.set("none");
    await event.prompt();
    const choice = await event.userChoice.catch(() => null);
    if (choice?.outcome === "dismissed") this.remember(INSTALL_DISMISSED_KEY);
    if (choice?.outcome === "accepted") this.markInstalled();
  }

  /**
   * The app is installed, or the visitor says they added it (iPhone has no
   * install event): hide the suggestion and don't ask again for a year.
   */
  markInstalled(): void {
    this.installEvent = null;
    this.install.set("none");
    this.remember(INSTALLED_KEY);
  }

  dismissInstall(): void {
    this.install.set("none");
    this.remember(INSTALL_DISMISSED_KEY);
  }

  reload(): void {
    this.document.defaultView?.location.reload();
  }

  /** Running as the installed app (Android/desktop or iOS home screen). */
  standalone(): boolean {
    const window = this.document.defaultView;
    if (!window) return false;
    return (
      window.matchMedia?.("(display-mode: standalone)").matches === true ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone ===
        true
    );
  }

  /**
   * Chrome on Android (and desktop, where supported) can say whether this
   * site is installed, via the manifest's related_applications entry.
   */
  private async checkInstalledRelatedApps(navigator: Navigator): Promise<void> {
    const lookup = (
      navigator as Navigator & {
        getInstalledRelatedApps?: () => Promise<unknown[]>;
      }
    ).getInstalledRelatedApps;
    if (typeof lookup !== "function") return;
    try {
      const apps = await lookup.call(navigator);
      if (apps.length > 0) this.markInstalled();
    } catch {
      // Not allowed here (e.g. an iframe): keep the suggestion.
    }
  }

  private recently(key: string, ms: number): boolean {
    try {
      const value = Number(
        this.document.defaultView?.localStorage.getItem(key),
      );
      return Number.isFinite(value) && value > 0 && Date.now() - value < ms;
    } catch {
      return false;
    }
  }

  private remember(key: string): void {
    try {
      this.document.defaultView?.localStorage.setItem(key, String(Date.now()));
    } catch {
      // Private mode or blocked storage: the suggestion just comes back later.
    }
  }
}
