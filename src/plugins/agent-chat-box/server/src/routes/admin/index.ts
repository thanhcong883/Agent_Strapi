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
      method: 'GET',
      path: '/unread-counts',
      handler: 'admin.getUnreadCounts',
      config: {
        policies: [],
      },
    },

    {
      method: 'POST',
      path: '/conversations/:conversationId/mark-read',
      handler: 'admin.markConversationRead',
      config: { policies: [] },
    },

    {
      method: 'PUT',
      path: '/conversations/:id/agent',
      handler: 'admin.updateAgentStatus',
      config: { policies: [] },
    },
    {
      method: 'PUT',
      path: '/conversations/:id',
      handler: 'admin.updateConversation',
      config: { policies: [] },
    },
    {
      method: 'GET',
      path: '/group-admin-conversations',
      handler: 'admin.getGroupAdminConversations',
      config: { policies: [] },
    },
    {
      method: 'GET',
      path: '/conversations/:id/members',
      handler: 'admin.getConversationMembers',
      config: { policies: [] },
    },
    {
      method: 'PUT',
      path: '/members/:id',
      handler: 'admin.updateConversationMember',
      config: { policies: [] },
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
      path: '/bot-qr/:id',
      handler: 'admin.getBotQRCode',
      config: { policies: [] },
    },
  ],

});