import { create } from 'zustand';
import { Product } from '../lib/dexie';

export interface CartItem extends Product {
  cartQuantity: number;
}

interface CartStore {
  items: CartItem[];
  addItem: (product: Product) => void;
  removeItem: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
  total: () => number;
}

export const useCartStore = create<CartStore>((set, get) => ({
  items: [],
  addItem: (product) => {
    const items = get().items;
    const existing = items.find(i => i.id === product.id);
    if (existing) {
      set({ items: items.map(i => i.id === product.id ? { ...i, cartQuantity: i.cartQuantity + 1 } : i) });
    } else {
      set({ items: [...items, { ...product, cartQuantity: 1 }] });
    }
  },
  removeItem: (productId) => {
    set({ items: get().items.filter(i => i.id !== productId) });
  },
  updateQuantity: (productId, quantity) => {
    if (quantity <= 0) {
      get().removeItem(productId);
      return;
    }
    set({ items: get().items.map(i => i.id === productId ? { ...i, cartQuantity: quantity } : i) });
  },
  clearCart: () => set({ items: [] }),
  total: () => get().items.reduce((sum, item) => sum + (item.price * item.cartQuantity), 0)
}));
