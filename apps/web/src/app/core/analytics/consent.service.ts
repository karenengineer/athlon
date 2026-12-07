import { Injectable, signal } from "@angular/core";

export type ConsentChoice = "granted" | "denied";
export const CONSENT_STORAGE_KEY = "athlon_analytics_consent_v1";

function storage(): Storage | null {
  try {
    return typeof localStorage === "undefined" ? null : localStorage;
  } catch {
    return null;
  }
}

function readChoice(): ConsentChoice | null {
  try {
    const raw = storage()?.getItem(CONSENT_STORAGE_KEY);
    if (!raw) return null;
    const choice = (JSON.parse(raw) as { choice?: unknown }).choice;
    return choice === "granted" || choice === "denied" ? choice : null;
  } catch {
    return null;
  }
}

/**
 * The visitor's analytics cookie choice. Without storage (private mode,
 * blocked site data) the choice lasts for this page view only.
 */
@Injectable({ providedIn: "root" })
export class ConsentService {
  readonly choice = signal<ConsentChoice | null>(readChoice());
  /** True while the banner is shown again from the footer's Cookie settings. */
  readonly reopened = signal(false);

  set(choice: ConsentChoice): void {
    this.choice.set(choice);
    this.reopened.set(false);
    try {
      storage()?.setItem(
        CONSENT_STORAGE_KEY,
        JSON.stringify({ choice, at: new Date().toISOString() }),
      );
    } catch {
      // Remembered for this page view only.
    }
  }

  reopen(): void {
    this.reopened.set(true);
  }
}
