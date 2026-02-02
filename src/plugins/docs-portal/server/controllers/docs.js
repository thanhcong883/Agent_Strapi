"use strict";

const fs = require("fs");
const path = require("path");

module.exports = ({ strapi }) => ({
    async index(ctx) {
        const filePath = path.join(process.cwd(), "src/plugins/docs-portal/public/index.html");
        try {
            const data = fs.readFileSync(filePath, "utf8");
            ctx.set("Content-Type", "text/html");
            ctx.body = data;
        } catch (err) {
            ctx.throw(500, "Could not load documentation");
        }
    },

    async styles(ctx) {
        const filePath = path.join(process.cwd(), "src/plugins/docs-portal/public/styles.css");
        try {
            const data = fs.readFileSync(filePath, "utf8");
            ctx.set("Content-Type", "text/css");
            ctx.body = data;
        } catch (err) {
            ctx.throw(500, "Could not load styles");
        }
    },
});
