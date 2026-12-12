package com.acme.shop.service;

import static org.junit.Assert.assertEquals;

import org.junit.Test;

public class ReportServiceTest {

    private final ReportService reports = new ReportService();

    @Test
    public void formatsWholeEuros() {
        assertEquals("12.00 EUR", reports.formatEuro(1200L));
    }

    @Test
    public void padsSingleDigitCents() {
        assertEquals("0.05 EUR", reports.formatEuro(5L));
    }
}
