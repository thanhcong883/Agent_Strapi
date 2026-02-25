import type { Core } from '@strapi/strapi';

const service = ({ strapi }: { strapi: Core.Strapi }) => ({
  getWelcomeMessage() {
    return 'Welcome to Strapi 🚀';
  },

  async getDocsData() {
    try {
      const categories = await strapi.documents('api::category.category').findMany({
        populate: ['articles'],
        status: 'published',
      });
      return categories;
    } catch (error) {
      strapi.log.error('Error fetching docs data:', error);
      throw error;
    }
  },
});

export default service;
