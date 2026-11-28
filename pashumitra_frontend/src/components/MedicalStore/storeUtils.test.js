import { describe, it, expect } from "vitest";
import { parseExpiry, expiryStatus, csvEscape } from "./storeUtils.js";

// storeUtils builds local-time dates; compare components so the test is timezone independent.
const ymd = (d) => d && [d.getFullYear(), d.getMonth() + 1, d.getDate()];

describe("parseExpiry", () => {
  it("YYYY-MM-DD, YYYY/MM/DD and ISO timestamps", () => {
    expect(ymd(parseExpiry("2030-05-17"))).toEqual([2030, 5, 17]);
    expect(ymd(parseExpiry("2030/05/17"))).toEqual([2030, 5, 17]);
    expect(ymd(parseExpiry("2030-05-17T10:00:00Z"))).toEqual([2030, 5, 17]);
  });

  it("DD-MM-YYYY and DD/MM/YYYY, swapping when the month would be > 12", () => {
    expect(ymd(parseExpiry("17-05-2030"))).toEqual([2030, 5, 17]);
    expect(ymd(parseExpiry("17/05/2030"))).toEqual([2030, 5, 17]);
    expect(ymd(parseExpiry("05/17/2030"))).toEqual([2030, 5, 17]);
  });

  it("month-only values expire at the end of the month", () => {
    expect(ymd(parseExpiry("02/2028"))).toEqual([2028, 2, 29]);
    expect(ymd(parseExpiry("2030-02"))).toEqual([2030, 2, 28]);
    expect(parseExpiry("12-2030").getHours()).toBe(23);
  });

  it("empty, garbage and out-of-range -> null", () => {
    for (const v of [null, undefined, "", "   ", "garbage", "13/2030", "2030-13-01", "31-31-2030", "01/1800"]) {
      expect(parseExpiry(v), String(v)).toBeNull();
    }
  });
});

describe("expiryStatus", () => {
  const now = new Date(2030, 5, 1, 12, 0, 0);
  it("expired", () => {
    const s = expiryStatus("2030-05-01", now);
    expect(s.key).toBe("expired");
    expect(s.tone).toBe("red");
    expect(s.days).toBeLessThan(0);
  });
  it("expiring soon (default 30 days) and custom window", () => {
    const s = expiryStatus("2030-06-20", now);
    expect(s.key).toBe("soon");
    expect(s.label).toMatch(/^Expires in \d+d$/);
    expect(expiryStatus("2030-06-20", now, 5).key).toBe("ok");
  });
  it("ok and unknown", () => {
    expect(expiryStatus("2031-01-01", now).key).toBe("ok");
    expect(expiryStatus("nonsense", now)).toMatchObject({ key: "unknown", days: null });
  });
});

describe("csvEscape", () => {
  it("quotes only when needed and doubles quotes", () => {
    expect(csvEscape("plain")).toBe("plain");
    expect(csvEscape("a,b")).toBe('"a,b"');
    expect(csvEscape('say "hi"')).toBe('"say ""hi"""');
    expect(csvEscape("line\nbreak")).toBe('"line\nbreak"');
    expect(csvEscape(null)).toBe("");
    expect(csvEscape(undefined)).toBe("");
    expect(csvEscape(0)).toBe("0");
  });
});
