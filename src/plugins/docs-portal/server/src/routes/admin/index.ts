export default {
  type: 'admin',
  routes: [
    {
      method: 'GET',
      path: '/docs-data',
      handler: 'controller.getDocsData',
      config: {
        policies: [],
      },
    },
  ],
};
