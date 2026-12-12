'use strict';

const db = require('../lib/db');
const config = require('../lib/config');
const userService = require('./userService');

exports.create = function (userId, items, cb) {
  userService.get(userId, function (err, user) {
    if (err) return cb(err);
    if (!user.active) return cb(new Error('user is inactive: ' + userId));

    let net = 0;
    for (let i = 0; i < items.length; i++) {
      net += items[i].qty * items[i].price;
    }
    const total = Math.round(net * (1 + config.vat));

    db.load(function (err2, data) {
      if (err2) return cb(err2);
      const invoice = {
        id: data.invoices.length + 1,
        userId: userId,
        items: items,
        total: total,
        createdAt: new Date().toISOString(),
      };
      data.invoices.push(invoice);
      user.balance += total;
      db.save(function (err3) {
        cb(err3, invoice);
      });
    });
  });
};

exports.get = function (id, cb) {
  db.load(function (err, data) {
    if (err) return cb(err);
    for (let i = 0; i < data.invoices.length; i++) {
      if (data.invoices[i].id === id) return cb(null, data.invoices[i]);
    }
    cb(new Error('invoice not found: ' + id));
  });
};
