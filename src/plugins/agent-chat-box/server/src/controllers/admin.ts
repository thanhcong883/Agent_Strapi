import type { Core } from '@strapi/strapi';
const admin = ({ strapi }: { strapi: Core.Strapi }) => ({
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
      const { limit = 20, before } = ctx.query;

      strapi.log.info(
        `Fetching messages for conversation ${conversationId}, limit=${limit}, before=${before ?? 'none'}`
      );

      const filters: any = { conversation: conversationId };

      if (before) {
        filters.datetime = { $lt: new Date(before) };
      }

      const messages = await strapi.entityService.findMany('api::message.message', {
        filters,
        sort: { datetime: 'desc' },
        limit: Number(limit),
        populate: {
          conversation: {
            populate: {
              conversation_members: {
                populate: ['customer']
              }
            }
          }
        }
      });

      const reversed = Array.isArray(messages) ? messages.reverse() : [];

      strapi.log.info(`Returning ${reversed.length} messages`);

      return ctx.send({ data: reversed });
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

  async testNotification(ctx) {
    try {
      const testData = {
        messageId: 999,
        conversationId: 1,
        customerId: 1,
        senderType: 'customer',
        content: 'Test notification message',
        datetime: new Date().toISOString(),
      };

      strapi.plugin('agent-chat-box').service('websocket').emitNewMessage(testData);

      return ctx.send({
        ok: true,
        message: 'Test notification sent via WebSocket',
        data: testData,
      });
    } catch (error) {
      strapi.log.error('Error sending test notification:', error);
      return ctx.internalServerError('Failed to send test notification');
    }
  },


});

export default admin;