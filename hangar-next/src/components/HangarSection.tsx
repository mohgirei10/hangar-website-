"use client";

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import CartDrawer from "./CartDrawer";
import { HangarEngine } from "./hangar/engine";
import type { InspectionAngle } from "./hangar/types";
import { triggerHaptic } from "./Header";
import { useCart } from "@/lib/cart";
import { flyGarmentToBag } from "@/lib/fly";
import { renderGarmentDataUrl } from "@/lib/garments";
import type { GarmentSize, Product } from "@/lib/products";

interface HangarSectionProps {
  products: Product[];
}

const FIRST_VISIT_KEY = "hangar_visited_v1";

export default function HangarSection({ products }: HangarSectionProps) {
  const { addItem, openCart } = useCart();

  const stageRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<HangarEngine | null>(null);
  const inspectorCardRef = useRef<HTMLDivElement | null>(null);
  const inspectTriggerRef = useRef<HTMLButtonElement | null>(null);

  const [activeIndex, setActiveIndex] = useState(0);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [selectedSize, setSelectedSize] = useState<GarmentSize>("M");
  const [quantity, setQuantity] = useState(1);
  const [angle, setAngle] = useState<InspectionAngle>("front");
  const [addedFeedback, setAddedFeedback] = useState(false);

  const [isReady, setIsReady] = useState(false);
  const [showEntrance, setShowEntrance] = useState(false);
  const [contextLost, setContextLost] = useState(false);
  const [isDesktopPointer, setIsDesktopPointer] = useState(false);
  const [hoverInteractive, setHoverInteractive] = useState(false);
  const [cursorPos, setCursorPos] = useState({ x: -100, y: -100, visible: false });
  const [reducedMotion, setReducedMotion] = useState(false);
  const [sheetDragY, setSheetDragY] = useState(0);

  const sheetStartYRef = useRef<number | null>(null);

  const activeProduct = products[activeIndex] ?? products[0] ?? null;

  useEffect(() => {
    if (typeof window === "undefined") return;

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(motionQuery.matches);
    const onMotionChange = () => setReducedMotion(motionQuery.matches);
    motionQuery.addEventListener("change", onMotionChange);

    const finePointerQuery = window.matchMedia("(hover: hover) and (pointer: fine)");
    setIsDesktopPointer(finePointerQuery.matches);
    const onPointerChange = () => setIsDesktopPointer(finePointerQuery.matches);
    finePointerQuery.addEventListener("change", onPointerChange);

    try {
      const visited = window.localStorage.getItem(FIRST_VISIT_KEY);
      if (!visited && !motionQuery.matches) {
        setShowEntrance(true);
        window.localStorage.setItem(FIRST_VISIT_KEY, "1");
      }
    } catch {
      // Ignore storage errors
    }

    return () => {
      motionQuery.removeEventListener("change", onMotionChange);
      finePointerQuery.removeEventListener("change", onPointerChange);
    };
  }, []);

  useEffect(() => {
    engineRef.current?.setReducedMotion(reducedMotion);
  }, [reducedMotion]);

  useEffect(() => {
    if (!showEntrance || !isReady) return;
    const timer = window.setTimeout(() => {
      setShowEntrance(false);
    }, 520);
    return () => window.clearTimeout(timer);
  }, [showEntrance, isReady]);

  useEffect(() => {
    const container = stageRef.current;
    if (!container || products.length === 0) return;

    const engine = new HangarEngine(container, products, {
      onActiveChange: (idx) => {
        setActiveIndex(idx);
      },
      onSelectProduct: (prod) => {
        setSelectedProduct(prod);
        setAddedFeedback(false);
        setSheetDragY(0);
        if (prod) {
          const firstAvailable =
            prod.sizes.find((s) => !prod.soldOutSizes.includes(s)) ??
            prod.sizes[0] ??
            "M";
          setSelectedSize(firstAvailable);
          setQuantity(1);
          setAngle("front");
        }
      },
      onHoverInteractive: (interactive) => {
        setHoverInteractive(interactive);
      },
      onReady: () => {
        setIsReady(true);
        setContextLost(false);
      },
      onContextLost: () => {
        setContextLost(true);
      },
    });

    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, [products]);

  const handleCloseInspector = useCallback(() => {
    engineRef.current?.selectProduct(null);
    requestAnimationFrame(() => {
      inspectTriggerRef.current?.focus();
    });
  }, []);

  const handleSelectAngle = useCallback((nextAngle: InspectionAngle) => {
    setAngle(nextAngle);
    engineRef.current?.setInspectionAngle(nextAngle);
    triggerHaptic(8);
  }, []);

  const isSelectedSoldOut = useMemo(() => {
    if (!selectedProduct) return false;
    return selectedProduct.soldOutSizes.includes(selectedSize);
  }, [selectedProduct, selectedSize]);

  const previewUrl = useMemo(() => {
    if (!selectedProduct) return "";
    return renderGarmentDataUrl(selectedProduct);
  }, [selectedProduct]);

  const handleAddToBag = useCallback(() => {
    if (!selectedProduct || isSelectedSoldOut) return;
    addItem(selectedProduct, selectedSize, quantity);
    setAddedFeedback(true);
    triggerHaptic([12, 22, 14]);

    const bagTarget = document.getElementById("hangar-bag-button");
    flyGarmentToBag({
      imageUrl: previewUrl,
      sourceEl: inspectorCardRef.current,
      targetEl: bagTarget,
      reducedMotion,
      onComplete: () => {
        openCart();
      },
    });
  }, [
    addItem,
    isSelectedSoldOut,
    openCart,
    previewUrl,
    quantity,
    reducedMotion,
    selectedProduct,
    selectedSize,
  ]);

  const handleStagePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDesktopPointer || e.pointerType !== "mouse") return;
    setCursorPos({ x: e.clientX, y: e.clientY, visible: true });
  };

  const handleStagePointerLeave = () => {
    setCursorPos((prev) => ({ ...prev, visible: false }));
    setHoverInteractive(false);
  };

  const handleSheetPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    sheetStartYRef.current = e.clientY;
  };

  const handleSheetPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (sheetStartYRef.current === null) return;
    const delta = Math.max(0, e.clientY - sheetStartYRef.current);
    setSheetDragY(delta);
  };

  const handleSheetPointerUp = () => {
    if (sheetStartYRef.current === null) return;
    const shouldClose = sheetDragY > 110;
    sheetStartYRef.current = null;
    setSheetDragY(0);
    if (shouldClose) {
      handleCloseInspector();
    }
  };

  return (
    <section
      aria-label="Interactive garment rail"
      className="relative h-screen min-h-[580px] w-full overflow-hidden bg-sage select-none"
      onPointerMove={handleStagePointerMove}
      onPointerLeave={handleStagePointerLeave}
    >
      <div
        ref={stageRef}
        className={`h-full w-full ${
          isDesktopPointer ? "cursor-none" : "cursor-grab active:cursor-grabbing"
        }`}
      />

      <div
        className="pointer-events-none fixed inset-0 z-10 hangar-vignette"
        aria-hidden="true"
      />

      {isDesktopPointer && cursorPos.visible && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed left-0 top-0 z-30 hangar-cursor-ring flex items-center justify-center rounded-full border border-wine/60 bg-sage-pale/40 backdrop-blur-[1px]"
          style={{
            width: hoverInteractive ? 46 : 24,
            height: hoverInteractive ? 46 : 24,
            transform: `translate3d(${
              cursorPos.x - (hoverInteractive ? 23 : 12)
            }px, ${cursorPos.y - (hoverInteractive ? 23 : 12)}px, 0)`,
            borderColor: hoverInteractive ? "#ff6b1a" : "rgba(75, 24, 39, 0.55)",
          }}
        >
          <span className="text-[10px] font-semibold text-wine">
            {hoverInteractive ? "View" : ""}
          </span>
        </div>
      )}

      {(showEntrance || !isReady) && (
        <div
          aria-hidden={!showEntrance}
          className={`pointer-events-none fixed inset-0 z-30 flex items-center justify-center bg-wine text-sage-pale transition-opacity duration-500 ${
            showEntrance && isReady ? "opacity-0" : "opacity-100"
          }`}
        >
          <div className="text-center px-6">
            <p className="font-display text-4xl font-semibold tracking-tight">
              Hangar
            </p>
            <p className="mt-1.5 text-xs text-sage/80">
              Preparing the rail and garments
            </p>
          </div>
        </div>
      )}

      {contextLost && (
        <div
          role="alert"
          className="fixed inset-x-4 top-20 z-30 mx-auto max-w-md border border-wine bg-sage-pale p-4 text-wine shadow-editorial"
        >
          <p className="font-display text-lg font-semibold">
            Display context paused
          </p>
          <p className="mt-1 text-xs text-wine/80">
            Graphics memory was interrupted. Reload the view to resume the 3D rail.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-3 min-h-[40px] bg-wine px-4 py-1.5 text-xs font-semibold text-sage-pale"
          >
            Reload rail
          </button>
        </div>
      )}

      {activeProduct && !selectedProduct && (
        <div className="fixed inset-x-0 bottom-0 z-20 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 sm:flex-row sm:items-end sm:justify-between sm:px-7">
            <div className="border border-wine/20 bg-sage-pale/92 px-4 py-3 backdrop-blur-sm sm:max-w-sm">
              <div className="flex items-baseline justify-between gap-4">
                <h1 className="font-display text-2xl font-semibold leading-tight text-wine">
                  {activeProduct.name}
                </h1>
                <span className="text-sm font-semibold tabular-nums text-wine">
                  ${activeProduct.price}
                </span>
              </div>
              <p className="mt-0.5 text-xs text-wine/75">
                {activeProduct.category} · Drag, scroll, or use arrow keys to slide
              </p>
            </div>

            <div className="flex items-center justify-between gap-2 sm:justify-end">
              <div
                className="inline-flex items-center border border-wine/20 bg-sage-pale/90 backdrop-blur-sm"
                role="group"
                aria-label="Rail navigation"
              >
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic(8);
                    engineRef.current?.focusIndex(activeIndex - 1);
                  }}
                  aria-label="Previous garment"
                  className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center text-sm font-semibold text-wine hover:bg-sage"
                >
                  Prev
                </button>
                <span className="px-2 text-xs font-medium tabular-nums text-wine/75">
                  {activeIndex + 1} / {products.length}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic(8);
                    engineRef.current?.focusIndex(activeIndex + 1);
                  }}
                  aria-label="Next garment"
                  className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center text-sm font-semibold text-wine hover:bg-sage"
                >
                  Next
                </button>
              </div>

              <button
                ref={inspectTriggerRef}
                type="button"
                onClick={() => {
                  triggerHaptic(12);
                  engineRef.current?.selectProduct(activeProduct);
                }}
                className="min-h-[44px] bg-wine px-5 py-2.5 text-sm font-semibold text-sage-pale shadow-tactile transition-colors hover:bg-wine-mid active:scale-[0.98]"
              >
                Inspect piece
              </button>
            </div>
          </div>
        </div>
      )}

      {selectedProduct && (
        <div
          className="fixed inset-0 z-30 flex items-end justify-end bg-wine-dark/25 sm:items-stretch"
          role="dialog"
          aria-modal="true"
          aria-label={`${selectedProduct.name} details`}
          onClick={handleCloseInspector}
        >
          <div
            ref={inspectorCardRef}
            onClick={(e) => e.stopPropagation()}
            onPointerDown={handleSheetPointerDown}
            onPointerMove={handleSheetPointerMove}
            onPointerUp={handleSheetPointerUp}
            style={{
              transform:
                sheetDragY > 0 ? `translate3d(0, ${sheetDragY}px, 0)` : undefined,
            }}
            className="max-h-[84vh] w-full overflow-y-auto border-t border-wine/20 bg-sage-pale/96 text-wine shadow-editorial backdrop-blur-md sm:max-h-full sm:w-[410px] sm:border-t-0 sm:border-l pb-[max(1.25rem,env(safe-area-inset-bottom))]"
          >
            <div className="flex justify-center pt-2.5 sm:hidden" aria-hidden="true">
              <span className="h-1 w-10 rounded-full bg-wine/30" />
            </div>

            <div className="p-5 sm:p-6">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-medium text-wine/70">
                    {selectedProduct.category}
                  </p>
                  <h2 className="mt-0.5 font-display text-3xl font-semibold leading-tight">
                    {selectedProduct.name}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={handleCloseInspector}
                  aria-label="Back to rail"
                  className="inline-flex min-h-[38px] items-center border border-wine/25 px-3 py-1.5 text-xs font-semibold text-wine hover:bg-sage"
                >
                  Rail
                </button>
              </div>

              <div className="mt-3 flex items-center justify-between border-y border-wine/15 py-3">
                <span className="font-display text-2xl font-semibold tabular-nums">
                  ${selectedProduct.price}
                </span>
                <div className="inline-flex items-center gap-1" role="group" aria-label="Garment angle">
                  {(["front", "side", "back"] as InspectionAngle[]).map((item) => (
                    <button
                      key={item}
                      type="button"
                      onClick={() => handleSelectAngle(item)}
                      className={`min-h-[34px] px-2.5 text-xs font-medium capitalize transition-colors ${
                        angle === item
                          ? "bg-wine text-sage-pale"
                          : "border border-wine/20 text-wine hover:bg-sage"
                      }`}
                    >
                      {item}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-wine">Size</span>
                  <span className="text-xs text-wine/70">
                    {isSelectedSoldOut ? "Sold out in this size" : "Ready to dispatch"}
                  </span>
                </div>
                <div className="mt-2 flex flex-wrap gap-2">
                  {selectedProduct.sizes.map((sz) => {
                    const soldOut = selectedProduct.soldOutSizes.includes(sz);
                    const active = selectedSize === sz;
                    return (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => {
                          triggerHaptic(8);
                          setSelectedSize(sz);
                          setAddedFeedback(false);
                        }}
                        aria-pressed={active}
                        className={`min-h-[40px] min-w-[46px] px-3 text-xs font-semibold transition-colors ${
                          active
                            ? "bg-wine text-sage-pale"
                            : soldOut
                              ? "border border-wine/20 bg-sage text-wine/50 line-through"
                              : "border border-wine/25 bg-sage-pale text-wine hover:bg-sage"
                        }`}
                      >
                        {sz}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between">
                <span className="text-xs font-semibold text-wine">Quantity</span>
                <div className="inline-flex items-center border border-wine/25 bg-sage">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    aria-label="Decrease quantity"
                    className="inline-flex h-9 w-9 items-center justify-center text-sm font-semibold hover:bg-sage-mist"
                  >
                    -
                  </button>
                  <span className="min-w-[32px] text-center text-xs font-semibold tabular-nums">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.min(10, q + 1))}
                    aria-label="Increase quantity"
                    className="inline-flex h-9 w-9 items-center justify-center text-sm font-semibold hover:bg-sage-mist"
                  >
                    +
                  </button>
                </div>
              </div>

              <dl className="mt-5 space-y-3 border-t border-wine/15 pt-4 text-xs leading-relaxed">
                <div>
                  <dt className="font-semibold text-wine">Material</dt>
                  <dd className="mt-0.5 text-wine/80">{selectedProduct.material}</dd>
                </div>
                <div>
                  <dt className="font-semibold text-wine">Fit & size note</dt>
                  <dd className="mt-0.5 text-wine/80">{selectedProduct.sizeNote}</dd>
                </div>
                <div>
                  <dt className="font-semibold text-wine">Care</dt>
                  <dd className="mt-0.5 text-wine/80">{selectedProduct.care}</dd>
                </div>
              </dl>

              <div className="mt-6">
                {isSelectedSoldOut ? (
                  <button
                    type="button"
                    disabled
                    className="min-h-[48px] w-full cursor-not-allowed border border-wine/25 bg-sage px-4 py-3 text-sm font-semibold text-wine/55"
                  >
                    Sold out in {selectedSize}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleAddToBag}
                    className="min-h-[48px] w-full bg-ember px-4 py-3 text-sm font-semibold text-sage-pale shadow-tactile transition-colors hover:bg-ember-deep active:scale-[0.99]"
                  >
                    {addedFeedback
                      ? `Added to bag · $${selectedProduct.price * quantity}`
                      : `Add to bag · $${selectedProduct.price * quantity}`}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      <CartDrawer />
    </section>
  );
}
