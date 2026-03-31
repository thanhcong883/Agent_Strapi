import type { Core } from '@strapi/strapi';

const service = ({ strapi }: { strapi: Core.Strapi }) => ({
  getWelcomeMessage() {
    return 'Welcome to Strapi 🚀';
  },

  /**
   * Trả về dữ liệu docs đã được group theo:
   * Guide -> Categories -> Articles
   */
  async getDocsData() {
    try {
      const guides = await strapi.documents('api::guide.guide').findMany({
        fields: ['name', 'code', 'order', 'type'],
        populate: ['categories', 'categories.articles'],
        sort: { order: 'asc' },
        status: 'published',
      });

      return guides;
    } catch (error) {
      strapi.log.error('Error fetching docs data:', error);
      throw error;
    }
  },
});

export default service;
