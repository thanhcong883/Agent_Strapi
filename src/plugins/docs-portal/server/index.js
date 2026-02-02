"use strict";

const routes = require("./routes");
const controllers = require("./controllers");
const register = require("./register");

module.exports = () => ({
    register,
    routes,
    controllers,
});
