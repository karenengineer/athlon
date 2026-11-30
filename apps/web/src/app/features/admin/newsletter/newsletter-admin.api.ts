import { HttpClient, HttpParams } from "@angular/common/http";
import { Injectable, inject } from "@angular/core";
import { Observable } from "rxjs";

export type SubscriberStatus = "PENDING" | "ACTIVE" | "UNSUBSCRIBED";
export type NewsletterLanguage = "hy" | "ru" | "en";

export interface NewsletterStats {
  active: number;
  pending: number;
  unsubscribed: number;
  newThisMonth: number;
}

export interface Subscriber {
  id: string;
  email: string;
  locale: NewsletterLanguage;
  status: SubscriberStatus;
  source: "footer" | "checkout";
  consentAt: string;
  confirmedAt: string | null;
  unsubscribedAt: string | null;
  createdAt: string;
}

export interface SubscriberList {
  items: Subscriber[];
  meta: { page: number; pageSize: number; total: number; totalPages: number };
}

export type NewsletterContent = Record<
  NewsletterLanguage,
  { subject: string; body: string }
>;

export interface Campaign {
  id: string;
  subjectEn: string;
  status: "SENDING" | "DONE";
  total: number;
  sent: number;
  failed: number;
  skipped: number;
  pending: number;
  createdByEmail: string;
  createdAt: string;
  finishedAt: string | null;
}

export const SUBSCRIBERS_CSV_URL = "/api/v1/admin/newsletter/subscribers.csv";

@Injectable({ providedIn: "root" })
export class NewsletterAdminApi {
  private readonly http = inject(HttpClient);
  private readonly base = "/api/v1/admin/newsletter";

  stats(): Observable<NewsletterStats> {
    return this.http.get<NewsletterStats>(`${this.base}/stats`);
  }

  subscribers(
    q: string,
    status: SubscriberStatus | "",
    page: number,
  ): Observable<SubscriberList> {
    let params = new HttpParams().set("page", page);
    if (q) params = params.set("q", q);
    if (status) params = params.set("status", status);
    return this.http.get<SubscriberList>(`${this.base}/subscribers`, {
      params,
    });
  }

  preview(
    content: NewsletterContent,
  ): Observable<Record<NewsletterLanguage, { subject: string; html: string }>> {
    return this.http.post<
      Record<NewsletterLanguage, { subject: string; html: string }>
    >(`${this.base}/preview`, content);
  }

  sendTest(
    content: NewsletterContent,
  ): Observable<{ sent: number; failed: number; to: string }> {
    return this.http.post<{ sent: number; failed: number; to: string }>(
      `${this.base}/test`,
      content,
    );
  }

  send(content: NewsletterContent): Observable<Campaign> {
    return this.http.post<Campaign>(`${this.base}/campaigns`, {
      ...content,
      confirm: "SEND",
    });
  }

  exportCsv(): Observable<Blob> {
    return this.http.get(SUBSCRIBERS_CSV_URL, { responseType: "blob" });
  }

  campaigns(): Observable<Campaign[]> {
    return this.http.get<Campaign[]>(`${this.base}/campaigns`);
  }

  campaign(id: string): Observable<Campaign> {
    return this.http.get<Campaign>(`${this.base}/campaigns/${id}`);
  }
}
