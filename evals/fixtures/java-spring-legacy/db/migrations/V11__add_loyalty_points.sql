-- Applied in production on 2019-09-17. Never edit an applied migration; add a new one.
ALTER TABLE customers ADD COLUMN loyalty_points INT NOT NULL DEFAULT 0;
