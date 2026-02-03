import fs from "fs";
import path from "path";

// Note: In Strapi, middleware functions are often factories or direct Koa middleware.
// The original code was `module.exports = async (ctx, next) => { ... }` which is a direct Koa middleware.
// We assume `strapi` global is available or we should try to import it. 
// For now, declaring it as var to satisfy TS if it's global, 
// OR we rely on `strapi` being globally defined in the runtime.
import type { Core } from '@strapi/strapi';

export default (config: any, { strapi }: { strapi: Core.Strapi }) => {
    return async (ctx: any, next: () => Promise<any>) => {
        const distDir = path.join(process.cwd(), "src/plugins/docs-portal/client/dist");

        if (ctx.path === "/") {
            strapi.log.info("Docs Portal: Intercepting root request");
            const filePath = path.join(distDir, "index.html");
            try {
                const data = fs.readFileSync(filePath, "utf8");
                ctx.set("Content-Type", "text/html");
                ctx.body = data;
                return;
            } catch (err) {
                strapi.log.error("Docs Portal: Could not load documentation at root:", err);
            }
        } else {
            // Serve static files
            const safePath = path.normalize(ctx.path).replace(/^(\.\.[\/\\])+/, '');
            const filePath = path.join(distDir, safePath);

            if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
                try {
                    const data = fs.readFileSync(filePath);
                    const ext = path.extname(filePath).toLowerCase();
                    let contentType = "application/octet-stream";
                    if (ext === ".html") contentType = "text/html";
                    else if (ext === ".css") contentType = "text/css";
                    else if (ext === ".js") contentType = "application/javascript";
                    else if (ext === ".svg") contentType = "image/svg+xml";
                    else if (ext === ".png") contentType = "image/png";
                    else if (ext === ".json") contentType = "application/json";

                    ctx.set("Content-Type", contentType);
                    ctx.body = data;
                    return;
                } catch (err) {
                    strapi.log.error("Docs Portal: Could not load static asset:", err);
                }
            }
        }

        await next();
    };
};
