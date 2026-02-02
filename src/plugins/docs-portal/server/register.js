"use strict";

const middlewareLogic = require("./middleware-logic");

module.exports = ({ strapi }) => {
    strapi.log.info("Docs Portal: Registering middleware");
    strapi.server.use(middlewareLogic);
};
