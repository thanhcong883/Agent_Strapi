export default () => ({
  type: 'content-api',
  routes: [
    {
      method: 'PUT',
      path: '/webhook/message-status',
      handler: 'webhook.receiveMessageStatus',
      config: {
        policies: [],
        auth: false,
      },
    },
  ],
});