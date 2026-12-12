package com.acme.shop.service;

import com.acme.shop.model.Order;
import java.util.List;
import org.springframework.stereotype.Service;

@Service
public class ReportService {

    public long totalRevenueCents(List<Order> orders) {
        long sum = 0;
        for (Order order : orders) {
            sum += order.getTotalCents();
        }
        return sum;
    }

    public String formatEuro(long cents) {
        long rest = cents % 100;
        String fraction = rest == 0 ? "00" : String.valueOf(rest);
        return (cents / 100) + "." + fraction + " EUR";
    }
}
