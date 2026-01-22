export default () => ({
  type: 'content-api',
  routes: [
    {
      method: 'POST',
      path: '/webhook/sync-message',
      handler: 'webhook.syncMessage',
      config: { auth: false },
    },

    {
      method: 'PUT',
      path: '/webhook/message-status',
      handler: 'webhook.receiveMessageStatus',
      config: { auth: false },
    },

    {
      method: 'GET',
      path: '/webhook/conversation/:id',
      handler: 'webhook.getConversation',
      config: { auth: false },
    },

    {
      method: 'GET',
      path: '/webhook/conversation/:id/messages',
      handler: 'webhook.getMessages',
      config: { auth: false },
    },

    {
      method: 'POST',
      path: '/webhook/bot-reply',
      handler: 'webhook.createBotReply',
      config: { policies: [] },
    },

    {
      method: 'GET',
      path: '/webhook/conversations/:id/members',
      handler: 'webhook.getConversationMembers',
      config: {
        policies: [],
      },
    },


  ],
});