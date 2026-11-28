import { describe, it, expect } from "vitest";
import { ROUTES, NOT_FOUND_SEO, publicPaths, sitemapPaths, pageSeo, absoluteUrl, SITE_URL } from "./routes.js";

// Mirrors the rules enforced by scripts/prerender-meta.mjs (a violation fails `npm run build`).
describe("SEO route data", () => {
  const entries = Object.entries(ROUTES);

  it("has routes", () => {
    expect(entries.length).toBeGreaterThan(3);
    expect(ROUTES["/"]).toBeDefined();
  });

  it.each(entries)("%s: title is non-empty and <= 60 chars", (_path, r) => {
    expect(r.title.trim().length).toBeGreaterThan(0);
    expect(r.title.length).toBeLessThanOrEqual(60);
  });

  it.each(entries)("%s: description is 120-160 chars", (_path, r) => {
    expect(r.description.length).toBeGreaterThanOrEqual(120);
    expect(r.description.length).toBeLessThanOrEqual(160);
  });

  it("paths are absolute, unique and have no trailing slash (except root)", () => {
    const paths = publicPaths();
    expect(new Set(paths).size).toBe(paths.length);
    for (const p of paths) {
      expect(p.startsWith("/")).toBe(true);
      if (p !== "/") expect(p.endsWith("/")).toBe(false);
    }
  });

  it("titles are unique across routes", () => {
    const titles = entries.map(([, r]) => r.title);
    expect(new Set(titles).size).toBe(titles.length);
  });

  it("sitemapPaths is a subset of publicPaths and excludes noindex routes", () => {
    const all = new Set(publicPaths());
    for (const p of sitemapPaths()) {
      expect(all.has(p)).toBe(true);
      expect(ROUTES[p].noindex).toBeFalsy();
    }
    expect(sitemapPaths()).toContain("/");
  });

  it("jsonLd factories produce serialisable objects", () => {
    for (const [, r] of entries) {
      if (!r.jsonLd) continue;
      const data = r.jsonLd();
      expect(() => JSON.stringify(data)).not.toThrow();
    }
  });

  it("pageSeo returns props for a known path and throws for unknown ones", () => {
    const seo = pageSeo("/");
    expect(seo.title).toBe(ROUTES["/"].title);
    expect(seo.path).toBe("/");
    expect(() => pageSeo("/definitely-missing")).toThrow();
  });

  it("absoluteUrl builds canonical URLs", () => {
    expect(absoluteUrl("/about")).toBe(`${SITE_URL}/about`);
    expect(absoluteUrl("about")).toBe(`${SITE_URL}/about`);
    expect(absoluteUrl("https://other.example/x")).toBe("https://other.example/x");
    expect(absoluteUrl()).toBe(`${SITE_URL}/`);
  });

  it("404 page is noindex", () => {
    expect(NOT_FOUND_SEO.noindex).toBe(true);
  });
});
