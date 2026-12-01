import { useEffect } from "react";

export const SITE_URL = "https://eshabajaj.vercel.app";
export const SITE_NAME = "Esha Bajaj";
const DEFAULT_IMAGE = `${SITE_URL}/og-image.jpg`;

function setMeta(attr, key, content) {
  let tag = document.head.querySelector(`meta[${attr}="${key}"]`);
  if (!content) {
    tag?.remove();
    return;
  }
  if (!tag) {
    tag = document.createElement("meta");
    tag.setAttribute(attr, key);
    document.head.appendChild(tag);
  }
  tag.setAttribute("content", content);
}

function setCanonical(url) {
  let link = document.head.querySelector('link[rel="canonical"]');
  if (!link) {
    link = document.createElement("link");
    link.rel = "canonical";
    document.head.appendChild(link);
  }
  link.href = url;
}

function setJsonLd(data) {
  const id = "page-jsonld";
  document.getElementById(id)?.remove();
  if (!data) return;
  const script = document.createElement("script");
  script.type = "application/ld+json";
  script.id = id;
  script.textContent = JSON.stringify({ "@context": "https://schema.org", ...data });
  document.head.appendChild(script);
}

/** Makes an absolute URL for images (relative /media/... paths included). */
export function absoluteUrl(path) {
  if (!path) return "";
  if (/^https?:\/\//.test(path)) return path;
  return `${SITE_URL}${path.startsWith("/") ? "" : "/"}${path}`;
}

/** Trims text to a search-snippet-sized description. */
export function snippet(text, max = 158) {
  const plain = String(text || "")
    .replace(/[#*_>`[\]()!]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  return plain.length > max ? `${plain.slice(0, max - 1).replace(/\s+\S*$/, "")}…` : plain;
}

/**
 * Sets this page's title, description, canonical URL, link-preview tags and structured data.
 * Google renders the app, so these are what it indexes for each route.
 */
export function usePageMeta({ title, description, path = "/", image, type = "website", jsonLd, noindex = false }) {
  const jsonLdKey = jsonLd ? JSON.stringify(jsonLd) : "";

  useEffect(() => {
    const fullTitle = title ? `${title} | ${SITE_NAME}` : `${SITE_NAME} | Software Engineer & Product Builder`;
    const url = `${SITE_URL}${path}`;
    const imageUrl = absoluteUrl(image) || DEFAULT_IMAGE;

    document.title = fullTitle;
    setMeta("name", "description", description);
    setMeta("name", "robots", noindex ? "noindex, nofollow" : "index, follow, max-image-preview:large");
    setCanonical(url);
    setMeta("property", "og:type", type);
    setMeta("property", "og:title", fullTitle);
    setMeta("property", "og:description", description);
    setMeta("property", "og:url", url);
    setMeta("property", "og:image", imageUrl);
    setMeta("name", "twitter:title", fullTitle);
    setMeta("name", "twitter:description", description);
    setMeta("name", "twitter:image", imageUrl);
    setJsonLd(jsonLdKey ? JSON.parse(jsonLdKey) : null);
  }, [title, description, path, image, type, jsonLdKey, noindex]);
}

/** Structured data for a blog post or case study. */
export function articleJsonLd({ title, description, path, image, published, type = "BlogPosting" }) {
  const date = published ? new Date(published) : null;
  return {
    "@type": type,
    headline: title,
    description,
    url: `${SITE_URL}${path}`,
    mainEntityOfPage: `${SITE_URL}${path}`,
    image: absoluteUrl(image) || DEFAULT_IMAGE,
    ...(date && !Number.isNaN(date.getTime()) ? { datePublished: date.toISOString() } : {}),
    author: { "@type": "Person", "@id": `${SITE_URL}/#person`, name: "Esha Bajaj", url: `${SITE_URL}/` },
    publisher: { "@type": "Person", "@id": `${SITE_URL}/#person`, name: "Esha Bajaj" },
  };
}
