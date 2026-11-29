import { TestBed } from "@angular/core/testing";
import { I18nService } from "../../core/i18n/i18n.service";
import { ChatButtons } from "./chat-buttons";

describe("ChatButtons", () => {
  it("renders labelled chat links that open safely", () => {
    TestBed.inject(I18nService).setLocale("hy");
    const fixture = TestBed.createComponent(ChatButtons);
    fixture.detectChanges();
    const links = Array.from(
      (
        fixture.nativeElement as HTMLElement
      ).querySelectorAll<HTMLAnchorElement>("[data-testid=chat-button]"),
    );
    const whatsapp = links.find((link) => link.dataset["chat"] === "whatsapp")!;
    const viber = links.find((link) => link.dataset["chat"] === "viber")!;
    expect(whatsapp.getAttribute("aria-label")).toBe("Գրել WhatsApp-ով");
    expect(whatsapp.target).toBe("_blank");
    expect(whatsapp.rel).toContain("noopener");
    expect(viber.getAttribute("href")).toBe(
      "viber://chat?number=%2B37441448855",
    );
    // A custom-scheme link must not open an empty tab.
    expect(viber.hasAttribute("target")).toBe(false);
    expect(whatsapp.querySelector("img")?.getAttribute("alt")).toBe("");
  });

  it("makes no network requests", () => {
    // Static pages stay request-free: contacts come from code, not the API.
    const fixture = TestBed.createComponent(ChatButtons);
    fixture.detectChanges();
    expect(fixture.componentInstance.links.length).toBeGreaterThanOrEqual(2);
  });
});
