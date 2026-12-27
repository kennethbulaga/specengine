const DEFAULT_SITE_URL = "https://specengine.kennethbulaga.co";

export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL?.trim() || DEFAULT_SITE_URL
).replace(/\/+$/, "");

export const IS_PREVIEW_DEPLOYMENT = process.env.VERCEL_ENV === "preview";
