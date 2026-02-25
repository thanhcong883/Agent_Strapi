export default () => ({
  type: 'content-api',
  routes: [
    {
      method: 'GET',
      path: '/',
      // name of the controller file & the method.
      handler: 'controller.index',
      config: {
        policies: [],
        middlewares: ['plugin::docs-portal.serve-docs'],
      },
    },
    {
      method: 'GET',
      path: '/data',
      handler: 'controller.getDocsData',
      config: {
        auth: false,
        policies: [],
      },
    },
  ],
});
