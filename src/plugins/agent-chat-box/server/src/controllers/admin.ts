import type { Core } from '@strapi/strapi';

const isRestrictedAdmin = (user: any) => {
  return user && user.roles && user.roles.some((r: any) => Number(r.id) === 5 || r.name === 'Chat Manager');
};

const admin = ({ strapi }: { strapi: Core.Strapi }) => ({
  async getPlatforms(ctx) {
    try {
      const platforms = await strapi.entityService.findMany('api::platform.platform', {
        populate: ['accounts'],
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
      const { platformId, accountId } = ctx.query;

      const filters: any = {};

      if (platformId) {
        filters.platform = { id: platformId };
      }

      if (accountId) {
        filters.account = { id: accountId };
      }

      if (ctx.state && ctx.state.user && isRestrictedAdmin(ctx.state.user)) {
        filters.assigned_admin = { id: ctx.state.user.id };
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

      const conversationsWithLastMessage = await Promise.all(
        conversations.map(async (conv) => {
          try {
            const lastMessage = await strapi.db.query('api::message.message').findMany({
              where: { conversation: conv.id },
              orderBy: { datetime: 'desc' },
              limit: 1,
              select: ['datetime', 'content'],
            });

            return {
              ...conv,
              last_message_time: lastMessage?.[0]?.datetime || conv.updatedAt,
              last_message_preview: lastMessage?.[0]?.content?.substring(0, 50) || null,
            };
          } catch (err) {
            strapi.log.warn(`Failed to get last message for conversation ${conv.id}`);
            return {
              ...conv,
              last_message_time: conv.updatedAt,
              last_message_preview: null,
            };
          }
        })
      );

      conversationsWithLastMessage.sort((a, b) => {
        const timeA = new Date(a.last_message_time).getTime();
        const timeB = new Date(b.last_message_time).getTime();
        return timeB - timeA;
      });

      return ctx.send({ data: conversationsWithLastMessage });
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

      if (ctx.state && ctx.state.user && isRestrictedAdmin(ctx.state.user)) {
        const conv = await strapi.db.query('api::conversation.conversation').findOne({
          where: { id: conversationId, assigned_admin: { id: ctx.state.user.id } }
        });
        if (!conv) return ctx.forbidden('Access denied to this conversation');
      }

      if (before) {
        filters.datetime = { $lt: new Date(before) };
      }

      const messages = await strapi.entityService.findMany('api::message.message', {
        filters,
        sort: { datetime: 'desc', id: 'desc' },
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

      if (ctx.state && ctx.state.user && isRestrictedAdmin(ctx.state.user)) {
        const conv = await strapi.db.query('api::conversation.conversation').findOne({
          where: { id: conversationId, assigned_admin: { id: ctx.state.user.id } }
        });
        if (!conv) return ctx.forbidden('Access denied to this conversation');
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

  async getUnreadCounts(ctx: any) {
    try {
      const adminUser = ctx.state.user;
      if (!adminUser || !adminUser.id) return ctx.unauthorized('Admin user required');

      const convFilters: any = {};
      if (isRestrictedAdmin(adminUser)) {
        convFilters.assigned_admin = { id: adminUser.id };
      }

      const conversations = await strapi.db.query('api::conversation.conversation').findMany({
        where: convFilters,
        select: ['id', 'last_read_message_id'],
        populate: {
          platform: { select: ['id'] }
        },
      });

      const conversationUnreads: Record<number, number> = {};
      const platformUnreads: Record<number, number> = {};
      const conversationPlatforms: Record<number, number> = {};

      for (const conv of conversations) {
        const convId = conv.id;
        const platformId = conv.platform?.id;
        const lastReadId = conv.last_read_message_id || 0;

        if (platformId) {
          conversationPlatforms[convId] = platformId;
        }

        // Count unread messages (from customer)
        const unreadCount = await strapi.db.query('api::message.message').count({
          where: {
            conversation: convId,
            id: { $gt: lastReadId },
            sender_type: 'customer',
          },
        });

        conversationUnreads[convId] = unreadCount;

        if (platformId && unreadCount > 0) {
          platformUnreads[platformId] = (platformUnreads[platformId] || 0) + unreadCount;
        }
      }

      strapi.log.info(`[UnreadCounts] Calculated unreads for ${conversations.length} conversations`);

      return ctx.send({
        unreadCounts: conversationUnreads,
        platformUnreads,
        conversationPlatforms,
      });
    } catch (err) {
      strapi.log.error('Error fetching unread counts:', err);
      return ctx.internalServerError('Failed to fetch unread counts');
    }
  },


  async markConversationRead(ctx: any) {
    try {
      const adminUser = ctx.state.user;
      if (!adminUser || !adminUser.id) return ctx.unauthorized();

      const convId = Number(ctx.params.conversationId);
      if (Number.isNaN(convId)) return ctx.badRequest('Invalid conversation id');

      if (isRestrictedAdmin(adminUser)) {
        const check = await strapi.db.query('api::conversation.conversation').findOne({
          where: { id: convId, assigned_admin: { id: adminUser.id } }
        });
        if (!check) return ctx.forbidden('Access denied');
      }

      // Find the latest message ID in this conversation
      const lastMessage = await strapi.db.query('api::message.message').findOne({
        where: { conversation: convId },
        orderBy: { id: 'desc' },
        select: ['id'],
      });

      if (lastMessage) {
        await strapi.db.query('api::conversation.conversation').update({
          where: { id: convId },
          data: { last_read_message_id: lastMessage.id },
        });

        strapi.log.info(`[MarkRead] Conversation ${convId} marked read up to message ${lastMessage.id}`);

        // Emit update to other admin clients
        strapi.plugin('agent-chat-box').service('websocket').emitConversationUpdate(convId);
      }

      return ctx.send({ data: { ok: true } });
    } catch (err) {
      strapi.log.error('Error in markConversationRead:', err);
      return ctx.internalServerError('Failed to mark conversation read');
    }
  },

  async updateAgentStatus(ctx: any) {
    try {
      const { id } = ctx.params;
      const { use_agent, time_to_use_agent, bot_message } = ctx.request.body;

      const conversationId = Number(id);
      if (Number.isNaN(conversationId)) {
        return ctx.badRequest('Invalid conversation ID');
      }

      if (ctx.state && ctx.state.user && isRestrictedAdmin(ctx.state.user)) {
        const check = await strapi.db.query('api::conversation.conversation').findOne({
          where: { id: conversationId, assigned_admin: { id: ctx.state.user.id } }
        });
        if (!check) return ctx.forbidden('Access denied');
      }

      const conversation = await strapi.db.query('api::conversation.conversation').update({
        where: { id: conversationId },
        data: {
          use_agent: use_agent ?? false,
          time_to_use_agent: time_to_use_agent || null,
          bot_message: bot_message || null,
        },
      });

      if (!conversation) {
        return ctx.notFound('Conversation not found');
      }

      strapi.log.info(` Updated agent status for conversation ${conversationId}: use_agent=${use_agent}`);

      return ctx.send({
        ok: true,
        data: conversation,
      });
    } catch (error) {
      strapi.log.error('Error updating agent status:', error);
      return ctx.internalServerError('Failed to update agent status');
    }
  },

  async updateConversation(ctx: any) {
    try {
      const { id } = ctx.params;
      const { group_admin, bot_sent_to, use_agent, time_to_use_agent, bot_message } = ctx.request.body;

      const conversationId = Number(id);
      if (Number.isNaN(conversationId)) {
        return ctx.badRequest('Invalid conversation ID');
      }

      if (ctx.state && ctx.state.user && isRestrictedAdmin(ctx.state.user)) {
        const check = await strapi.db.query('api::conversation.conversation').findOne({
          where: { id: conversationId, assigned_admin: { id: ctx.state.user.id } }
        });
        if (!check) return ctx.forbidden('Access denied');
      }

      const data: any = {};

      // Handle group_admin and auto-disable agent
      if (typeof group_admin !== 'undefined') {
        data.group_admin = group_admin;
        // Auto-disable agent when group_admin is enabled
        if (group_admin === true) {
          data.use_agent = false;
        }
      }

      // Handle bot_sent_to - parse JSON string to array
      if (typeof bot_sent_to !== 'undefined') {
        if (typeof bot_sent_to === 'string') {
          try {
            data.bot_sent_to = JSON.parse(bot_sent_to);
          } catch (e) {
            strapi.log.warn('Failed to parse bot_sent_to, using empty array');
            data.bot_sent_to = [];
          }
        } else {
          data.bot_sent_to = bot_sent_to;
        }
      }

      if (typeof use_agent !== 'undefined') data.use_agent = use_agent;
      if (typeof time_to_use_agent !== 'undefined') data.time_to_use_agent = time_to_use_agent;
      if (typeof bot_message !== 'undefined') data.bot_message = bot_message;

      const conversation = await strapi.db.query('api::conversation.conversation').update({
        where: { id: conversationId },
        data,
      });

      if (!conversation) {
        return ctx.notFound('Conversation not found');
      }

      strapi.log.info(` Updated conversation ${conversationId}: ${JSON.stringify(data)}`);

      return ctx.send({
        ok: true,
        data: conversation,
      });
    } catch (error) {
      strapi.log.error('Error updating conversation:', error);
      return ctx.internalServerError('Failed to update conversation');
    }
  },

  async getGroupAdminConversations(ctx: any) {
    try {
      const { platformId } = ctx.query;

      const filters: any = {
        group_admin: true,
      };

      if (ctx.state && ctx.state.user && isRestrictedAdmin(ctx.state.user)) {
        filters.assigned_admin = { id: ctx.state.user.id };
      }

      if (platformId) {
        filters.platform = { id: platformId };
      }

      const conversations = await strapi.entityService.findMany(
        'api::conversation.conversation',
        {
          filters,
          populate: {
            platform: true,
          },
          sort: { title: 'asc' },
        }
      );

      return ctx.send({ data: conversations });
    } catch (error) {
      strapi.log.error('Error fetching group admin conversations:', error);
      return ctx.internalServerError('Failed to fetch group admin conversations');
    }
  },


  async getConversationMembers(ctx: any) {
    try {
      const { id } = ctx.params;

      if (ctx.state && ctx.state.user && isRestrictedAdmin(ctx.state.user)) {
        const check = await strapi.db.query('api::conversation.conversation').findOne({
          where: { id, assigned_admin: { id: ctx.state.user.id } }
        });
        if (!check) return ctx.forbidden('Access denied');
      }

      const conversation = await strapi.db.query('api::conversation.conversation').findOne({
        where: { id },
      });

      if (!conversation) {
        return ctx.notFound(`Conversation with id=${id} not found`);
      }

      const members = await strapi.db.query('api::conversation-member.conversation-member').findMany({
        where: { conversation: id },
        orderBy: { id: 'asc' },
        populate: ['customer'],
      });

      const mapped = Array.isArray(members)
        ? members.map((m: any) => ({
          id: m.id,
          role_app: m.role_app,
          customer: m.customer ? {
            id: m.customer.id,
            platform_user_id: m.customer.platform_user_id,
            name: m.customer.name,
            platform: m.customer.platform,
          } : null,
        }))
        : [];

      return ctx.send({ ok: true, data: mapped });
    } catch (err) {
      strapi.log.error('Error in getConversationMembers:', err);
      return ctx.internalServerError('Failed to fetch conversation members');
    }
  },

  async updateConversationMember(ctx: any) {
    try {
      const { id } = ctx.params;
      const { role_app } = ctx.request.body;

      if (!['admin', 'customer'].includes(role_app)) {
        return ctx.badRequest('Invalid role_app. Must be admin or customer');
      }

      const member = await strapi.db.query('api::conversation-member.conversation-member').findOne({
        where: { id },
        populate: ['conversation']
      });

      if (!member) {
        return ctx.notFound(`Member with id=${id} not found`);
      }

      if (ctx.state && ctx.state.user && isRestrictedAdmin(ctx.state.user)) {
        if (!member.conversation) return ctx.forbidden('Access denied');
        
        const convCheck = await strapi.db.query('api::conversation.conversation').findOne({
          where: { id: member.conversation.id, assigned_admin: { id: ctx.state.user.id } }
        });
        
        if (!convCheck) return ctx.forbidden('Access denied');
      }

      const updated = await strapi.db.query('api::conversation-member.conversation-member').update({
        where: { id },
        data: { role_app },
      });

      return ctx.send({ ok: true, data: updated });
    } catch (err) {
      strapi.log.error('Error in updateConversationMember:', err);
      return ctx.internalServerError('Failed to update conversation member');
    }
  },

  async getBotQRCode(ctx: any) {
    const { id } = ctx.params;
    const baseUrl = (process.env.OUTBOUND_WEBHOOK_URL || 'https://api-celery-dev.r.evgcloud.net/api').replace(/\/+$/, '');
    const secret = process.env.OUTBOUND_WEBHOOK_SECRET;
    
    // Construct the external URL
    const qrCodeUrl = `${baseUrl}/bots/${id}/qrcode.png`;
    
    try {
      // Use global fetch (Node 18+) to proxy the request
      const response = await fetch(qrCodeUrl, {
        headers: {
          'Authorization': `Bearer ${secret}`,
          'Accept': 'image/png'
        }
      });

      if (!response.ok) {
        throw new Error(`External API responded with ${response.status}`);
      }

      // Get the image buffer and convert to base64
      const buffer = await response.arrayBuffer();
      const contentType = response.headers.get('content-type') || 'image/png';
      const base64Image = Buffer.from(buffer).toString('base64');

      // Return as JSON with data URI
      ctx.send({ 
        image: `data:${contentType};base64,${base64Image}` 
      });
    } catch (err: any) {
      strapi.log.error(`Error proxying QR code for bot ${id}:`, err.message);
      ctx.throw(500, 'Failed to fetch QR code from external API');
    }
  },
});

export default admin;