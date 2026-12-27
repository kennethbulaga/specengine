import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site-url";

const LAST_CONTENT_UPDATE = "2026-12-27";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: SITE_URL,
      lastModified: LAST_CONTENT_UPDATE,
    },
    {
      url: `${SITE_URL}/builder`,
      lastModified: LAST_CONTENT_UPDATE,
    },
    {
      url: `${SITE_URL}/pricelist`,
      lastModified: LAST_CONTENT_UPDATE,
    },
    {
      url: `${SITE_URL}/docs`,
      lastModified: LAST_CONTENT_UPDATE,
    },
  ];
}
