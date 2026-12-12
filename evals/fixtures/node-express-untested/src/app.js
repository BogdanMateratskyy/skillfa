'use strict';

const express = require('express');
const users = require('./routes/users');
const invoices = require('./routes/invoices');

const app = express();
app.use(express.json());
app.use(express.static('public'));
app.use('/users', users);
app.use('/invoices', invoices);

module.exports = app;
