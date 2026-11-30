import { provideHttpClient } from "@angular/common/http";
import {
  HttpTestingController,
  provideHttpClientTesting,
} from "@angular/common/http/testing";
import { TestBed } from "@angular/core/testing";
import { provideRouter } from "@angular/router";
import { I18nService } from "../../core/i18n/i18n.service";
import { NewsletterForm } from "./newsletter-form";

describe("NewsletterForm", () => {
  let http: HttpTestingController;

  const render = (locale = "en") => {
    TestBed.inject(I18nService).setLocale(locale);
    const fixture = TestBed.createComponent(NewsletterForm);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    const q = <T extends HTMLElement>(id: string) =>
      el.querySelector<T>(`[data-testid="${id}"]`);
    const type = (value: string) => {
      const input = el.querySelector<HTMLInputElement>("#newsletter-email")!;
      input.value = value;
      input.dispatchEvent(new Event("input"));
    };
    const tick = () => {
      q<HTMLInputElement>("newsletter-consent")!.click();
    };
    const submit = () => {
      q<HTMLButtonElement>("newsletter-submit")!.click();
      fixture.detectChanges();
    };
    return { fixture, el, q, type, tick, submit };
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [NewsletterForm],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it("is titled for discount news and makes no request until submitted", () => {
    const { el } = render();
    expect(el.querySelector("h2")?.textContent).toBe(
      "Subscribe to our discount news",
    );
    expect(el.querySelector(".consent")?.textContent).toContain(
      "I agree to receive ATHLON discount news",
    );
    expect(el.querySelector(".consent a")?.getAttribute("href")).toBe(
      "/en/privacy",
    );
    http.expectNone(() => true);
  });

  it("requires a valid email and the consent tick", () => {
    const { q, type, tick, submit } = render();
    submit();
    expect(q("newsletter-error")?.textContent).toContain("valid email");

    type("buyer@example.test");
    submit();
    expect(q("newsletter-error")?.textContent).toContain("Tick the box");
    expect(
      q<HTMLInputElement>("newsletter-consent")!.getAttribute("aria-invalid"),
    ).toBe("true");
    http.expectNone(() => true);

    tick();
    submit();
    http.expectOne("/api/v1/public/newsletter/subscribe");
  });

  it("shows sending, then asks the visitor to confirm by email", () => {
    const { el, q, type, tick, submit, fixture } = render("ru");
    type("  buyer@example.test ");
    tick();
    submit();
    expect(q<HTMLButtonElement>("newsletter-submit")!.disabled).toBe(true);
    expect(q("newsletter-submit")!.textContent).toContain("Отправка");

    const request = http.expectOne("/api/v1/public/newsletter/subscribe");
    expect(request.request.method).toBe("POST");
    expect(request.request.body).toEqual({
      email: "buyer@example.test",
      locale: "ru",
      source: "footer",
      consent: true,
    });
    request.flush({ ok: true }, { status: 202, statusText: "Accepted" });
    fixture.detectChanges();
    expect(q("newsletter-sent")?.textContent).toContain("подтвердите подписку");
    expect(el.querySelector("#newsletter-email")).toBeNull();
  });

  it("shows an error and lets the visitor retry", () => {
    const { q, type, tick, submit, fixture } = render();
    type("buyer@example.test");
    tick();
    submit();
    http
      .expectOne("/api/v1/public/newsletter/subscribe")
      .flush({}, { status: 429, statusText: "Too Many Requests" });
    fixture.detectChanges();
    expect(q("newsletter-error")?.textContent).toContain("Could not send");
    expect(q<HTMLButtonElement>("newsletter-submit")!.disabled).toBe(false);
  });
});
