import type { Core } from '@strapi/strapi';

const controller = ({ strapi }: { strapi: Core.Strapi }) => ({
  index(ctx) {
    ctx.body = strapi
      .plugin('docs-portal')
      .service('service')
      .getWelcomeMessage();
  },

  async getDocsData(ctx) {
    try {
      const data = await strapi
        .plugin('docs-portal')
        .service('service')
        .getDocsData();
      ctx.body = data;
    } catch (err) {
      ctx.throw(500, err);
    }
  },
});

export default controller;
