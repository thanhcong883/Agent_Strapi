export default () => ({
  type: 'admin',
  routes: [
    {
      method: 'GET',
      path: '/platforms',
      handler: 'admin.getPlatforms',
      config: {
        policies: [],
      },
    },
    {
      method: 'GET',
      path: '/conversations',
      handler: 'admin.getConversations',
      config: {
        policies: [],
      },
    },
    {
      method: 'GET',
      path: '/conversations/:conversationId/messages',
      handler: 'admin.getMessages',
      config: {
        policies: [],
      },
    },
    {
      method: 'POST',
      path: '/conversations/:conversationId/messages',
      handler: 'admin.sendMessage',
      config: {
        policies: [],
      },
    },
    {
      method: 'POST',
      path: '/test-notification',
      handler: 'admin.testNotification',
      config: {
        policies: [],
      },
    },
  ],

});