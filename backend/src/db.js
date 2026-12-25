const { Pool } = require("pg");
const cfg = require("./config.json");

module.exports = new Pool(cfg.database);
