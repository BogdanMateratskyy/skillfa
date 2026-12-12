'use strict';

const fs = require('fs');
const path = require('path');

const envFile = path.join(__dirname, '..', '..', '.env');
if (fs.existsSync(envFile)) {
  fs.readFileSync(envFile, 'utf8')
    .split(/\r?\n/)
    .forEach(function (line) {
      const m = /^([A-Z_]+)=(.*)$/.exec(line);
      if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2];
    });
}

module.exports = {
  port: parseInt(process.env.PORT || '3000', 10),
  vat: parseFloat(process.env.VAT_RATE || '0.2'),
  dataFile: process.env.BILLING_DATA_FILE || path.join(__dirname, '..', '..', 'db', 'data.json'),
};
