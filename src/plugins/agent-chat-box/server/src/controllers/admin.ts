import type { Core } from '@strapi/strapi';
const controller = ({ strapi }: { strapi: Core.Strapi }) => ({
  async getPlatforms(ctx) {
    try {
      const platforms = await strapi.entityService.findMany('api::platform.platform', {
        sort: { name: 'asc' },
      });

      return ctx.send({ data: platforms });
    } catch (error) {
      strapi.log.error('Error fetching platforms:', error);
      return ctx.internalServerError('Failed to fetch platforms');
    }
  },

  async getConversations(ctx) {
    try {
      const { platformId } = ctx.query;

      const filters: any = {};

      if (platformId) {
        filters.platform = { id: platformId };
      }

      const conversations = await strapi.entityService.findMany(
        'api::conversation.conversation',
        {
          filters,
          populate: {
            platform: true,
            account: true,
            conversation_members: {
              populate: ['customer'],
            },
          },
          sort: { updatedAt: 'desc' },
        }
      );

      return ctx.send({ data: conversations });
    } catch (error) {
      strapi.log.error('Error fetching conversations:', error);
      return ctx.internalServerError('Failed to fetch conversations');
    }
  },

  async getMessages(ctx) {
    try {
      const { conversationId } = ctx.params;

      const messages = await strapi.entityService.findMany('api::message.message', {
        filters: {
          conversation: conversationId,
        },
        sort: { datetime: 'asc' },
      });

      return ctx.send({ data: messages });
    } catch (error) {
      strapi.log.error('Error fetching messages:', error);
      return ctx.internalServerError('Failed to fetch messages');
    }
  },

  async sendMessage(ctx) {
    try {
      const { conversationId } = ctx.params;
      const { content } = ctx.request.body;

      if (!content || String(content).trim() === '') {
        return ctx.badRequest('content is required');
      }

      const message = await strapi
        .plugin('agent-chat-box')
        .service('messageAccess')
        .createMessageAsBot(Number(conversationId), String(content).trim());

      return ctx.send({
        data: message,
        message: 'Message sent successfully',
      });
    } catch (error) {
      strapi.log.error('Error sending message:', error);
      return ctx.internalServerError('Failed to send message');
    }
  },


});

export default controller;