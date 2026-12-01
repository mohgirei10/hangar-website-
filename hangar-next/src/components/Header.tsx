"use client";

import React, { useEffect, useRef } from "react";
import { useCart } from "@/lib/cart";

export function triggerHaptic(pattern: number | number[] = 12): void {
  if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
    try {
      navigator.vibrate(pattern);
    } catch {
      // Ignore unsupported environments
    }
  }
}

export default function Header() {
  const { totalCount, openCart, lastAnnouncement } = useCart();
  const bagBtnRef = useRef<HTMLButtonElement | null>(null);
  const prevCountRef = useRef<number>(totalCount);

  useEffect(() => {
    if (totalCount > prevCountRef.current && bagBtnRef.current) {
      const el = bagBtnRef.current;
      el.animate(
        [
          { transform: "scale(1)" },
          { transform: "scale(1.08)" },
          { transform: "scale(1)" },
        ],
        { duration: 280, easing: "cubic-bezier(0.22, 1, 0.36, 1)" }
      );
      triggerHaptic([10, 24, 12]);
    }
    prevCountRef.current = totalCount;
  }, [totalCount]);

  return (
    <header className="fixed inset-x-0 top-0 z-40 pointer-events-none pt-[max(0.75rem,env(safe-area-inset-top))]">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 sm:px-7">
        <a
          href="#main-content"
          className="pointer-events-auto inline-flex items-center gap-2.5 border border-wine/20 bg-sage-pale/90 px-3.5 py-2 text-wine backdrop-blur-sm transition-colors hover:border-wine/45"
        >
          <span className="h-2 w-2 rounded-full bg-ember" aria-hidden="true" />
          <span className="font-display text-xl font-semibold tracking-tight leading-none">
            Hangar
          </span>
        </a>

        <button
          ref={bagBtnRef}
          id="hangar-bag-button"
          type="button"
          onClick={() => {
            triggerHaptic(10);
            openCart();
          }}
          aria-label={`Open bag with ${totalCount} ${totalCount === 1 ? "item" : "items"}`}
          className="pointer-events-auto inline-flex min-h-[44px] items-center gap-2.5 border border-wine bg-wine px-4 py-2 text-sm font-medium text-sage-pale shadow-tactile transition-colors hover:bg-wine-mid active:scale-[0.98]"
        >
          <span>Bag</span>
          <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-ember px-1.5 text-xs font-semibold text-sage-pale tabular-nums">
            {totalCount}
          </span>
        </button>
      </div>
      <span className="sr-only" role="status" aria-live="polite">
        {lastAnnouncement}
      </span>
    </header>
  );
}
