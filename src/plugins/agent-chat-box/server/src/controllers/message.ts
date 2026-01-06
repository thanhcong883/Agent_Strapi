export default ({ strapi }) => ({
  async find(ctx) {
    try {
      const { customerId } = ctx.query;

      if (!customerId) {
        return ctx.badRequest('customerId is required');
      }

      const conversationIds = await strapi
        .plugin('agent-chat-box')
        .service('messageAccess')
        .getCustomerConversationIds(Number(customerId));

      if (conversationIds.length === 0) {
        return ctx.send({ data: [], meta: {} });
      }

      const messages = await strapi.entityService.findMany('api::message.message', {
        filters: {
          conversation: {
            id: {
              $in: conversationIds,
            },
          },
        },
        populate: ['conversation'],
        sort: { datetime: 'desc' },
      });

      return ctx.send({ data: messages });
    } catch (error) {
      strapi.log.error('Error fetching messages:', error);
      return ctx.internalServerError('Failed to fetch messages');
    }
  },


  async findOne(ctx) {
    try {
      const { id } = ctx.params;
      const { customerId } = ctx.query;

      if (!customerId) {
        return ctx.badRequest('customerId is required');
      }

      const message = await strapi.entityService.findOne('api::message.message', id, {
        populate: ['conversation'],
      });

      if (!message) {
        return ctx.notFound('Message not found');
      }

      const hasAccess = await strapi
        .plugin('agent-chat-box')
        .service('messageAccess')
        .isCustomerInConversation(Number(customerId), message.conversation.id);

      if (!hasAccess) {
        return ctx.forbidden('You do not have access to this message');
      }

      return ctx.send({ data: message });
    } catch (error) {
      strapi.log.error('Error fetching message:', error);
      return ctx.internalServerError('Failed to fetch message');
    }
  },


  async findByConversation(ctx) {
    try {
      const { conversationId } = ctx.params;

      const messages = await strapi
        .plugin('agent-chat-box')
        .service('messageAccess')
        .getConversationMessages(Number(conversationId));

      return ctx.send({ data: messages });
    } catch (error) {
      strapi.log.error('Error fetching conversation messages:', error);
      return ctx.internalServerError('Failed to fetch messages');
    }
  },


  async create(ctx) {
    try {
      const { conversationId } = ctx.params;
      const { customerId, content } = ctx.request.body;

      if (!content || String(content).trim() === '') {
        return ctx.badRequest('content is required');
      }

      let message;

      if (customerId) {
        message = await strapi
          .plugin('agent-chat-box')
          .service('messageAccess')
          .createMessageAsCustomer(
            Number(customerId),
            Number(conversationId),
            String(content).trim()
          );
      } else {
        message = await strapi
          .plugin('agent-chat-box')
          .service('messageAccess')
          .createMessageAsBot(Number(conversationId), String(content).trim());
      }

      return ctx.send({
        data: message,
        message: 'Message sent successfully',
      });
    } catch (error) {
      strapi.log.error('Error creating message:', error);

      if (
        error.message === 'Customer is not a member of this conversation' ||
        error.message === 'Conversation not found' ||
        error.message === 'Conversation has no associated account'
      ) {
        return ctx.forbidden(error.message);
      }

      return ctx.internalServerError('Failed to send message');
    }
  },

  async getAccountConversations(ctx) {
    try {
      const { accountId } = ctx.params;
      const { platformId } = ctx.query;

      const conversations = await strapi
        .plugin('agent-chat-box')
        .service('messageAccess')
        .getAccountConversations(Number(accountId), platformId ? Number(platformId) : undefined);

      return ctx.send({ data: conversations });
    } catch (error) {
      strapi.log.error('Error fetching account conversations:', error);
      return ctx.internalServerError('Failed to fetch conversations');
    }
  },
});