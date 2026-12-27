import Link from "next/link";
import { ACTIVE_CATALOG, ACTIVE_STORE } from "@/config/active-store";

export function BranchTrustStrip() {
  return (
    <footer className="border-t border-border bg-[#f5f5f7] text-muted-foreground">
      <div className="mx-auto max-w-5xl px-5 py-8 text-xs sm:px-6">
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <Link
              href="/"
              className="inline-flex items-center gap-2 font-semibold text-foreground transition-colors hover:text-primary"
            >
              <svg
                viewBox="0 0 256 256"
                className="size-4 shrink-0"
                aria-hidden="true"
              >
                <rect
                  width="256"
                  height="256"
                  rx="57.6"
                  fill="var(--primary)"
                />
                <g
                  transform="translate(23.17 23.17) scale(0.819)"
                  fill="#FFFFFF"
                >
                  <path d="M 56 28 H 224 V 68 H 72 V 108 H 132 L 92 148 H 56 L 32 124 V 52 Z" />
                  <path d="M 200 228 H 32 V 188 H 184 V 148 H 124 L 164 108 H 200 L 224 132 V 204 Z" />
                </g>
              </svg>
              SpecEngine
            </Link>
            <span className="text-border" aria-hidden="true">
              |
            </span>
            <span>Sample: {ACTIVE_STORE.name}</span>
          </div>

          <nav
            aria-label="Footer navigation"
            className="flex flex-wrap items-center gap-x-5 gap-y-2"
          >
            <Link
              href="/builder"
              className="transition-colors hover:text-foreground"
            >
              Quote Engine
            </Link>
            <Link
              href="/pricelist"
              className="transition-colors hover:text-foreground"
            >
              Pricelist ({ACTIVE_CATALOG.length})
            </Link>
            <Link
              href="/docs"
              className="transition-colors hover:text-foreground"
            >
              Docs
            </Link>
            <a
              href="https://kennethbulaga.co"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-primary transition-colors hover:underline"
            >
              Shop Setup
            </a>
          </nav>
        </div>

        <div className="mt-6 flex flex-col justify-between gap-2 border-t border-border/70 pt-5 text-[11px] sm:flex-row sm:items-center">
          <p>Powered by SpecEngine · Open Source (MIT License)</p>
          <a
            href="https://kennethbulaga.co"
            target="_blank"
            rel="noopener noreferrer"
            className="transition-colors hover:text-foreground"
          >
            Built by Kenneth Bulaga
          </a>
        </div>
      </div>
    </footer>
  );
}
