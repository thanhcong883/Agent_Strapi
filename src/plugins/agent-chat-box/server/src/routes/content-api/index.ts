export default () => ({
  type: 'content-api',
  routes: [
    {
      method: 'POST',
      path: '/webhook/sync-message',
      handler: 'webhook.syncMessage',
      config: { policies: [] },
    },

    {
      method: 'PUT',
      path: '/webhook/message-status',
      handler: 'webhook.receiveMessageStatus',
      config: { policies: [] },
    },

    {
      method: 'GET',
      path: '/webhook/conversation/:id',
      handler: 'webhook.getConversation',
      config: { policies: [] },

    },

    {
      method: 'GET',
      path: '/webhook/conversation/:id/messages',
      handler: 'webhook.getMessages',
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
    {
      method: 'GET',
      path: '/statistics',
      handler: 'statistics.getStats',
      config: { policies: [] },
    },
    {
      method: 'GET',
      path: '/statistics/daily-volume',
      handler: 'statistics.getDailyVolume',
      config: { policies: [] },
    },

    {
      method: 'GET',
      path: '/webhook/platform/lookup',
      handler: 'webhook.platformLookup',
      config: { policies: [] },
    },

  ],
});