import { TestBed } from "@angular/core/testing";
import {
  ActivatedRoute,
  convertToParamMap,
  provideRouter,
} from "@angular/router";
import { BehaviorSubject, of } from "rxjs";
import { NewsletterStatusPage } from "./newsletter-status-page";

describe("NewsletterStatusPage", () => {
  const render = async (
    kind: "confirmed" | "unsubscribed",
    status: string | null,
    locale = "en",
  ) => {
    TestBed.resetTestingModule();
    await TestBed.configureTestingModule({
      imports: [NewsletterStatusPage],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: {
            data: of({ newsletter: kind }),
            queryParamMap: new BehaviorSubject(
              convertToParamMap(status ? { status } : {}),
            ),
            parent: { paramMap: of(convertToParamMap({ locale })) },
          },
        },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(NewsletterStatusPage);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  };
  const title = (el: HTMLElement) =>
    el.querySelector('[data-testid="newsletter-status-title"]')?.textContent;

  it("confirms the subscription and links to the catalog", async () => {
    const el = await render("confirmed", null, "hy");
    expect(title(el)).toBe("Բաժանորդագրությունը հաստատված է");
    expect(el.querySelector("a")?.getAttribute("href")).toBe("/hy/catalog");
  });

  it("explains expired and invalid confirm links", async () => {
    expect(title(await render("confirmed", "expired"))).toBe(
      "This link has expired",
    );
    expect(title(await render("confirmed", "invalid"))).toBe(
      "This link is not valid",
    );
    // Unknown values fall back to the success text, never to raw input.
    expect(title(await render("confirmed", "<script>"))).toBe(
      "Subscription confirmed",
    );
  });

  it("shows the unsubscribe result", async () => {
    expect(title(await render("unsubscribed", null, "ru"))).toBe(
      "Вы отписались",
    );
    expect(title(await render("unsubscribed", "invalid"))).toBe(
      "This link is not valid",
    );
  });
});
