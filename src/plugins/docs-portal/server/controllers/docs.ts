import fs from "fs";
import path from "path";
import { Core } from "@strapi/strapi";

/**
 *  docs controller
 */

export default ({ strapi }: { strapi: Core.Strapi }) => ({
    async index(ctx: any) {
        const filePath = path.join(process.cwd(), "src/plugins/docs-portal/public/index.html");
        try {
            const data = fs.readFileSync(filePath, "utf8");
            ctx.set("Content-Type", "text/html");
            ctx.body = data;
        } catch (err) {
            ctx.throw(500, "Could not load documentation");
        }
    },

    async styles(ctx: any) {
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
