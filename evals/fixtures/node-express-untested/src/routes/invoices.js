'use strict';

const express = require('express');
const invoiceService = require('../services/invoiceService');
const fmt = require('../lib/legacyFormat');

const router = express.Router();

router.post('/', function (req, res) {
  invoiceService.create(req.body.userId, req.body.items || [], function (err, invoice) {
    if (err) return res.status(400).json({ error: err.message });
    res.status(201).json({ id: fmt.padId(invoice.id), total: fmt.money(invoice.total) });
  });
});

router.get('/:id', function (req, res) {
  invoiceService.get(parseInt(req.params.id, 10), function (err, invoice) {
    if (err) return res.status(404).json({ error: err.message });
    res.json(invoice);
  });
});

module.exports = router;
