import fs from "fs";
import path from "path";

import type { Core } from '@strapi/strapi';

export default (config: any, { strapi }: { strapi: Core.Strapi }) => {
    return async (ctx: any, next: () => Promise<any>) => {
        const distDir = path.join(process.cwd(), "src/plugins/docs-portal/client/dist");

        const isSPARoute = ctx.path === "/" || ctx.path === "/doc" || ctx.path.startsWith("/doc/");

        if (isSPARoute) {
            const filePath = path.join(distDir, "index.html");
            try {
                const data = fs.readFileSync(filePath, "utf8");
                ctx.set("Content-Type", "text/html");
                ctx.set("Content-Security-Policy",
                    "default-src 'self'; " +
                    "script-src 'self' 'unsafe-inline' 'unsafe-eval'; " +
                    "script-src-attr 'unsafe-inline'; " +
                    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; " +
                    "img-src 'self' data: blob: s3.evgcloud.net; " +
                    "connect-src 'self' https:; " +
                    "media-src 'self' data: blob: s3.evgcloud.net; " +
                    "font-src 'self' data: https://fonts.gstatic.com"
                );
                ctx.body = data;
                return;
            } catch (err) {
                strapi.log.error("Docs Portal: Could not load documentation:", err);
            }
        } else {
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
