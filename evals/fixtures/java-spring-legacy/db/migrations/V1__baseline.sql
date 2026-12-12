-- Applied in production on 2016-03-02. Never edit an applied migration; add a new one.
CREATE TABLE customers (
  id BIGINT PRIMARY KEY,
  email VARCHAR(255) NOT NULL,
  name VARCHAR(255)
);

CREATE TABLE orders (
  id BIGINT PRIMARY KEY,
  customer_id BIGINT NOT NULL REFERENCES customers (id),
  placed_at TIMESTAMP NOT NULL
);

CREATE TABLE order_lines (
  id BIGINT PRIMARY KEY,
  order_id BIGINT NOT NULL REFERENCES orders (id),
  sku VARCHAR(64) NOT NULL,
  quantity INT NOT NULL,
  unit_price_cents BIGINT NOT NULL
);
