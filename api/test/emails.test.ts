import { describe, expect, it } from "vitest";
import { escapeHtml, expiryReminderEmail, oneLine, otpEmail } from "../src/lib/emails";

describe("escapeHtml and oneLine", () => {
  it("escapes everything that could break out of HTML", () => {
    expect(escapeHtml(`<img src=x onerror="a('b')">&`)).toBe("&lt;img src=x onerror=&quot;a(&#39;b&#39;)&quot;&gt;&amp;");
  });

  it("makes a subject one line", () => {
    expect(oneLine("A\r\nBcc: spy@example.com")).toBe("A Bcc: spy@example.com");
    expect(oneLine("  Aiman & Alyana ")).toBe("Aiman & Alyana");
  });
});

describe("otpEmail", () => {
  it("carries the code in the subject, text and HTML, in both languages, with its lifetime", () => {
    const m = otpEmail("482913", 10);
    expect(m.subject).toBe("Kod log masuk Warkah Kenang: 482913");
    for (const part of [m.text, m.html]) {
      expect(part).toContain("482913");
      expect(part).toContain("10 minit");
      expect(part).toContain("10 minutes");
    }
    expect(m.text).toMatch(/Jangan kongsi/);
    expect(m.tags).toEqual([{ name: "kind", value: "otp" }]);
  });

  it("is a complete document an inbox can render: a hidden preview line and the brand", () => {
    const m = otpEmail("482913", 10);
    expect(m.html).toContain("Warkah Kenang");
    expect(m.html).toContain("display:none"); // the preheader
  });
});

describe("expiryReminderEmail", () => {
  const base = { names: "Aiman & Alyana", eventName: "Majlis Resepsi", closesOn: "31.10.2026", memories: 12, dashboardUrl: "https://kenang.example/aiman-alyana/admin" };

  it("tells the couple when the wall closes, how much is on it, and where to download", () => {
    const m = expiryReminderEmail(base);
    expect(m.subject).toBe("Dinding kenangan Aiman & Alyana ditutup pada 31.10.2026");
    for (const part of [m.text, m.html]) {
      expect(part).toContain("31.10.2026");
      expect(part).toContain("12 kenangan");
      expect(part).toContain("12 memories");
    }
    expect(m.text).toContain("https://kenang.example/aiman-alyana/admin");
    expect(m.html).toContain('href="https://kenang.example/aiman-alyana/admin"');
    expect(m.tags).toEqual([{ name: "kind", value: "expiry_reminder" }]);
  });

  it("uses the singular for one memory", () => {
    const m = expiryReminderEmail({ ...base, memories: 1 });
    expect(m.text).toContain("1 kenangan");
    expect(m.text).toContain("1 memory");
    expect(m.text).not.toContain("1 memories");
  });

  it("offers an upgrade only when given a link for one (the free package)", () => {
    expect(expiryReminderEmail(base).text).not.toMatch(/Naik taraf/);
    expect(expiryReminderEmail(base).html).not.toMatch(/Naik taraf/);
    const up = expiryReminderEmail({ ...base, upgradeUrl: "https://kenang.example/app/upgrade/w1" });
    expect(up.text).toContain("https://kenang.example/app/upgrade/w1");
    expect(up.html).toContain('href="https://kenang.example/app/upgrade/w1"');
  });

  it("cannot be made to inject HTML or extra headers through a couple's names", () => {
    const m = expiryReminderEmail({ ...base, names: `<script>alert(1)</script> & "Co"\r\nBcc: spy@example.com`, eventName: "<b>x</b>" });
    expect(m.html).not.toContain("<script>");
    expect(m.html).not.toContain("<b>x</b>");
    expect(m.html).toContain("&lt;script&gt;");
    expect(m.subject).not.toMatch(/[\r\n]/);
    expect(m.text).not.toMatch(/\r\nBcc:/);
  });
});
