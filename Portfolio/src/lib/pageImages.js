// The fixed photos built into each page. Admin (Photos → Page photos) can replace any of them;
// replacements are saved in profile.pageImages[slot] = { url, alt, caption }.
import { usePortfolioData } from "../context/PortfolioDataContext";
import { resolveMediaUrl } from "./portfolioApi";
import recruiterPhoto from "../assets/images/recruiter-photo.webp";
import writerImg from "../assets/images/writer.webp";
import explorerImage from "../assets/images/explorer.webp";
import peepalFarmsImg from "../assets/images/peepalFarms.png";
import sheriyansImg from "../assets/images/sheriyans.png";
import birdImg from "../pages/Writer/assets/flying-bird.png";

export const PAGE_IMAGE_SLOTS = [
  {
    key: "recruiterHero",
    page: "Recruiter page",
    label: "Main photo (beside your name)",
    src: recruiterPhoto,
    alt: "Esha Bajaj speaking at PW Institute of Innovation",
    caption: "On stage at PW Institute of Innovation",
    hasCaption: true,
    defaultSize: { width: 300, height: 375 },
  },
  {
    key: "writerHero",
    page: "Writer page",
    label: "Main photo (in the scalloped frame)",
    src: writerImg,
    alt: "Esha Bajaj",
    defaultSize: { width: 300, height: 375 },
  },
  {
    key: "writerJourney1",
    page: "Writer page",
    label: "Journey: first entry image",
    src: peepalFarmsImg,
    alt: "Peepal Farm Toons",
    hint: "Shown small, like a logo.",
    defaultSize: { width: 160, height: 140 },
  },
  {
    key: "writerJourney2",
    page: "Writer page",
    label: "Journey: second entry image",
    src: sheriyansImg,
    alt: "Sheriyans Coding School",
    hint: "Shown small, like a logo.",
    defaultSize: { width: 160, height: 140 },
  },
  {
    key: "writerJourney3",
    page: "Writer page",
    label: "Journey: third entry image",
    src: birdImg,
    alt: "",
    defaultSize: { width: 160 },
  },
  {
    key: "explorerHero",
    page: "Explorer page",
    label: "Main illustration (on the case-study board)",
    src: explorerImage,
    alt: "Esha Bajaj exploring product ideas",
    hint: "Works best as a cut-out with a transparent background (PNG or WebP). By default its height follows the board.",
    defaultSize: {},
  },
];

const SLOT_BY_KEY = Object.fromEntries(PAGE_IMAGE_SLOTS.map((slot) => [slot.key, slot]));

/** The image to show for a slot: the admin's replacement if there is one, else the built-in photo. */
export function resolvePageImage(profile, key) {
  const slot = SLOT_BY_KEY[key];
  const custom = profile?.pageImages?.[key];
  return {
    src: custom?.url ? resolveMediaUrl(custom.url) : slot.src,
    alt: custom?.alt ?? (custom?.url ? "" : slot.alt),
    caption: custom?.caption ?? slot.caption ?? "",
    isCustom: Boolean(custom?.url),
    style: sizeStyle(custom),
  };
}

export const MIN_SIZE = 40;
export const MAX_SIZE = 2000;

/** A saved width/height (in px) as a number, or null when unset or invalid. */
export function cleanSize(value) {
  const n = Math.round(Number(value));
  if (value === "" || value == null || !Number.isFinite(n)) return null;
  return Math.min(MAX_SIZE, Math.max(MIN_SIZE, n));
}

/**
 * Inline CSS variables for an image's chosen size. Each page's CSS reads --img-w / --img-h /
 * --img-fit with its own defaults, so an unset value keeps the page's normal size.
 */
export function sizeStyle(item) {
  const style = {};
  const width = cleanSize(item?.width);
  const height = cleanSize(item?.height);
  if (width) style["--img-w"] = `${width}px`;
  if (height) style["--img-h"] = `${height}px`;
  if (item?.fit === "contain" || item?.fit === "cover") style["--img-fit"] = item.fit;
  // "Show the whole photo" with no fixed height: keep the photo's own shape, no fixed frame.
  if (item?.fit === "contain" && !height) style["--img-ratio"] = "auto";
  return style;
}

/** Saved size → the strings the admin form edits. */
export function sizeToForm(item) {
  return {
    width: item?.width ? String(item.width) : "",
    height: item?.height ? String(item.height) : "",
    fit: item?.fit === "contain" || item?.fit === "cover" ? item.fit : "",
  };
}

/** Admin form strings → what gets saved (null = the page's normal size). */
export function sizeFromForm(form) {
  return { width: cleanSize(form.width), height: cleanSize(form.height), fit: form.fit === "contain" || form.fit === "cover" ? form.fit : null };
}

export function usePageImage(key) {
  const { profile } = usePortfolioData();
  return resolvePageImage(profile, key);
}
