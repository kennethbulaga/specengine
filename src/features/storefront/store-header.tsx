"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

function SpecEngineMark() {
  return (
    <svg
      viewBox="0 0 256 256"
      className="size-6 shrink-0"
      aria-hidden="true"
    >
      <rect width="256" height="256" rx="57.6" fill="var(--primary)" />
      <g transform="translate(23.17 23.17) scale(0.819)" fill="#FFFFFF">
        <path d="M 56 28 H 224 V 68 H 72 V 108 H 132 L 92 148 H 56 L 32 124 V 52 Z" />
        <path d="M 200 228 H 32 V 188 H 184 V 148 H 124 L 164 108 H 200 L 224 132 V 204 Z" />
      </g>
    </svg>
  );
}

export function StoreHeader() {
  const pathname = usePathname();
  const isBuilder = pathname.startsWith("/builder");
  const isPricelist = pathname.startsWith("/pricelist");
  const isDocs = pathname.startsWith("/docs");
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={cn(
        "safe-top sticky top-0 z-40 bg-background text-foreground transition-[border-color] duration-150",
        scrolled ? "border-b border-border" : "border-b border-transparent",
      )}
    >
      <div className="mx-auto flex h-12 max-w-5xl items-center justify-between gap-3 px-4 sm:gap-4 sm:px-6">
        <Link
          href="/"
          aria-label="SpecEngine home"
          className="pressable inline-flex min-h-11 items-center gap-2 rounded-md font-heading text-sm font-semibold tracking-[-0.02em] text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <SpecEngineMark />
          <span>SpecEngine</span>
        </Link>

        <nav
          aria-label="Primary navigation"
          className="flex shrink-0 items-center gap-4 text-xs sm:gap-6"
        >
          <Link
            href="/builder"
            aria-current={isBuilder ? "page" : undefined}
            className={cn(
              "pressable inline-flex min-h-11 items-center font-medium transition-colors",
              isBuilder
                ? "text-foreground"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            Quote Engine
          </Link>
          <Link
            href="/pricelist"
            aria-current={isPricelist ? "page" : undefined}
            className={cn(
              "pressable inline-flex min-h-11 items-center font-medium transition-colors",
              isPricelist
                ? "text-foreground"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            Pricelist
          </Link>
          <Link
            href="/docs"
            aria-current={isDocs ? "page" : undefined}
            className={cn(
              "pressable inline-flex min-h-11 items-center font-medium transition-colors",
              isDocs
                ? "text-foreground"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            Docs
          </Link>
        </nav>
      </div>
    </header>
  );
}
