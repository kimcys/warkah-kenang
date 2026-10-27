ALTER TABLE orders ADD COLUMN checkout_url TEXT;
ALTER TABLE orders ADD COLUMN note TEXT;

-- At most one unpaid order per wedding and package, so a double click or a retry can never create two payable checkouts.
CREATE UNIQUE INDEX orders_one_pending ON orders(wedding_id, sku) WHERE status = 'pending';
