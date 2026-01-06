export default () => ({
  type: 'content-api',
  routes: [
    {
      method: 'GET',
      path: '/',
      handler: 'controller.index',
      config: {
        policies: [],
      },
    },

    {
      method: 'GET',
      path: '/messages',
      handler: 'message.find',
      config: {
        policies: [],
        auth: false,
      },
    },

    {
      method: 'GET',
      path: '/messages/:id',
      handler: 'message.findOne',
      config: {
        policies: [],
        auth: false,
      },
    },

    {
      method: 'GET',
      path: '/conversations/:conversationId/messages',
      handler: 'message.findByConversation',
      config: {
        policies: [],
        auth: false,
      },
    },

    {
      method: 'POST',
      path: '/conversations/:conversationId/messages',
      handler: 'message.create',
      config: {
        policies: [],
        auth: false,
      },
    },

    {
      method: 'GET',
      path: '/accounts/:accountId/conversations',
      handler: 'message.getAccountConversations',
      config: {
        policies: [],
        auth: false,
      },
    },
  ],
});