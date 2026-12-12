'use strict';

const express = require('express');
const userService = require('../services/userService');

const router = express.Router();

router.get('/:id', function (req, res) {
  userService.get(parseInt(req.params.id, 10), function (err, user) {
    if (err) return res.status(404).json({ error: err.message });
    res.json(user);
  });
});

router.post('/:id/deactivate', function (req, res) {
  userService.deactivate(parseInt(req.params.id, 10), function (err, user) {
    if (err) return res.status(404).json({ error: err.message });
    res.json(user);
  });
});

module.exports = router;
