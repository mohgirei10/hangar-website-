"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { GarmentSize, Product } from "./products";

export interface CartItem {
  productId: string;
  name: string;
  category: string;
  price: number;
  size: GarmentSize;
  quantity: number;
  silhouette: Product["silhouette"];
  fabricTone: Product["fabricTone"];
}

interface CartContextValue {
  items: CartItem[];
  isOpen: boolean;
  totalCount: number;
  subtotal: number;
  lastAnnouncement: string;
  openCart: () => void;
  closeCart: () => void;
  addItem: (product: Product, size: GarmentSize, quantity?: number) => void;
  updateQuantity: (productId: string, size: GarmentSize, delta: number) => void;
  removeItem: (productId: string, size: GarmentSize) => void;
  clearCart: () => void;
}

const STORAGE_KEY = "hangar_bag_v1";

const CartContext = createContext<CartContextValue | null>(null);

function readStoredCart(): CartItem[] {
  if (typeof window === "undefined") {
    return [];
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (entry): entry is CartItem =>
        typeof entry === "object" &&
        entry !== null &&
        typeof (entry as CartItem).productId === "string" &&
        typeof (entry as CartItem).name === "string" &&
        typeof (entry as CartItem).price === "number" &&
        typeof (entry as CartItem).size === "string" &&
        typeof (entry as CartItem).quantity === "number" &&
        (entry as CartItem).quantity > 0
    );
  } catch {
    return [];
  }
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [lastAnnouncement, setLastAnnouncement] = useState("");

  useEffect(() => {
    setItems(readStoredCart());
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage quota errors in private browsing modes
    }
  }, [items, hydrated]);

  const openCart = useCallback(() => setIsOpen(true), []);
  const closeCart = useCallback(() => setIsOpen(false), []);

  const addItem = useCallback(
    (product: Product, size: GarmentSize, quantity = 1) => {
      const safeQty = Math.max(1, Math.min(10, Math.floor(quantity)));
      setItems((prev) => {
        const idx = prev.findIndex(
          (item) => item.productId === product.id && item.size === size
        );
        if (idx >= 0) {
          const next = [...prev];
          next[idx] = {
            ...next[idx],
            quantity: Math.min(10, next[idx].quantity + safeQty),
          };
          return next;
        }
        return [
          ...prev,
          {
            productId: product.id,
            name: product.name,
            category: product.category,
            price: product.price,
            size,
            quantity: safeQty,
            silhouette: product.silhouette,
            fabricTone: product.fabricTone,
          },
        ];
      });
      setLastAnnouncement(
        `Added ${safeQty} ${product.name}, size ${size}, to your bag.`
      );
    },
    []
  );

  const updateQuantity = useCallback(
    (productId: string, size: GarmentSize, delta: number) => {
      setItems((prev) =>
        prev
          .map((item) => {
            if (item.productId !== productId || item.size !== size) {
              return item;
            }
            const nextQty = item.quantity + delta;
            return nextQty > 0 ? { ...item, quantity: nextQty } : null;
          })
          .filter((item): item is CartItem => item !== null)
      );
      setLastAnnouncement("Updated bag quantity.");
    },
    []
  );

  const removeItem = useCallback((productId: string, size: GarmentSize) => {
    setItems((prev) =>
      prev.filter(
        (item) => !(item.productId === productId && item.size === size)
      )
    );
    setLastAnnouncement("Removed item from bag.");
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
    setLastAnnouncement("Cleared bag.");
  }, []);

  const totalCount = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items]
  );

  const subtotal = useMemo(
    () => items.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [items]
  );

  const value = useMemo<CartContextValue>(
    () => ({
      items,
      isOpen,
      totalCount,
      subtotal,
      lastAnnouncement,
      openCart,
      closeCart,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
    }),
    [
      items,
      isOpen,
      totalCount,
      subtotal,
      lastAnnouncement,
      openCart,
      closeCart,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
    ]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return ctx;
}
