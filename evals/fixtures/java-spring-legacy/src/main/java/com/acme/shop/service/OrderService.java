package com.acme.shop.service;

import com.acme.shop.model.Customer;
import com.acme.shop.model.Order;
import com.acme.shop.model.OrderLine;
import com.acme.shop.repo.OrderRepository;
import java.util.List;
import org.apache.commons.lang.StringUtils;
import org.apache.log4j.Logger;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

@Service
public class OrderService {

    private static final Logger LOG = Logger.getLogger(OrderService.class);

    private final OrderRepository orders;
    private final DiscountService discounts;
    private final LegacyTaxCalculator taxes;
    private final LoyaltyService loyalty;

    @Autowired
    public OrderService(OrderRepository orders, DiscountService discounts, LegacyTaxCalculator taxes,
                        LoyaltyService loyalty) {
        this.orders = orders;
        this.discounts = discounts;
        this.taxes = taxes;
        this.loyalty = loyalty;
    }

    public Order placeOrder(Customer customer, List<OrderLine> lines) {
        validate(customer, lines);

        Order order = new Order();
        order.setCustomer(customer);
        for (OrderLine line : lines) {
            order.getLines().add(line);
        }

        order.setDiscountCents(discounts.discountCents(order));
        order.setTaxCents(taxes.taxCents(order.getNetCents()));

        Order saved = orders.save(order);
        loyalty.award(customer, saved);
        LOG.info("order placed for " + customer.getEmail() + ", total " + saved.getTotalCents());
        return saved;
    }

    public Order find(Long id) {
        Order order = orders.findById(id);
        if (order == null) {
            throw new IllegalArgumentException("unknown order " + id);
        }
        return order;
    }

    public String confirmationEmail(Order order) {
        StringBuilder body = new StringBuilder();
        body.append("Hello ").append(StringUtils.defaultString(order.getCustomer().getName(), "customer"))
            .append(",\n\n");
        body.append("thanks for your order. Items:\n");
        for (OrderLine line : order.getLines()) {
            body.append(" - ").append(line.getQuantity()).append(" x ").append(line.getSku()).append("\n");
        }
        body.append("\nSubtotal: ").append(order.getSubtotalCents()).append(" cents\n");
        if (order.getDiscountCents() > 0) {
            body.append("Discount: -").append(order.getDiscountCents()).append(" cents\n");
        }
        body.append("VAT: ").append(order.getTaxCents()).append(" cents\n");
        body.append("Total: ").append(order.getTotalCents()).append(" cents\n");
        return body.toString();
    }

    private void validate(Customer customer, List<OrderLine> lines) {
        if (customer == null || StringUtils.isBlank(customer.getEmail())) {
            throw new IllegalArgumentException("customer with email required");
        }
        if (lines == null || lines.isEmpty()) {
            throw new IllegalArgumentException("order needs at least one line");
        }
        for (OrderLine line : lines) {
            if (line.getQuantity() <= 0) {
                throw new IllegalArgumentException("quantity must be positive for " + line.getSku());
            }
            if (line.getUnitPriceCents() < 0) {
                throw new IllegalArgumentException("negative price for " + line.getSku());
            }
        }
    }
}
