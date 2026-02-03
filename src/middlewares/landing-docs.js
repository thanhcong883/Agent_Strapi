'use strict';
const fs = require('fs');
const path = require('path');

/**
 * `landing-docs` middleware
 */

module.exports = (config, { strapi }) => {
    return async (ctx, next) => {
        if (ctx.path === '/') {
            const filePath = path.join(process.cwd(), 'src/plugins/docs-portal/public/index.html');
            try {
                const data = fs.readFileSync(filePath, 'utf8');
                ctx.set('Content-Type', 'text/html');
                ctx.body = data;
                return;
            } catch (err) {
                strapi.log.error('Could not load documentation', err);
            }
        }

        if (ctx.path === '/styles.css') {
            const filePath = path.join(process.cwd(), 'src/plugins/docs-portal/public/styles.css');
            try {
                const data = fs.readFileSync(filePath, 'utf8');
                ctx.set('Content-Type', 'text/css');
                ctx.body = data;
                return;
            } catch (err) {
                strapi.log.error('Could not load styles', err);
            }
        }

        await next();
    };
};
