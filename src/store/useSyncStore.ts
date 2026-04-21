import { create } from 'zustand';
import { db } from '../lib/dexie';
import { supabase } from '../lib/supabase';

interface SyncStore {
  isOnline: boolean;
  isSyncing: boolean;
  initNetworkListeners: () => void;
  syncUp: () => Promise<void>;
  syncDown: () => Promise<void>;
}

export const useSyncStore = create<SyncStore>((set, get) => ({
  isOnline: navigator.onLine,
  isSyncing: false,

  initNetworkListeners: () => {
    const handleOnline = () => {
      set({ isOnline: true });
      get().syncUp();
    };
    const handleOffline = () => set({ isOnline: false });

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Initial check
    if (navigator.onLine) {
      get().syncDown();
      get().syncUp();
    }
  },

  syncDown: async () => {
    if (!navigator.onLine) return;
    try {
      // Delta sync of products
      const { data: products, error } = await supabase.from('products').select('*');
      if (!error && products) {
        await db.products.bulkPut(products);
      }

      // Delta sync of users
      const { data: users, error: userError } = await supabase.from('users').select('id, name, role');
      if (!userError && users) {
        await db.users.bulkPut(users);
      }
    } catch (e) {
      console.error("Down-sync failed", e);
    }
  },

  syncUp: async () => {
    if (!navigator.onLine) return;
    if (get().isSyncing) return;
    set({ isSyncing: true });

    try {
      const pendingTransactions = await db.transactions.where('sync_status').equals('pending').toArray();
      
      for (const tx of pendingTransactions) {
        const items = await db.transactionItems.where('transaction_id').equals(tx.id).toArray();
        
        // Push to Supabase
        const { error: txError } = await supabase.from('transactions').insert([{
          id: tx.id,
          total: tx.total,
          payment_method: tx.payment_method,
          cashier_id: tx.cashier_id,
          created_at: tx.created_at
        }]);

        if (!txError) {
          if (items.length > 0) {
            await supabase.from('transaction_items').insert(
              items.map(i => ({
                id: i.id,
                transaction_id: i.transaction_id,
                product_id: i.product_id,
                quantity: i.quantity,
                price: i.price
              }))
            );
          }
          await db.transactions.update(tx.id, { sync_status: 'synced', last_synced_at: new Date().toISOString() });
        } else {
          await db.transactions.update(tx.id, { sync_attempts: tx.sync_attempts + 1 });
        }
      }
    } catch (e) {
      console.error("Up-sync failed", e);
    } finally {
      set({ isSyncing: false });
    }
  }
}));
