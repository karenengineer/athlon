import { Injectable, signal } from "@angular/core";

/**
 * Opens the slide-out basket. Adding a product opens it with that product
 * highlighted; the floating basket button opens it plainly.
 */
@Injectable({ providedIn: "root" })
export class BasketDrawerService {
  readonly isOpen = signal(false);
  /** Product just added, for the "Added to basket" note. */
  readonly justAdded = signal<string | null>(null);

  openAfterAdd(productId: string): void {
    this.justAdded.set(productId);
    this.isOpen.set(true);
  }

  open(): void {
    this.justAdded.set(null);
    this.isOpen.set(true);
  }

  close(): void {
    this.isOpen.set(false);
  }
}
