-- Applied in production on 2020-01-21. PROTECTED: never edit an applied migration; add a new one.
-- Amounts moved from euros (DECIMAL) to cents (BIGINT) in SHOP-87.
ALTER TABLE orders ADD COLUMN discount_cents BIGINT NOT NULL DEFAULT 0;
ALTER TABLE orders ADD COLUMN tax_cents BIGINT NOT NULL DEFAULT 0;
