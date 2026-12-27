import { StoreConfigSchema, type StoreConfig } from "@/data/schemas";

export const phDemoStore: StoreConfig = StoreConfigSchema.parse({
  slug: "ph-demo",
  name: "Kenneth PC Shop",
  shortName: "Kenneth PC",
  tagline: "Instant compatible PC quotes from real in-stock parts.",
  city: "Philippines",
  theme: {
    primaryOklch: "oklch(0.553 0.194 256.8)",
    primaryHex: "#1B5CFF",
  },
  channels: {
    messengerPage: "kennethpcshop",
    viberNumber: "+639175550198",
    facebookUrl: "https://www.facebook.com/kennethpcshop",
  },
  branches: [
    {
      name: "Main Showroom",
      address: "Unit 204, Tech Plaza Commercial Center",
      hours: "Mon–Sat, 9:30 AM – 7:00 PM",
      mapsUrl: "https://maps.google.com/?q=Philippines+PC+Showroom",
      phone: "0917-555-0198",
    },
    {
      name: "South Pickup Hub",
      address: "Ground Floor, Southway Arcade",
      hours: "Mon–Sat, 10:00 AM – 6:30 PM",
      mapsUrl: "https://maps.google.com/?q=Philippines+Pickup+Hub",
      phone: "0917-555-0199",
    },
  ],
  warrantyHighlights: [
    "1-year local shop warranty on all brand-new parts",
    "Free assembly, BIOS update & 30-min stress test",
    "7-day outright replacement for factory defects",
  ],
  policyFooter:
    "Hardware only • Free assembly, BIOS update & stress-test • Prices subject to stock confirmation",
});
