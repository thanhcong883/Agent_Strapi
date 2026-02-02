"use strict";

const fs = require("fs");
const path = require("path");

module.exports = async (ctx, next) => {
    if (ctx.path === "/") {
        strapi.log.info("Docs Portal: Intercepting root request");
        const filePath = path.join(process.cwd(), "src/plugins/docs-portal/public/index.html");
        try {
            const data = fs.readFileSync(filePath, "utf8");
            ctx.set("Content-Type", "text/html");
            ctx.body = data;
            return;
        } catch (err) {
            strapi.log.error("Docs Portal: Could not load documentation at root:", err);
        }
    } else if (ctx.path === "/styles.css") {
        const filePath = path.join(process.cwd(), "src/plugins/docs-portal/public/styles.css");
        try {
            const data = fs.readFileSync(filePath, "utf8");
            ctx.set("Content-Type", "text/css");
            ctx.body = data;
            return;
        } catch (err) {
            strapi.log.error("Docs Portal: Could not load styles at root:", err);
        }
    }
    await next();
};
