"use client";

import { useState } from "react";
import {
  ChatCircleText,
  Copy,
  DownloadSimple,
  Image as ImageIcon,
  Link as LinkIcon,
  PaperPlaneTilt,
} from "@phosphor-icons/react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ACTIVE_STORE } from "@/config/active-store";
import type { BuildParts, BuildScope, PriceMode, UseCase } from "@/data/schemas";
import { getBuildPrice } from "@/engine/scoring";
import { serializeBuildParts } from "@/lib/build-url";
import {
  buildMessengerUrl,
  buildViberUrl,
  copyTextWithFallback,
  formatPhp,
  formatTextQuote,
} from "@/lib/format-quote";
import {
  getQuoteCardApiUrl,
  shareOrDownloadQuoteCard,
} from "@/lib/quote-card";

interface QuoteExportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  parts: BuildParts;
  scope: BuildScope;
  useCase: UseCase;
  priceMode: PriceMode;
  tierLabel: string;
}

export function QuoteExportDialog({
  open,
  onOpenChange,
  parts,
  scope,
  useCase,
  priceMode,
  tierLabel,
}: QuoteExportDialogProps) {
  const [showPngPreview, setShowPngPreview] = useState(false);
  const [downloadingPng, setDownloadingPng] = useState(false);

  const bParam = serializeBuildParts(parts);
  const total = getBuildPrice(parts, priceMode);

  const getShareUrl = () => {
    if (typeof window === "undefined") return "";
    const url = new URL(window.location.href);
    url.pathname = "/builder";
    url.searchParams.set("b", bParam);
    url.searchParams.set("m", priceMode);
    url.searchParams.set("scope", scope);
    url.searchParams.set("useCase", useCase);
    return url.toString();
  };

  const getQuoteText = () =>
    formatTextQuote({
      store: ACTIVE_STORE,
      parts,
      scope,
      useCase,
      priceMode,
      tierLabel,
      shareUrl: getShareUrl(),
    });

  const handleCopyText = async () => {
    const ok = await copyTextWithFallback(getQuoteText());
    if (ok) {
      toast.success("Quote copied to clipboard");
    } else {
      toast.error("Could not copy automatically — select text manually");
    }
  };

  const handleCopyLink = async () => {
    const ok = await copyTextWithFallback(getShareUrl());
    if (ok) {
      toast.success("Shareable build link copied");
    } else {
      toast.error("Could not copy link");
    }
  };

  const handleMessenger = async () => {
    const text = getQuoteText();
    await copyTextWithFallback(text);
    toast.success("Quote copied! Paste in Messenger if pre-fill is empty.");
    window.open(
      buildMessengerUrl(ACTIVE_STORE.channels.messengerPage, text),
      "_blank",
      "noopener,noreferrer",
    );
  };

  const handleViber = async () => {
    const text = getQuoteText();
    await copyTextWithFallback(text);
    toast.success("Quote copied! Paste in Viber to send.");
    window.open(
      buildViberUrl(ACTIVE_STORE.channels.viberNumber, text),
      "_blank",
      "noopener,noreferrer",
    );
  };

  const cardUrl = getQuoteCardApiUrl({
    b: bParam,
    m: priceMode,
    u: useCase,
    t: tierLabel,
  });

  const handleSavePng = async () => {
    setDownloadingPng(true);
    try {
      const outcome = await shareOrDownloadQuoteCard(
        cardUrl,
        `${ACTIVE_STORE.slug}-quote.png`,
      );
      if (outcome === "shared") {
        toast.success("Quote card shared");
      } else if (outcome === "downloaded") {
        toast.success("Quote card PNG saved");
      } else {
        setShowPngPreview(true);
        toast.info("Long-press the image below to Save or Share");
      }
    } finally {
      setDownloadingPng(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sheet-scroll max-h-[90dvh] rounded-3xl bg-card p-5 sm:max-w-lg sm:p-6">
        <DialogHeader className="pr-9">
          <DialogTitle className="text-xl font-semibold tracking-[-0.02em]">
            Send or Save Quote
          </DialogTitle>
          <DialogDescription className="text-sm text-muted-foreground tabular-nums">
            {tierLabel} • {formatPhp(total)} ({priceMode.toUpperCase()})
          </DialogDescription>
        </DialogHeader>

        <div className="min-w-0 space-y-3 pt-1">
          {/* Primary Copy-First Handoff CTAs */}
          <button
            type="button"
            onClick={handleMessenger}
            className="pressable inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary/90 sm:px-5"
          >
            <PaperPlaneTilt className="size-4 shrink-0" weight="fill" aria-hidden="true" />
            <span className="truncate">Copy &amp; Send to Messenger</span>
          </button>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleViber}
              className="pressable inline-flex min-h-11 min-w-0 items-center justify-center gap-1.5 rounded-full border border-border bg-background px-2.5 text-xs font-semibold text-foreground hover:bg-muted sm:px-3 sm:text-sm"
            >
              <ChatCircleText className="size-4 shrink-0" weight="duotone" aria-hidden="true" />
              <span className="truncate">Viber</span>
            </button>

            <button
              type="button"
              onClick={handleCopyText}
              className="pressable inline-flex min-h-11 min-w-0 items-center justify-center gap-1.5 rounded-full border border-border bg-background px-2.5 text-xs font-semibold text-foreground hover:bg-muted sm:px-3 sm:text-sm"
            >
              <Copy className="size-4 shrink-0" aria-hidden="true" />
              <span className="truncate">Copy Text</span>
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleCopyLink}
              className="pressable inline-flex min-h-11 min-w-0 items-center justify-center gap-1.5 rounded-full border border-border bg-background px-2.5 text-xs font-semibold text-foreground hover:bg-muted sm:px-3 sm:text-sm"
            >
              <LinkIcon className="size-4 shrink-0" weight="bold" aria-hidden="true" />
              <span className="truncate">Copy Link</span>
            </button>

            <button
              type="button"
              disabled={downloadingPng}
              onClick={() => setShowPngPreview((prev) => !prev)}
              className="pressable inline-flex min-h-11 min-w-0 items-center justify-center gap-1.5 rounded-full border border-border bg-background px-2.5 text-xs font-semibold text-foreground hover:bg-muted sm:px-3 sm:text-sm"
            >
              <ImageIcon className="size-4 shrink-0" aria-hidden="true" />
              <span className="truncate">
                {showPngPreview ? "Hide PNG Card" : "Quote Card PNG"}
              </span>
            </button>
          </div>

          {/* Messenger-IAB-Safe PNG Preview & 3-Tier Download */}
          {showPngPreview && (
            <div className="space-y-2.5 rounded-2xl border border-border bg-background p-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={cardUrl}
                alt={`${tierLabel} Quote Card`}
                className="w-full rounded-xl border border-border"
              />
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs text-muted-foreground">
                  On Messenger/iOS? Long-press the image to Save or Share.
                </p>
                <button
                  type="button"
                  disabled={downloadingPng}
                  onClick={handleSavePng}
                  className="pressable inline-flex min-h-10 shrink-0 items-center justify-center gap-1.5 rounded-full bg-foreground px-4 text-xs font-semibold text-background"
                >
                  <DownloadSimple className="size-3.5" weight="bold" aria-hidden="true" />
                  {downloadingPng ? "Preparing..." : "Save / Share PNG"}
                </button>
              </div>
            </div>
          )}

          {/* Compact Text Preview */}
          <pre className="max-h-44 max-w-full min-w-0 overflow-x-auto overflow-y-auto rounded-xl border border-border bg-background p-3 text-xs leading-relaxed break-words whitespace-pre-wrap [overflow-wrap:anywhere] text-muted-foreground">
            {getQuoteText()}
          </pre>
        </div>
      </DialogContent>
    </Dialog>
  );
}
