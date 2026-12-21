import type { AnalyticsItem } from "./analytics.service";

export type PixelEvent =
  | "PageView"
  | "ViewContent"
  | "AddToCart"
  | "InitiateCheckout"
  | "Purchase";

export function pixelData(items: AnalyticsItem[]) {
  if (!items.length) return {};
  return {
    content_type: "product",
    content_ids: items.map((i) => i.item_id),
    contents: items.map((i) => ({ id: i.item_id, quantity: i.quantity })),
    currency: "AMD",
    value: items.reduce((sum, i) => sum + (i.price ?? 0) * i.quantity, 0),
  };
}

// Only a dedicated message port receives event data. An opaque sandbox
// prevents vendor code from inspecting storefront URLs and payment fields.
export class MetaPixel {
  private frame?: HTMLIFrameElement;
  private channel?: MessageChannel;
  constructor(private readonly document: Document) {}
  send(id: string, event: PixelEvent, items: AnalyticsItem[]) {
    if (!this.channel) {
      const frame = this.document.createElement("iframe");
      frame.hidden = true;
      frame.title = "Meta Pixel";
      frame.referrerPolicy = "no-referrer";
      frame.setAttribute("sandbox", "allow-scripts");
      frame.src = "/meta-pixel.html";
      const channel = new MessageChannel();
      this.channel = channel;
      this.frame = frame;
      frame.onload = () => {
        if (this.frame !== frame) return;
        frame.onload = null;
        // Opaque sandbox origins require '*'. Transfer only to our child.
        frame.contentWindow?.postMessage(id, "*", [channel.port2]);
      };
      this.document.body.appendChild(frame);
    }
    this.channel.port1.postMessage({ event, params: pixelData(items) });
  }
  stop() {
    this.frame?.remove();
    this.channel?.port1.close();
    this.channel?.port2.close();
    this.frame = undefined;
    this.channel = undefined;
  }
}
