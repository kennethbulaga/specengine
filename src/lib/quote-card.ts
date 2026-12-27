import type { PriceMode, UseCase } from "@/data/schemas";

export function getQuoteCardApiUrl(params: {
  b: string;
  m: PriceMode;
  u: UseCase;
  t?: string;
}): string {
  const search = new URLSearchParams({
    b: params.b,
    m: params.m,
    u: params.u,
  });
  if (params.t) search.set("t", params.t);
  return `/api/quote-card?${search.toString()}`;
}

function isInAppBrowser(): boolean {
  if (typeof navigator === "undefined") return false;
  return /FBAN|FBAV|FB_IAB|Instagram|Messenger|Line/i.test(navigator.userAgent);
}

/**
 * 3-tier Messenger-IAB-safe PNG delivery:
 * 1) navigator.share({ files }) when supported
 * 2) <a download> on standard desktop/mobile browsers
 * 3) Fall back to "preview_only" so the modal prompts "Long-press image to Save/Share"
 */
export async function shareOrDownloadQuoteCard(
  imageUrl: string,
  filename: string,
): Promise<"shared" | "downloaded" | "preview_only"> {
  if (typeof window === "undefined") return "preview_only";

  try {
    const response = await fetch(imageUrl);
    if (!response.ok) return "preview_only";
    const blob = await response.blob();
    const file = new File([blob], filename, { type: "image/png" });

    if (
      typeof navigator !== "undefined" &&
      typeof navigator.canShare === "function" &&
      navigator.canShare({ files: [file] }) &&
      typeof navigator.share === "function"
    ) {
      await navigator.share({
        files: [file],
        title: "PC Build Quote",
      });
      return "shared";
    }

    if (isInAppBrowser()) {
      return "preview_only";
    }

    const objectUrl = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = objectUrl;
    anchor.download = filename;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
    return "downloaded";
  } catch {
    return "preview_only";
  }
}
