// Side-effect module: load .env and validate it. Import this FIRST in server.js.
require("dotenv").config();
require("./env").validateEnv();
