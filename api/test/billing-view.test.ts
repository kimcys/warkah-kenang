import { describe, expect, it } from "vitest";
import { POLL, checkoutError, isHttpUrl, money, offerLines, offerPrice, orderOutcome, pendingBanner, upgradeNote } from "../../src/lib/billing-view.js";

const foto = { package: "foto", label: "Warkah Satu Majlis", listPriceSen: 7900, amountSen: 7900, eventSlots: 1, photoCap: null, videoMaxSeconds: 15, voiceMaxSeconds: 60, accessDays: 14, flags: { video: true, boomerang: false, zip: false, strip3: false, reel: false } };
const pricier = { package: "contoh", label: "Pakej Contoh", listPriceSen: 14900, amountSen: 14900, eventSlots: 2, photoCap: null, videoMaxSeconds: 15, voiceMaxSeconds: 60, accessDays: 14, flags: { video: true, boomerang: true, zip: true, strip3: true, reel: true } };

describe("money", () => {
  it("prints whole ringgit plainly and keeps the sen when there are any", () => {
    expect(money(7900)).toBe("RM79");
    expect(money(14900)).toBe("RM149");
    expect(money(7000)).toBe("RM70");
    expect(money(7050)).toBe("RM70.50");
    expect(money(5)).toBe("RM0.05");
    expect(money(0)).toBe("RM0");
  });
});

describe("offerPrice", () => {
  it("shows what to pay and flags an upgrade price that is less than the full price", () => {
    expect(offerPrice(foto)).toEqual({ pay: "RM79", full: "RM79", isDifference: false });
    expect(offerPrice({ ...pricier, amountSen: 7000 })).toEqual({ pay: "RM70", full: "RM149", isDifference: true });
  });
});

describe("offerLines", () => {
  it("describes the mid package: one event, unlimited photos, 15 s video, no extras", () => {
    expect(offerLines(foto)).toEqual(["Dinding aktif 14 hari selepas majlis", "Gambar tanpa had", "Video sehingga 15 saat", "Nota suara sehingga 60 saat"]);
  });

  it("describes the top package: two events with their own windows, and every extra", () => {
    expect(offerLines(pricier)).toEqual([
      "2 majlis, setiap satu aktif 14 hari", "Gambar tanpa had", "Video sehingga 15 saat", "Nota suara sehingga 60 saat",
      "Boomerang", "Photo Strip 1 hingga 6 gambar", "Muat turun semua dalam satu ZIP", "Video sorotan majlis"
    ]);
  });

  it("states a photo cap and leaves out video or voice a package does not have", () => {
    const lines = offerLines({ ...foto, photoCap: 10, videoMaxSeconds: 0, voiceMaxSeconds: 0 });
    expect(lines).toContain("Sehingga 10 gambar");
    expect(lines.join(" ")).not.toMatch(/Video|Nota suara/);
  });
});

describe("checkoutError", () => {
  it("explains the refusals a couple can run into, in Malay", () => {
    for (const code of ["payment_not_configured", "payment_failed", "retry_later", "rate_limited", "not_an_upgrade", "not_for_sale", "unauthorized"]) {
      expect(checkoutError({ code }), code).not.toBe(checkoutError({ code: "x" }));
    }
    expect(checkoutError({ code: "payment_not_configured" })).toMatch(/belum dibuka/);
  });

  it("never shows a raw code", () => {
    expect(checkoutError({ code: "internal" })).toMatch(/Tidak dapat meneruskan/);
    expect(checkoutError(undefined)).toMatch(/Tidak dapat meneruskan/);
  });
});

describe("pendingBanner", () => {
  it("names the package and the amount and carries the link to continue", () => {
    const b = pendingBanner({ package: "foto", amountSen: 7900, status: "pending", checkoutUrl: "https://pay.example/abc" });
    expect(b).toEqual({ text: "Pembayaran belum selesai: Warkah Premium (RM79).", url: "https://pay.example/abc" });
  });

  it("is null when nothing is waiting or there is no link to continue with", () => {
    expect(pendingBanner(null)).toBeNull();
    expect(pendingBanner({ package: "foto", amountSen: 7900, checkoutUrl: "" })).toBeNull();
    expect(pendingBanner({ package: "foto", amountSen: 7900 })).toBeNull();
  });
});

describe("orderOutcome: what to tell a couple who is back from the payment page", () => {
  const order = (status: string, extra = {}) => ({ status, checkoutUrl: "https://pay.example/abc", ...extra });

  it("trusts the order's status, whichever address the provider sent them to", () => {
    expect(orderOutcome(order("paid"), "success")).toEqual({ state: "paid" });
    expect(orderOutcome(order("paid"), "failed")).toEqual({ state: "paid" }); // paid in another tab, or the redirect was wrong
    expect(orderOutcome(order("refunded"), "success")).toEqual({ state: "refunded" });
  });

  it("waits, and does not claim success, while a payment is not confirmed yet", () => {
    expect(orderOutcome(order("pending"), "success")).toEqual({ state: "waiting" });
  });

  it("lets a couple who came back without paying continue with the same link", () => {
    expect(orderOutcome(order("pending"), "failed")).toEqual({ state: "unfinished", url: "https://pay.example/abc" });
    expect(orderOutcome(order("pending", { checkoutUrl: undefined }), "failed")).toEqual({ state: "unfinished", url: "" });
  });

  it("treats failed and expired orders as failed, and a missing order as missing", () => {
    expect(orderOutcome(order("failed"), "success")).toEqual({ state: "failed" });
    expect(orderOutcome(order("expired"), "failed")).toEqual({ state: "failed" });
    expect(orderOutcome(null, "success")).toEqual({ state: "missing" });
  });
});

