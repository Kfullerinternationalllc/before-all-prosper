CREATE TABLE IF NOT EXISTS orders (
 id TEXT PRIMARY KEY, checkout_session_id TEXT UNIQUE, email TEXT NOT NULL,
 requested_city TEXT NOT NULL CHECK(requested_city IN ('Little Rock','North Little Rock')),
 subtotal_cents INTEGER NOT NULL, delivery_cents INTEGER NOT NULL, total_cents INTEGER NOT NULL,
 currency TEXT NOT NULL DEFAULT 'usd', payment_status TEXT NOT NULL DEFAULT 'pending',
 fulfillment_status TEXT NOT NULL DEFAULT 'unfulfilled', customer_name TEXT, customer_phone TEXT,
 shipping_address_json TEXT, stripe_payment_intent_id TEXT,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS order_items (
 id INTEGER PRIMARY KEY AUTOINCREMENT, order_id TEXT NOT NULL REFERENCES orders(id),
 product_id TEXT NOT NULL, product_name TEXT NOT NULL, unit_amount_cents INTEGER NOT NULL,
 quantity INTEGER NOT NULL CHECK(quantity>0)
);
CREATE TABLE IF NOT EXISTS processed_stripe_events(event_id TEXT PRIMARY KEY,processed_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE INDEX IF NOT EXISTS idx_orders_created ON orders(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_payment ON orders(payment_status);
