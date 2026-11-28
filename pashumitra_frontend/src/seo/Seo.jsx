import { useEffect } from "react";
import { DEFAULT_IMAGE, IMAGE_ALT, LOCALE, SITE_NAME, absoluteUrl } from "./routes";

/**
 * Per-route metadata. React 19 hoists <title>, <meta> and <link> into <head>.
 * Tags shipped in index.html / the prerendered HTML carry `data-seo-static`;
 * they are removed on mount so only the live route's tags remain.
 */
export default function Seo({
  title,
  description,
  path = "/",
  image = DEFAULT_IMAGE,
  noindex = false,
  jsonLd,
}) {
  useEffect(() => {
    document.head
      .querySelectorAll("[data-seo-static]")
      .forEach((node) => node.remove());
  }, []);

  const url = absoluteUrl(path);
  const imageUrl = absoluteUrl(image);
  const ld = jsonLd ? (Array.isArray(jsonLd) ? jsonLd : [jsonLd]) : [];

  return (
    <>
      <title>{title}</title>
      {description && <meta name="description" content={description} />}
      <meta
        name="robots"
        content={noindex ? "noindex, nofollow" : "index, follow, max-image-preview:large"}
      />
      {!noindex && <link rel="canonical" href={url} />}
      {!noindex && <link rel="alternate" hrefLang="en-IN" href={url} />}
      {!noindex && <link rel="alternate" hrefLang="x-default" href={url} />}

      <meta property="og:type" content="website" />
      <meta property="og:site_name" content={SITE_NAME} />
      <meta property="og:locale" content={LOCALE} />
      <meta property="og:title" content={title} />
      {description && <meta property="og:description" content={description} />}
      <meta property="og:url" content={url} />
      <meta property="og:image" content={imageUrl} />
      <meta property="og:image:width" content="1200" />
      <meta property="og:image:height" content="630" />
      <meta property="og:image:alt" content={IMAGE_ALT} />

      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={title} />
      {description && <meta name="twitter:description" content={description} />}
      <meta name="twitter:image" content={imageUrl} />
      <meta name="twitter:image:alt" content={IMAGE_ALT} />

      {ld.map((item, i) => (
        <script
          key={i}
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(item).replace(/</g, "\\u003c"),
          }}
        />
      ))}
    </>
  );
}
