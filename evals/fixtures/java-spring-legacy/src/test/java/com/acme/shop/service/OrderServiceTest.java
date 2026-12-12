package com.acme.shop.service;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertNotNull;

import com.acme.shop.model.Customer;
import com.acme.shop.model.Order;
import com.acme.shop.model.OrderLine;
import com.acme.shop.repo.OrderRepository;
import java.util.Arrays;
import java.util.Collections;
import org.junit.Before;
import org.junit.Test;

public class OrderServiceTest {

    private OrderService service;
    private Customer customer;

    @Before
    public void setUp() {
        OrderRepository repo = new OrderRepository() {
            public Order save(Order order) {
                return order;
            }

            public Order findById(Long id) {
                return null;
            }
        };
        service = new OrderService(repo, new DiscountService(), new LegacyTaxCalculator(), new LoyaltyService());
        customer = new Customer(1L, "jane@example.com", "Jane");
    }

    @Test
    public void smallOrderHasTaxButNoDiscount() {
        Order order = service.placeOrder(customer, Arrays.asList(new OrderLine("PEN", 2, 1000L)));

        assertEquals(2000L, order.getSubtotalCents());
        assertEquals(0L, order.getDiscountCents());
        assertEquals(380L, order.getTaxCents());
        assertEquals(2380L, order.getTotalCents());
    }

    @Test(expected = IllegalArgumentException.class)
    public void emptyOrderIsRejected() {
        service.placeOrder(customer, Collections.<OrderLine>emptyList());
    }

    @Test
    public void confirmationEmailMentionsEveryLine() {
        Order order = service.placeOrder(customer, Arrays.asList(new OrderLine("PEN", 2, 1000L)));

        assertNotNull(order);
        assertEquals(true, service.confirmationEmail(order).contains("2 x PEN"));
    }
}
