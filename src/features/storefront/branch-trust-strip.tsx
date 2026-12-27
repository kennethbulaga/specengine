import Link from "next/link";
import { ACTIVE_CATALOG, ACTIVE_STORE } from "@/config/active-store";

export function BranchTrustStrip() {
  return (
    <footer className="border-t border-border bg-[#f5f5f7] text-muted-foreground">
      <div className="mx-auto flex max-w-5xl flex-col justify-between gap-4 px-5 py-8 text-xs sm:flex-row sm:items-center sm:px-6">
        <p>
          Powered by{" "}
          <Link
            href="/docs"
            className="font-semibold text-foreground transition-colors hover:text-primary"
          >
            SpecEngine
          </Link>{" "}
          · Sample catalog:{" "}
          <span className="font-medium text-foreground">
            {ACTIVE_STORE.name}
          </span>{" "}
          · Configure in{" "}
          <code className="font-mono text-foreground">
            src/config/active-store.ts
          </code>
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
