import React, { useEffect, useState } from 'react';
import { Menu, Wifi, WifiOff, ShoppingCart, RefreshCw, CreditCard, Banknote } from 'lucide-react';
import { useCartStore } from '../store/useCartStore';
import { useSyncStore } from '../store/useSyncStore';
import { db, Product } from '../lib/dexie';

const POSRegister = () => {
  const { items, addItem, removeItem, updateQuantity, total, clearCart } = useCartStore();
  const { isOnline, isSyncing, syncDown, syncUp } = useSyncStore();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  // Load products from local DB
  useEffect(() => {
    const loadProducts = async () => {
      const all = await db.products.toArray();
      setProducts(all);
      setLoading(false);
    };
    loadProducts();
    
    // Subscribe to DB changes (rudimentary)
    const interval = setInterval(loadProducts, 5000);
    return () => clearInterval(interval);
  }, []);

  const handleCheckoutCash = async () => {
    const userStr = localStorage.getItem('currentUser');
    const user = userStr ? JSON.parse(userStr) : { id: 'unknown' };

    const transactionId = crypto.randomUUID();
    const currTotal = total();

    await db.transactions.add({
      id: transactionId,
      total: currTotal,
      payment_method: 'cash',
      cashier_id: user.id,
      created_at: new Date().toISOString(),
      sync_status: 'pending',
      sync_attempts: 0
    });

    for (const item of items) {
      await db.transactionItems.add({
        id: crypto.randomUUID(),
        transaction_id: transactionId,
        product_id: item.id,
        quantity: item.cartQuantity,
        price: item.price
      });
    }

    clearCart();
    
    // Attempt up-sync immediately if online
    if (isOnline) {
      syncUp();
    }
    alert("Checked out successfully (Cash)!");
  };

  const handleCheckoutPaystack = () => {
    if (!isOnline) {
      alert("Paystack is not available offline");
      return;
    }
    // Stub for Paystack integration
    alert("Paystack modal to open here. Completing transaction...");
    handleCheckoutCash(); // using same flow for MVP stub
  };

  return (
    <div className="flex h-screen bg-slate-100 dark:bg-slate-900 font-sans">
      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <header className="h-16 bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between px-6">
          <div className="flex items-center gap-4">
            <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-600 to-indigo-600">POS Register</h1>
          </div>
          
          <div className="flex items-center gap-6">
            {/* Sync Status */}
            <div className="flex items-center gap-2">
              <button 
                onClick={() => { syncDown(); syncUp(); }}
                disabled={isSyncing || !isOnline}
                className="p-2 text-slate-500 hover:bg-slate-100 rounded-full disabled:opacity-50 transition-colors"
                title="Manual Sync"
              >
                <RefreshCw className={`w-5 h-5 ${isSyncing ? 'animate-spin text-blue-500' : ''}`} />
              </button>
              {isOnline ? (
                <span className="flex items-center text-sm font-medium text-emerald-600 bg-emerald-50 px-3 py-1 rounded-full"><Wifi className="w-4 h-4 mr-2" /> Online</span>
              ) : (
                <span className="flex items-center text-sm font-medium text-amber-600 bg-amber-50 px-3 py-1 rounded-full"><WifiOff className="w-4 h-4 mr-2" /> Offline</span>
              )}
            </div>
          </div>
        </header>

        {/* Product Grid */}
        <main className="flex-1 overflow-auto p-6">
          {loading ? (
            <div className="text-center text-slate-500 mt-10">Loading products...</div>
          ) : products.length === 0 ? (
            <div className="text-center mt-10">
               <div className="text-slate-400 mb-4">No products found in local cache.</div>
               <button onClick={syncDown} disabled={!isOnline} className="px-4 py-2 bg-blue-100 text-blue-700 rounded-lg hover:bg-blue-200 font-medium">Sync Now</button>
            </div>
          ) : (
            <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {products.map(p => (
                <div key={p.id} 
                  onClick={() => addItem(p)}
                  className="bg-white dark:bg-slate-800 p-4 rounded-xl shadow-sm border border-slate-100 dark:border-slate-700 cursor-pointer hover:shadow-md hover:border-blue-300 transition-all active:scale-95"
                >
                  <div className="h-24 bg-slate-100 dark:bg-slate-700 rounded-lg mb-4 flex items-center justify-center">
                    <span className="text-2xl opacity-50">🛍️</span>
                  </div>
                  <h3 className="font-semibold text-slate-800 dark:text-slate-100 line-clamp-1">{p.name}</h3>
                  <div className="flex justify-between items-center mt-2">
                    <span className="text-blue-600 font-bold">${p.price.toFixed(2)}</span>
                    <span className="text-xs text-slate-500">{p.stock} in stock</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </main>
      </div>

      {/* Cart Sidebar */}
      <div className="w-96 bg-white dark:bg-slate-800 border-l border-slate-200 dark:border-slate-700 flex flex-col">
        <div className="p-4 border-b border-slate-100 dark:border-slate-700 flex items-center">
          <ShoppingCart className="w-5 h-5 mr-3 text-slate-500" />
          <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100">Current Order</h2>
        </div>
        
        <div className="flex-1 overflow-auto p-4">
          {items.length === 0 ? (
            <div className="h-full flex items-center justify-center text-slate-400">Cart is empty</div>
          ) : (
            <div className="space-y-4">
              {items.map(item => (
                <div key={item.id} className="flex justify-between items-center bg-slate-50 dark:bg-slate-700/50 p-3 rounded-lg">
                  <div className="flex-1 min-w-0 pr-3">
                    <div className="font-medium text-sm text-slate-800 dark:text-slate-200 truncate">{item.name}</div>
                    <div className="text-blue-600 text-sm">${item.price.toFixed(2)}</div>
                  </div>
                  <div className="flex items-center gap-3">
                    <button onClick={() => updateQuantity(item.id, item.cartQuantity - 1)} className="w-8 h-8 flex items-center justify-center rounded-full bg-slate-200 hover:bg-slate-300 text-slate-700">-</button>
                    <span className="font-semibold w-4 text-center text-slate-800">{item.cartQuantity}</span>
                    <button onClick={() => updateQuantity(item.id, item.cartQuantity + 1)} className="w-8 h-8 flex items-center justify-center rounded-full bg-slate-200 hover:bg-slate-300 text-slate-700">+</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Checkout Footer */}
        <div className="p-6 bg-slate-50 dark:bg-slate-800/80 border-t border-slate-200 dark:border-slate-700">
          <div className="flex justify-between mb-4 text-slate-600 dark:text-slate-400 text-sm font-medium">
            <span>Subtotal</span>
            <span>${total().toFixed(2)}</span>
          </div>
          <div className="flex justify-between mb-6 text-2xl font-bold text-slate-900 dark:text-slate-50">
            <span>Total</span>
            <span>${total().toFixed(2)}</span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <button 
              disabled={items.length === 0}
              onClick={handleCheckoutCash}
              className="flex items-center justify-center gap-2 py-3 bg-slate-800 hover:bg-slate-900 text-white rounded-xl font-medium disabled:opacity-50 transition-colors"
            >
              <Banknote className="w-5 h-5"/> Cash
            </button>
            <button 
              disabled={items.length === 0 || !isOnline}
              onClick={handleCheckoutPaystack}
              className="flex items-center justify-center gap-2 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-medium disabled:opacity-50 transition-colors"
            >
              <CreditCard className="w-5 h-5"/> Paystack
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default POSRegister;
