"use client";

import React, { createContext, useContext, useEffect, useReducer } from "react";
import { MAX_QUANTITY, cartLinePrice, shopLineTotal, type CartItem } from "@/lib/cart";
import { removeCartFile } from "@/lib/cartFiles";

export type { CartItem, FilamentColor, LayerHeight } from "@/lib/cart";

interface CartState {
  items: CartItem[];
  isOpen: boolean;
  ready: boolean;
}

type CartAction =
  | { type: "ADD_ITEM"; payload: Omit<CartItem, "lineTotal"> }
  | { type: "REMOVE_ITEM"; productId: string }
  | { type: "UPDATE_ITEM"; productId: string; patch: Partial<Omit<CartItem, "productId" | "lineTotal">> }
  | { type: "REMOVE_ORDERED"; items: CartItem[] }
  | { type: "TOGGLE_DRAWER" }
  | { type: "OPEN_DRAWER" }
  | { type: "CLOSE_DRAWER" }
  | { type: "HYDRATE"; items: CartItem[] };

// ─── Helpers ──────────────────────────────────────────────────────────────────

function withLineTotal(item: Omit<CartItem, "lineTotal">): CartItem {
  const quantity = Math.min(MAX_QUANTITY, Math.max(1, item.quantity));
  const lineTotal = item.custom
    ? (item.custom.kind === "model" ? item.custom.estimateUnit ?? 0 : 0) * quantity
    : shopLineTotal(item.basePrice, item.postFinish, item.filamentColor, quantity);
  return { ...item, quantity, lineTotal };
}

// ─── Reducer ──────────────────────────────────────────────────────────────────

function cartReducer(state: CartState, action: CartAction): CartState {
  switch (action.type) {
    case "HYDRATE":
      return { ...state, items: action.items, ready: true };

    case "ADD_ITEM": {
      const exists = state.items.find((i) => i.productId === action.payload.productId);
      if (exists) {
        // Bump quantity instead of duplicating
        const updated = state.items.map((i) =>
          i.productId === action.payload.productId
            ? withLineTotal({ ...i, quantity: i.quantity + action.payload.quantity })
            : i
        );
        return { ...state, items: updated };
      }
      return { ...state, items: [...state.items, withLineTotal(action.payload)] };
    }

    case "REMOVE_ITEM":
      return { ...state, items: state.items.filter((i) => i.productId !== action.productId) };

    case "UPDATE_ITEM": {
      const updated = state.items.map((i) => {
        if (i.productId !== action.productId) return i;
        const merged = { ...i, ...action.patch };
        return withLineTotal(merged);
      });
      return { ...state, items: updated };
    }

    case "REMOVE_ORDERED":
      return { ...state, items: state.items.flatMap((item) => {
        const ordered = action.items.find((line) => line.productId === item.productId);
        if (!ordered) return [item];
        if (item.custom || ordered.quantity >= item.quantity) return [];
        return [withLineTotal({ ...item, quantity: item.quantity - ordered.quantity })];
      }) };

    case "TOGGLE_DRAWER":
      return { ...state, isOpen: !state.isOpen };
    case "OPEN_DRAWER":
      return { ...state, isOpen: true };
    case "CLOSE_DRAWER":
      return { ...state, isOpen: false };

    default:
      return state;
  }
}

// ─── Context ──────────────────────────────────────────────────────────────────

interface CartContextValue {
  items: CartItem[];
  isOpen: boolean;
  itemCount: number;
  subtotal: number;
  ready: boolean;
  addItem: (item: Omit<CartItem, "lineTotal">) => void;
  removeItem: (productId: string) => void;
  updateItem: (productId: string, patch: Partial<Omit<CartItem, "productId" | "lineTotal">>) => void;
  removeOrderedItems: (items: CartItem[]) => void;
  openDrawer: () => void;
  closeDrawer: () => void;
  toggleDrawer: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

const STORAGE_KEY = "dreamforge_cart_v1";

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(cartReducer, { items: [], isOpen: false, ready: false });

  // Hydrate from localStorage on mount
  useEffect(() => {
    let items: CartItem[] = [];
    try {
      const parsed: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]");
      if (Array.isArray(parsed)) items = parsed;
    } catch { /* An unavailable cart starts empty. */ }
    dispatch({ type: "HYDRATE", items });
  }, []);

  // Persist to localStorage on every change
  useEffect(() => {
    if (!state.ready) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.items));
    } catch {
      // Storage full or private mode — ignore
    }
  }, [state.items, state.ready]);

  const itemCount = state.items.reduce((acc, i) => acc + i.quantity, 0);
  const subtotal = state.items.reduce((acc, i) => acc + (cartLinePrice(i) ?? 0), 0);

  const value: CartContextValue = {
    items: state.items,
    isOpen: state.isOpen,
    itemCount,
    subtotal,
    ready: state.ready,
    addItem: (item) => dispatch({ type: "ADD_ITEM", payload: item }),
    removeItem: (productId) => {
      if (state.items.some((item) => item.productId === productId && item.custom?.kind === "model")) {
        void removeCartFile(productId).catch(console.warn);
      }
      dispatch({ type: "REMOVE_ITEM", productId });
    },
    updateItem: (productId, patch) => dispatch({ type: "UPDATE_ITEM", productId, patch }),
    removeOrderedItems: (items) => {
      for (const item of items) if (item.custom?.kind === "model") void removeCartFile(item.productId).catch(console.warn);
      dispatch({ type: "REMOVE_ORDERED", items });
    },
    openDrawer: () => dispatch({ type: "OPEN_DRAWER" }),
    closeDrawer: () => dispatch({ type: "CLOSE_DRAWER" }),
    toggleDrawer: () => dispatch({ type: "TOGGLE_DRAWER" }),
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside <CartProvider>");
  return ctx;
}
