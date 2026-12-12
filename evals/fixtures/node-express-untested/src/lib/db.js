'use strict';

const fs = require('fs');
const config = require('./config');

let cache = null;

exports.load = function (cb) {
  if (cache) return cb(null, cache);
  fs.readFile(config.dataFile, 'utf8', function (err, raw) {
    if (err) return cb(err);
    try {
      cache = JSON.parse(raw);
    } catch (e) {
      return cb(e);
    }
    cb(null, cache);
  });
};

exports.save = function (cb) {
  fs.writeFile(config.dataFile, JSON.stringify(cache, null, 2), cb);
};
