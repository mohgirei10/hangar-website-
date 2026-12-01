"use client";

import React, { useEffect, useMemo, useRef } from "react";
import { useCart } from "@/lib/cart";
import { renderGarmentDataUrl } from "@/lib/garments";
import { FREE_SHIPPING_THRESHOLD, type Product } from "@/lib/products";
import { triggerHaptic } from "./Header";

export default function CartDrawer() {
  const {
    items,
    isOpen,
    subtotal,
    openCart,
    closeCart,
    updateQuantity,
    removeItem,
    clearCart,
  } = useCart();

  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const openerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      openerRef.current = document.activeElement as HTMLElement | null;
      const frame = requestAnimationFrame(() => {
        closeBtnRef.current?.focus();
      });
      const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === "Escape") {
          e.preventDefault();
          closeCart();
        }
      };
      window.addEventListener("keydown", handleKeyDown);
      return () => {
        cancelAnimationFrame(frame);
        window.removeEventListener("keydown", handleKeyDown);
      };
    } else if (openerRef.current) {
      openerRef.current.focus();
      openerRef.current = null;
    }
  }, [isOpen, closeCart]);

  useEffect(() => {
    const win = window as unknown as { __hangarOpenCart?: () => void };
    win.__hangarOpenCart = openCart;
    return () => {
      delete win.__hangarOpenCart;
    };
  }, [openCart]);

  const progressPct = useMemo(
    () => Math.min(100, Math.round((subtotal / FREE_SHIPPING_THRESHOLD) * 100)),
    [subtotal]
  );
  const remainingForFreeShipping = Math.max(
    0,
    FREE_SHIPPING_THRESHOLD - subtotal
  );

  if (!isOpen) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-wine-dark/45 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping bag"
      onClick={closeCart}
    >
      <aside
        className="relative flex h-full w-full max-w-md flex-col justify-between border-l border-wine/20 bg-sage-pale text-wine shadow-editorial pb-[max(1.25rem,env(safe-area-inset-bottom))]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="border-b border-wine/15 px-5 pt-5 pb-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl font-semibold">Your bag</h2>
            <button
              ref={closeBtnRef}
              type="button"
              onClick={closeCart}
              aria-label="Close bag"
              className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center border border-wine/25 text-sm font-medium text-wine transition-colors hover:bg-sage"
            >
              Close
            </button>
          </div>

          <div className="mt-4">
            <p className="text-xs font-medium text-wine/85">
              {remainingForFreeShipping === 0
                ? "Complimentary shipping unlocked on this order."
                : `$${remainingForFreeShipping} away from complimentary shipping`}
            </p>
            <div
              className="mt-2 h-1.5 w-full overflow-hidden bg-sage"
              aria-hidden="true"
            >
              <div
                className="h-full bg-ember transition-[width] duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-start justify-center py-12">
              <p className="font-display text-2xl font-semibold text-wine">
                Your rail bag is empty.
              </p>
              <p className="mt-2 text-sm leading-relaxed text-wine/75">
                Select a hanging piece on the rail to inspect its cut, check
                sizing, and add it to your bag.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-wine/15">
              {items.map((item) => {
                const thumb = renderGarmentDataUrl({
                  id: item.productId,
                  slug: item.productId,
                  name: item.name,
                  category: item.category,
                  price: item.price,
                  silhouette: item.silhouette,
                  fabricTone: item.fabricTone,
                  sizes: ["M"],
                  soldOutSizes: [],
                  material: "",
                  care: "",
                  sizeNote: "",
                  railOffset: 0,
                } satisfies Product);

                return (
                  <li
                    key={`${item.productId}-${item.size}`}
                    className="flex gap-4 py-4 first:pt-0"
                  >
                    {thumb ? (
                      <img
                        src={thumb}
                        alt={item.name}
                        className="h-24 w-20 shrink-0 border border-wine/15 object-cover bg-sage"
                      />
                    ) : (
                      <div className="h-24 w-20 shrink-0 border border-wine/15 bg-sage" />
                    )}

                    <div className="flex flex-1 flex-col justify-between">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-display text-lg font-semibold leading-tight">
                            {item.name}
                          </p>
                          <p className="mt-0.5 text-xs text-wine/70">
                            {item.category} · Size {item.size}
                          </p>
                        </div>
                        <p className="text-sm font-semibold tabular-nums">
                          ${item.price * item.quantity}
                        </p>
                      </div>

                      <div className="mt-3 flex items-center justify-between">
                        <div className="inline-flex items-center border border-wine/25 bg-sage">
                          <button
                            type="button"
                            onClick={() => {
                              triggerHaptic(8);
                              updateQuantity(item.productId, item.size, -1);
                            }}
                            aria-label={`Decrease quantity of ${item.name}`}
                            className="inline-flex h-8 w-8 items-center justify-center text-sm font-medium hover:bg-sage-mist"
                          >
                            -
                          </button>
                          <span className="min-w-[28px] text-center text-xs font-semibold tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              triggerHaptic(8);
                              updateQuantity(item.productId, item.size, 1);
                            }}
                            aria-label={`Increase quantity of ${item.name}`}
                            className="inline-flex h-8 w-8 items-center justify-center text-sm font-medium hover:bg-sage-mist"
                          >
                            +
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            triggerHaptic(12);
                            removeItem(item.productId, item.size);
                          }}
                          className="text-xs font-medium text-wine/75 underline decoration-wine/35 underline-offset-4 hover:text-wine"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="border-t border-wine/15 bg-sage px-5 pt-4">
          <div className="flex items-baseline justify-between">
            <span className="text-sm font-medium text-wine/80">Subtotal</span>
            <span className="font-display text-2xl font-semibold tabular-nums">
              ${subtotal}
            </span>
          </div>
          <p className="mt-1 text-xs text-wine/70">
            Simulated local bag · Taxes and duties calculated at dispatch.
          </p>
          <div className="mt-4 flex gap-2.5">
            <button
              type="button"
              disabled={items.length === 0}
              onClick={() => {
                triggerHaptic([12, 20, 12]);
                clearCart();
                closeCart();
              }}
              className="min-h-[46px] flex-1 bg-ember px-4 py-2.5 text-sm font-semibold text-sage-pale shadow-tactile transition-colors hover:bg-ember-deep disabled:cursor-not-allowed disabled:opacity-40"
            >
              Complete local order
            </button>
          </div>
        </div>
      </aside>
    </div>
  );
}
