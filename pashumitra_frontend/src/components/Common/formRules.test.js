import { describe, it, expect } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { validators, SPECIALIZATIONS } from "./formRules.js";

describe("validators", () => {
  it("email", () => {
    expect(validators.email("farmer@example.com")).toBe("");
    expect(validators.email("  farmer@example.com  ")).toBe("");
    expect(validators.email("")).toBe(""); // empty = not validated here (required is checked elsewhere)
    for (const bad of ["plain", "a@b", "a b@c.com", "@c.com", "a@.com "]) {
      expect(validators.email(bad), bad).not.toBe("");
    }
  });

  it("phone", () => {
    for (const ok of ["9876543210", "+91 98765 43210", "098-765-4321", "+919876543210"]) {
      expect(validators.phone(ok), ok).toBe("");
    }
    for (const bad of ["12345", "abcdefghij", "98765 4321x0", "1234567890123456"]) {
      expect(validators.phone(bad), bad).not.toBe("");
    }
    expect(validators.phone("")).toBe("");
  });

  it("password needs 8+ characters (matches backend rule)", () => {
    expect(validators.password("1234567")).not.toBe("");
    expect(validators.password("12345678")).toBe("");
    expect(validators.password("")).toBe("");
  });

  it("pincode is exactly 6 digits", () => {
    expect(validators.pincode("411001")).toBe("");
    for (const bad of ["41100", "4110011", "41100a", "411 001"]) {
      expect(validators.pincode(bad), bad).not.toBe("");
    }
  });
});

describe("SPECIALIZATIONS", () => {
  it("has unique, non-empty entries", () => {
    expect(SPECIALIZATIONS.length).toBeGreaterThan(5);
    expect(new Set(SPECIALIZATIONS).size).toBe(SPECIALIZATIONS.length);
    SPECIALIZATIONS.forEach((s) => expect(s.trim()).not.toBe(""));
  });

  // The backend validates against an enum; a mismatch makes signup fail with a 400/500.
  it("matches the backend Doctor enum (skipped when the backend folder is not present)", () => {
    const file = path.resolve(process.cwd(), "../pashumitra_backend/models/Doctor/DoctorModel.js"); // vitest runs from the app folder
    if (!existsSync(file)) return;
    const src = readFileSync(file, "utf8");
    const block = src.match(/const vetSpecializations = \[([\s\S]*?)\];/);
    expect(block, "vetSpecializations array not found in DoctorModel.js").toBeTruthy();
    const backend = [...block[1].matchAll(/"([^"]+)"/g)].map((m) => m[1]);
    expect(SPECIALIZATIONS).toEqual(backend);
  });
});
