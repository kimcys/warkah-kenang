import { describe, expect, it } from "vitest";
import createScreen from "../../src/screens/create.js?raw";
import captureWorkspace from "../../src/lib/capture-workspace.js?raw";
import EN from "../../src/lib/i18n-en.js";

describe("small guest capture fixes", () => {
  it("offers the gallery upload only in the photo modes: video and boomerang hide it", () => {
    expect(captureWorkspace).toMatch(/gallery\.style\.visibility=clip\?'hidden':''/);
    expect(captureWorkspace).toMatch(/gallery\.setAttribute\('aria-hidden',clip\?'true':'false'\)/);
  });

  it("tells the guest when the chosen file is not a picture, in both languages", () => {
    const rule = createScreen.match(/export const isPictureFile = (.*);/)![1];
    const isPictureFile = new Function(`return ${rule}`)() as (f: { type?: string; name?: string }) => boolean;
    expect(isPictureFile({ type: "image/jpeg", name: "a.jpg" })).toBe(true);
    expect(isPictureFile({ type: "", name: "IMG_1.HEIC" })).toBe(true);
    expect(isPictureFile({ type: "application/pdf", name: "kad.pdf" })).toBe(false);
    expect(isPictureFile({ type: "video/mp4", name: "a.mp4" })).toBe(false);
    for (const key of ["Fail ini bukan gambar. Pilih gambar JPG, PNG atau HEIC.", "Fail yang bukan gambar tidak dimasukkan."]) {
      expect(createScreen).toContain(`t("${key}")`);
      expect((EN as Record<string, string>)[key], key).toBeTruthy();
    }
  });

  it("marks every locked way as full at the plan's limit, not only the photo ways", () => {
    expect(createScreen).toMatch(/const wayRow = \(ico, label, sub, go\) => \(v\.allBlocked && !v\.closed \? row\(ico, label, t\("Had dicapai"\), null, true\)/);
    for (const way of ['wayRow("mic"', 'wayRow("video"', 'wayRow("loop"', 'wayRow("pen"']) expect(createScreen).toContain(way);
  });

  it("marks the camera's mode tabs as full at the plan's limit, in both languages, and keeps them unselectable", () => {
    expect(captureWorkspace).toMatch(/const full = m => available\(m\) && !limit\?\.closed && Boolean\(limit\?\.allBlocked \|\| \(limit\?\.photosBlocked && \['photo','strip'\]\.includes\(m\)\)\);/);
    expect(captureWorkspace).toContain("isFull?h('small',{class:'wk-capture-full','aria-hidden':'true'},t('Had dicapai')):null");
    expect(captureWorkspace).toContain("(isFull?` · ${t('Had dicapai')}`:'')");
    expect(captureWorkspace).toContain("tab.setAttribute('aria-disabled',String(!allowed(id)))");
    expect(captureWorkspace).toContain("onclick: () => { if (allowed(id))");
    expect(captureWorkspace).toContain("CAPTURE_MODES.filter(allowed)");
    expect((EN as Record<string, string>)["Had dicapai"]).toBe("Limit reached");
  });

  it("retries at once on reconnecting and removes the listener and timer when the page goes", () => {
    expect(createScreen).toMatch(/const onOnline = \(\) => \{ flushOutbox\(true\);/);
    expect(createScreen).toMatch(/window\.removeEventListener\("online", onOnline\); clearTimeout\(onlineRetry\);/);
  });
});