it("waits about half a minute for a payment to be confirmed", () => {
  expect(POLL.intervalMs * POLL.attempts).toBe(30000);
});

describe("isHttpUrl: the app only follows plain web addresses to the payment page", () => {
  it("accepts https and http links", () => {
    expect(isHttpUrl("https://gate.chip-in.asia/p/abc/")).toBe(true);
    expect(isHttpUrl("http://localhost:8787/pay")).toBe(true);
  });

  it("refuses anything else, including script and data addresses, relative paths and junk", () => {
    for (const bad of ["javascript:alert(1)", "data:text/html,<script>1</script>", "//evil.example/x", "/relative", "ftp://x.test", "", null, undefined, "not a url"]) {
      expect(isHttpUrl(bad as any), String(bad)).toBe(false);
    }
  });
});

describe("upgradeNote", () => {
  it("does not mention a price difference when every offer is at its full price (the free tier)", () => {
    expect(upgradeNote([foto, pricier])).not.toMatch(/beza harga/);
    expect(upgradeNote([foto, pricier])).toMatch(/pembayaran yang selamat/);
  });

  it("explains the difference when an offer is cheaper than its full price", () => {
    expect(upgradeNote([{ ...pricier, amountSen: 7000 }])).toMatch(/hanya membayar beza harga/);
  });
});

import { formatPhone, grantError, parseRinggit, upgradeRequestMessage, whatsappUrl } from "../../src/lib/billing-view.js";

describe("whatsappUrl", () => {
  it("builds a chat link with the message encoded, including newlines, symbols and Malay text", () => {
    const url = whatsappUrl("60172655375", "Salam, naik taraf ke Warkah Satu Majlis (RM79)\nID: abc&def=1");
    expect(url.startsWith("https://wa.me/60172655375?text=")).toBe(true);
    expect(url).not.toMatch(/[\n ]/);
    expect(new URL(url).searchParams.get("text")).toBe("Salam, naik taraf ke Warkah Satu Majlis (RM79)\nID: abc&def=1");
  });
});

describe("formatPhone", () => {
  it("writes Malaysian mobile numbers with the country code and the local grouping", () => {
    expect(formatPhone("60172655375")).toBe("+60 17-265 5375");
    expect(formatPhone("601165335375")).toBe("+60 11-6533 5375");
  });

  it("falls back to a plus sign for other countries, and to nothing for rubbish", () => {
    expect(formatPhone("6591234567")).toBe("+6591234567");
    expect(formatPhone("65 9123")).toBe("");
    expect(formatPhone("")).toBe("");
    expect(formatPhone(undefined as any)).toBe("");
  });
});

describe("upgradeRequestMessage", () => {
  const offer = { label: "Warkah Satu Majlis", amountSen: 7900, listPriceSen: 7900 };

  it("names the package, the price, the couple and how to find the wedding", () => {
    const m = upgradeRequestMessage({ names: "Aiman & Alyana", offer, weddingId: "w-123", eventSlug: "aiman-alyana", origin: "https://kenang.example" });
    expect(m).toBe("Salam, saya mahu naik taraf pakej ke Warkah Satu Majlis (RM79) untuk majlis Aiman & Alyana.\nPautan majlis: https://kenang.example/aiman-alyana\nID: w-123");
  });

  it("says when the price is only the difference, and copes with no event yet", () => {
    const m = upgradeRequestMessage({ names: "A & B", offer: { label: "Pakej Contoh", amountSen: 7000, listPriceSen: 14900 }, weddingId: "w-9", eventSlug: undefined, origin: "https://x.test" });
    expect(m).toContain("(RM70, beza harga)");
    expect(m).not.toContain("Pautan majlis");
    expect(m.endsWith("ID: w-9")).toBe(true);
  });
});

describe("parseRinggit", () => {
  it("reads whole ringgit, sen and an RM prefix as sen", () => {
    expect(parseRinggit("79")).toBe(7900);
    expect(parseRinggit(" RM 79 ")).toBe(7900);
    expect(parseRinggit("rm149")).toBe(14900);
    expect(parseRinggit("70.5")).toBe(7050);
    expect(parseRinggit("70.50")).toBe(7050);
    expect(parseRinggit("0")).toBe(0);
    expect(parseRinggit("0.05")).toBe(5);
  });

  it("returns null for an empty box (use the default) and NaN for anything that is not an amount", () => {
    expect(parseRinggit("")).toBeNull();
    expect(parseRinggit("   ")).toBeNull();
    expect(parseRinggit(undefined)).toBeNull();
    for (const bad of ["-5", "7.999", "abc", "79,00", "1e3", "RM", "79 ringgit", "7900000"]) expect(parseRinggit(bad), bad).toBeNaN();
  });
});

describe("grantError", () => {
  it("explains the refusals an admin can meet, and never shows a raw code", () => {
    for (const code of ["not_an_upgrade", "not_for_sale", "invalid_package", "invalid_input", "forbidden", "unauthorized", "not_found"]) {
      expect(grantError({ code }), code).not.toBe(grantError({ code: "x" }));
    }
    expect(grantError({ code: "internal" })).toMatch(/Tidak dapat mengaktifkan/);
    expect(grantError(undefined)).toMatch(/Tidak dapat mengaktifkan/);
  });
});
