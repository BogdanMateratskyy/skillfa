'use strict';

const db = require('../lib/db');

exports.get = function (id, cb) {
  db.load(function (err, data) {
    if (err) return cb(err);
    let found = null;
    for (let i = 0; i < data.users.length; i++) {
      if (data.users[i].id === id) found = data.users[i];
    }
    if (!found) return cb(new Error('user not found: ' + id));
    cb(null, found);
  });
};

exports.deactivate = function (id, cb) {
  exports.get(id, function (err, user) {
    if (err) return cb(err);
    user.active = false;
    db.save(function (err2) {
      cb(err2, user);
    });
  });
};
