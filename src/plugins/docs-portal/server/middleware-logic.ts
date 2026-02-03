import fs from "fs";
import path from "path";

// Note: In Strapi, middleware functions are often factories or direct Koa middleware.
// The original code was `module.exports = async (ctx, next) => { ... }` which is a direct Koa middleware.
// We assume `strapi` global is available or we should try to import it. 
// For now, declaring it as var to satisfy TS if it's global, 
// OR we rely on `strapi` being globally defined in the runtime.
declare var strapi: any;

export default async (ctx: any, next: () => Promise<any>) => {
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
