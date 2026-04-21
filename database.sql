-- Users Table
CREATE TABLE public.users (
  id uuid NOT NULL DEFAULT extensions.uuid_generate_v4(),
  name text NOT NULL,
  role text NOT NULL DEFAULT 'employee'::text,
  pin text NOT NULL,
  CONSTRAINT users_pkey PRIMARY KEY (id)
);

-- Products Table
CREATE TABLE public.products (
  id uuid NOT NULL DEFAULT extensions.uuid_generate_v4(),
  name text NOT NULL,
  price numeric NOT NULL,
  stock integer NOT NULL DEFAULT 0,
  category text NOT NULL,
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT products_pkey PRIMARY KEY (id)
);

-- Transactions Table
CREATE TABLE public.transactions (
  id uuid NOT NULL,
  total numeric NOT NULL,
  payment_method text NOT NULL,
  cashier_id uuid NOT NULL,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT transactions_pkey PRIMARY KEY (id)
);

-- Transaction Items Table
CREATE TABLE public.transaction_items (
  id uuid NOT NULL,
  transaction_id uuid NOT NULL,
  product_id uuid NOT NULL,
  quantity integer NOT NULL,
  price numeric NOT NULL,
  CONSTRAINT transaction_items_pkey PRIMARY KEY (id),
  CONSTRAINT fk_transaction FOREIGN KEY (transaction_id) REFERENCES public.transactions(id),
  CONSTRAINT fk_product FOREIGN KEY (product_id) REFERENCES public.products(id)
);

-- Some dummy data to start with so the offline sync works
INSERT INTO public.users (id, name, role, pin) VALUES 
('11111111-1111-1111-1111-111111111111', 'Admin User', 'admin', '1234');

INSERT INTO public.products (name, price, stock, category) VALUES 
('Water Bottle', 2.50, 100, 'Beverages'),
('Coffee Mug', 15.00, 50, 'Kitchenware'),
('Notebook', 5.00, 200, 'Stationery');
