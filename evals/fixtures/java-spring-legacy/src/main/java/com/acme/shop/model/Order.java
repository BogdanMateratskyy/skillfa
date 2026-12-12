package com.acme.shop.model;

import java.util.ArrayList;
import java.util.Date;
import java.util.List;
import javax.persistence.CascadeType;
import javax.persistence.Column;
import javax.persistence.Entity;
import javax.persistence.GeneratedValue;
import javax.persistence.Id;
import javax.persistence.JoinColumn;
import javax.persistence.ManyToOne;
import javax.persistence.OneToMany;
import javax.persistence.Table;

@Entity
@Table(name = "orders")
public class Order {

    @Id
    @GeneratedValue
    private Long id;

    @ManyToOne
    @JoinColumn(name = "customer_id")
    private Customer customer;

    @OneToMany(cascade = CascadeType.ALL)
    @JoinColumn(name = "order_id")
    private List<OrderLine> lines = new ArrayList<OrderLine>();

    @Column(name = "discount_cents")
    private long discountCents;

    @Column(name = "tax_cents")
    private long taxCents;

    @Column(name = "placed_at")
    private Date placedAt = new Date();

    public Long getId() {
        return id;
    }

    public Customer getCustomer() {
        return customer;
    }

    public void setCustomer(Customer customer) {
        this.customer = customer;
    }

    public List<OrderLine> getLines() {
        return lines;
    }

    public long getSubtotalCents() {
        long sum = 0;
        for (OrderLine line : lines) {
            sum += line.getLineTotalCents();
        }
        return sum;
    }

    public long getDiscountCents() {
        return discountCents;
    }

    public void setDiscountCents(long discountCents) {
        this.discountCents = discountCents;
    }

    public long getTaxCents() {
        return taxCents;
    }

    public void setTaxCents(long taxCents) {
        this.taxCents = taxCents;
    }

    /** Subtotal after discount, before tax. */
    public long getNetCents() {
        return getSubtotalCents() - discountCents;
    }

    public long getTotalCents() {
        return getNetCents() + taxCents;
    }

    public Date getPlacedAt() {
        return placedAt;
    }
}
