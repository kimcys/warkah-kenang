import { describe, expect, it } from "vitest";
import { escapeHtml, expiryReminderEmail, oneLine, otpEmail, removalReminderEmail } from "../src/lib/emails";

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

describe("how every email looks", () => {
  const all = [otpEmail("482913", 10), expiryReminderEmail({ names: "A & B", eventName: "Majlis", closesOn: "31.10.2026", removesOn: "17.12.2026", memories: 3, dashboardUrl: "https://kenang.example/a/admin" })];

  it("is a plain white page with the Warkah wax seal, and no coloured band", () => {
    for (const m of all) {
      expect(m.html).toContain('<body style="margin:0;padding:0;background:#FFFFFF">');
      expect(m.html).toContain('/brand/email-seal.png" width="76"');
      expect(m.html).toContain('alt="Warkah"');
      expect(m.html).not.toMatch(/background:#(EFE7DA|F7F1E7|B98A3E)/i); // the old beige page, cream footer and gold rule
      expect(m.html).not.toContain('bgcolor="#6B2119" style="background:#6B2119;padding'); // the old maroon letterhead
    }
  });

  it("carries the contact address and the automatic-email note in both languages", () => {
    for (const m of all) {
      expect(m.html).toContain("hello@warkah.com.my");
      expect(m.html).toContain("dihantar secara automatik");
      expect(m.html).toContain("sent automatically");
    }
  });
});

describe("expiryReminderEmail", () => {
  const base = { names: "Aiman & Alyana", eventName: "Majlis Resepsi", closesOn: "31.10.2026", removesOn: "16.12.2026", memories: 12, dashboardUrl: "https://kenang.example/aiman-alyana/admin" };

  it("tells the couple when the wall closes, when everything is deleted, how much is on it, and where to download", () => {
    const m = expiryReminderEmail(base);
    expect(m.subject).toBe("Dinding kenangan Aiman & Alyana ditutup pada 31.10.2026");
    for (const part of [m.text, m.html]) {
      expect(part).toContain("31.10.2026");
      expect(part).toContain("16.12.2026"); // closing is not deleting: the removal date is always there too
      expect(part).toContain("12 kenangan");
      expect(part).toContain("12 memories");
    }
    expect(m.text).toContain("https://kenang.example/aiman-alyana/admin");
    expect(m.html).toContain('href="https://kenang.example/aiman-alyana/admin"');
    expect(m.tags).toEqual([{ name: "kind", value: "expiry_reminder" }]);
  });

  it("has a different subject, wording and tag for each stage, in both languages", () => {
    const start = expiryReminderEmail({ ...base, stage: "start", daysLeft: 14 });
    expect(start.subject).toBe("Dinding kenangan Aiman & Alyana dibuka sehingga 31.10.2026");
    expect(start.text).toContain("14 hari lagi");
    expect(start.text).toContain("14 days left");
    expect(start.tags).toEqual([{ name: "kind", value: "expiry_start" }]);
    const week = expiryReminderEmail({ ...base, stage: "week", daysLeft: 7 });
    expect(week.subject).toBe("Tinggal 7 hari: dinding kenangan Aiman & Alyana ditutup pada 31.10.2026");
    expect(week.html).toContain("Tinggal 7 hari sebelum dinding ditutup");
    expect(week.tags).toEqual([{ name: "kind", value: "expiry_week" }]);
    const last = expiryReminderEmail({ ...base, stage: "final" });
    expect(last.subject).toBe(expiryReminderEmail(base).subject); // "final" is the default
    for (const m of [start, week, last]) {
      expect(m.text).toContain("sehingga 16.12.2026");
      expect(m.text).toContain("until 16.12.2026");
      expect(m.text).not.toMatch(/dipadam secara kekal|deleted permanently/); // the wall closing no longer deletes anything
      expect(m.html).toContain('href="https://kenang.example/aiman-alyana/admin"');
      expect(m.text).toContain("https://kenang.example/aiman-alyana/admin");
    }
    expect(expiryReminderEmail({ ...base, stage: "start", daysLeft: 1 }).text).toContain("1 day left");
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

describe("removalReminderEmail", () => {
  const base = { names: "Aiman & Alyana", eventName: "Majlis Resepsi", removesOn: "16.03.2027", daysLeft: 7, memories: 12, dashboardUrl: "https://kenang.example/aiman-alyana/admin?tab=muat" };
  it("says when everything is deleted, in both languages, with the download link and its own tag", () => {
    const m = removalReminderEmail(base);
    expect(m.subject).toBe("Kenangan Aiman & Alyana dipadam pada 16.03.2027");
    for (const part of [m.text, m.html]) {
      expect(part).toContain("16.03.2027");
      expect(part).toContain("12 kenangan");
      expect(part).toContain("12 memories");
      expect(part).toContain("7 hari");
    }
    expect(m.text).toContain("https://kenang.example/aiman-alyana/admin?tab=muat");
    expect(m.tags).toEqual([{ name: "kind", value: "removal_reminder" }]);
  });
  it("cannot be made to inject HTML or extra headers", () => {
    const m = removalReminderEmail({ ...base, names: `<script>x</script>\r\nBcc: spy@example.com`, eventName: "<b>x</b>" });
    expect(m.html).not.toContain("<script>");
    expect(m.html).not.toContain("<b>x</b>");
    expect(m.subject).not.toMatch(/[\r\n]/);
  });
});
