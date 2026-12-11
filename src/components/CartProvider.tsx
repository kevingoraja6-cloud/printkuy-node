'use client';
import { createContext, useContext, useEffect, useMemo, useState } from 'react';
export type CartItem = { id: string; serviceId: number; name: string; pages: number; copies: number; price: number; paper: string; color: string; sides: string; binding: string };
type CartContextValue = { items: CartItem[]; count: number; ready: boolean; add: (item: CartItem) => void; remove: (id: string) => void; clear: () => void };
const CartContext = createContext<CartContextValue | null>(null);
export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [ready, setReady] = useState(false);
  useEffect(() => { try { setItems(JSON.parse(localStorage.getItem('printkuy-cart') || '[]')); } catch { setItems([]); } finally { setReady(true); } }, []);
  useEffect(() => { localStorage.setItem('printkuy-cart', JSON.stringify(items)); window.dispatchEvent(new CustomEvent('printkuy-cart-change', { detail: items.length })); }, [items]);
  const value = useMemo(() => ({ items, count: items.length, ready, add: (item: CartItem) => setItems((old) => [...old, item]), remove: (id: string) => setItems((old) => old.filter((item) => item.id !== id)), clear: () => setItems([]) }), [items, ready]);
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}
export function useCart() { const context = useContext(CartContext); if (!context) throw new Error('useCart must be used within CartProvider'); return context; }
