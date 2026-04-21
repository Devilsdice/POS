import Dexie, { type Table } from 'dexie';

export interface Product {
  id: string;
  name: string;
  price: number;
  stock: number;
  category: string;
  updated_at: string;
}

export interface User {
  id: string;
  name: string;
  role: string;
  pin?: string;
}

export interface Transaction {
  id: string; // Internal UUID generated client-side
  total: number;
  payment_method: 'cash' | 'paystack';
  cashier_id: string;
  created_at: string;
  
  // Offline sync metadata
  sync_status: 'pending' | 'synced' | 'failed';
  sync_attempts: number;
  last_synced_at?: string;
}

export interface TransactionItem {
  id: string; // Generate local uuid
  transaction_id: string;
  product_id: string;
  quantity: number;
  price: number;
}

export class POSDatabase extends Dexie {
  products!: Table<Product, string>;
  users!: Table<User, string>;
  transactions!: Table<Transaction, string>;
  transactionItems!: Table<TransactionItem, string>;

  constructor() {
    super('POSDatabase');
    this.version(1).stores({
      products: 'id, name, category, updated_at',
      users: 'id, name, role',
      transactions: 'id, cashier_id, sync_status, created_at',
      transactionItems: 'id, transaction_id, product_id'
    });
  }
}

export const db = new POSDatabase();
