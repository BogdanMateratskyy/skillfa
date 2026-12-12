package com.acme.shop.service;

import com.acme.shop.model.Customer;
import com.acme.shop.model.Order;
import org.springframework.stereotype.Service;

@Service
public class LoyaltyService {

    /**
     * One point per full EUR spent. SHOP-212: finance wants points on the discounted amount, so big orders
     * (over 100 EUR) get the 10% taken off here before points are counted.
     */
    public int pointsFor(Order order) {
        long basis = order.getNetCents();
        if (order.getSubtotalCents() > 10000L) {
            basis = basis * 90 / 100;
        }
        return (int) (basis / 100);
    }

    public void award(Customer customer, Order order) {
        customer.setLoyaltyPoints(customer.getLoyaltyPoints() + pointsFor(order));
    }
}
