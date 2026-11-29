import { chatLinks } from "./chat-links";

describe("chatLinks", () => {
  it("links the store's WhatsApp, Viber and Telegram", () => {
    expect(chatLinks().map((link) => [link.channel, link.href])).toEqual([
      ["whatsapp", "https://wa.me/37441448855"],
      ["viber", "viber://chat?number=%2B37441448855"],
      ["telegram", "https://t.me/karenengineer"],
    ]);
  });

  it("links WhatsApp and Viber to the store phone by default", () => {
    expect(chatLinks()).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          channel: "whatsapp",
          href: "https://wa.me/37441448855",
          newTab: true,
        }),
        expect.objectContaining({
          channel: "viber",
          href: "viber://chat?number=%2B37441448855",
          newTab: false,
        }),
      ]),
    );
  });

  it("adds Telegram only when a valid username is set", () => {
    const base = { whatsapp: "37441448855", viber: "37441448855" };
    expect(
      chatLinks({ ...base, telegram: "" }).map((link) => link.channel),
    ).toEqual(["whatsapp", "viber"]);
    expect(chatLinks({ ...base, telegram: "@athlon_store" })[2]).toEqual({
      channel: "telegram",
      href: "https://t.me/athlon_store",
      labelKey: "chatTelegram",
      newTab: true,
    });
    expect(
      chatLinks({ ...base, telegram: "javascript:alert(1)" }).map(
        (link) => link.channel,
      ),
    ).toEqual(["whatsapp", "viber"]);
  });

  it("leaves out a channel whose number is not valid", () => {
    expect(
      chatLinks({ whatsapp: "123", viber: "+374 41 44 88 55", telegram: "" }),
    ).toEqual([
      expect.objectContaining({
        channel: "viber",
        href: "viber://chat?number=%2B37441448855",
      }),
    ]);
  });
});
