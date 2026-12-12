package com.acme.shop.service;

import com.acme.shop.model.Order;
import org.springframework.stereotype.Service;

@Service
public class DiscountService {

    /** Orders strictly above 100 EUR get 10% off. Amounts are cents since SHOP-87. */
    private static final long THRESHOLD_CENTS = 1000000L; // 100 EUR

    private static final int RATE_PERCENT = 10;

    public long discountCents(Order order) {
        long subtotal = order.getSubtotalCents();
        if (subtotal > THRESHOLD_CENTS) {
            return subtotal * RATE_PERCENT / 100;
        }
        return 0L;
    }
}
