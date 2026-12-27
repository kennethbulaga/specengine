import Link from "next/link";
import { ACTIVE_CATALOG, ACTIVE_STORE } from "@/config/active-store";

export function BranchTrustStrip() {
  return (
    <footer className="border-t border-border bg-[#f5f5f7] text-muted-foreground">
      <div className="mx-auto flex max-w-5xl flex-col justify-between gap-4 px-5 py-8 text-xs sm:flex-row sm:items-center sm:px-6">
        <p className="flex flex-wrap items-center gap-1.5">
          <span>Powered by</span>
          <Link
            href="/docs"
            className="inline-flex items-center gap-1.5 font-semibold text-foreground transition-colors hover:text-primary"
          >
            <svg
              viewBox="0 0 256 256"
              className="size-4 shrink-0"
              aria-hidden="true"
            >
              <rect width="256" height="256" rx="57.6" fill="var(--primary)" />
              <g transform="translate(23.17 23.17) scale(0.819)" fill="#FFFFFF">
                <path d="M 56 28 H 224 V 68 H 72 V 108 H 132 L 92 148 H 56 L 32 124 V 52 Z" />
                <path d="M 200 228 H 32 V 188 H 184 V 148 H 124 L 164 108 H 200 L 224 132 V 204 Z" />
              </g>
            </svg>
            SpecEngine
          </Link>
          <span>·</span>
          <span>
            Sample catalog:{" "}
            <span className="font-medium text-foreground">
              {ACTIVE_STORE.name}
            </span>
          </span>
          <span>·</span>
          <a
            href="https://kennethbulaga.co"
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-primary transition-colors hover:underline"
          >
            Need shop setup?
          </a>
        </p>

        <nav
          aria-label="Footer navigation"
          className="flex shrink-0 flex-wrap items-center gap-x-5 gap-y-2 whitespace-nowrap"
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
          <span>MIT License</span>
        </nav>
      </div>
    </footer>
  );
}
