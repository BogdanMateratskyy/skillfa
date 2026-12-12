'use strict';

const config = require('./lib/config');
const app = require('./app');

app.listen(config.port, function () {
  console.log('billing listening on ' + config.port);
});
