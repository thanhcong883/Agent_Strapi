import type { Core } from '@strapi/strapi';

const webhook = ({ strapi }: { strapi: Core.Strapi }) => ({

  async syncMessage(ctx: any) {
    try {
      const expected = process.env.WEBHOOK_SHARED_SECRET;
      if (expected) {
        const secretHeader = ctx.request.header?.['x-webhook-secret'];
        if (secretHeader !== expected) {
          return ctx.unauthorized('Invalid webhook secret');
        }
      }

      const body = ctx.request.body;
      const items = Array.isArray(body) ? body : [body];
      const results: any[] = [];

      for (const item of items) {
        try {
          const {
            platform_user_id,
            sender_id,
            name,
            platform_id: platform_id_raw,
            platform_conv_id,
            type,
            title,
            account_id: account_id_raw,
            platform_msg_id,
            content,
            sender_time,
            token,
          } = item;

          const platform_id = platform_id_raw ? Number(platform_id_raw) : null;
          const account_id_str = account_id_raw ? String(account_id_raw) : null;
          const effective_sender_id = sender_id || platform_user_id;
          const customer_name = name || effective_sender_id;
          const conversation_type = type || 'private';
          const payload_title = (title && String(title).trim() !== '') ? String(title).trim() : null;
          const conversation_title_default = (conversation_type === 'private' ? customer_name : "unknown");

          let datetime: Date;
          if (sender_time) {
            const senderTimeStr = String(sender_time).trim();

            const asNumber = Number(senderTimeStr);

            if (!Number.isNaN(asNumber) && /^\d+$/.test(senderTimeStr)) {
              if (senderTimeStr.length <= 10) {
                datetime = new Date(asNumber * 1000);
                strapi.log.debug(`Parsed Unix timestamp (seconds): ${senderTimeStr} → ${datetime.toISOString()}`);
              } else {
                datetime = new Date(asNumber);
                strapi.log.debug(`Parsed Unix timestamp (milliseconds): ${senderTimeStr} → ${datetime.toISOString()}`);
              }
            } else {
              datetime = new Date(senderTimeStr);

              if (Number.isNaN(datetime.getTime())) {
                strapi.log.warn(`Invalid sender_time format: "${senderTimeStr}", using current time`);
                datetime = new Date();
              } else {
                strapi.log.debug(`Parsed ISO string: ${senderTimeStr} → ${datetime.toISOString()}`);
              }
            }
          } else {
            datetime = new Date();
            strapi.log.debug('No sender_time provided, using current time');
          }

          if (!effective_sender_id || !content) {
            results.push({
              ok: false,
              reason: 'missing_required_fields',
              required: ['sender_id or platform_user_id', 'content'],
              payload: item,
            });
            continue;
          }

          let account = null;
          let platform = null;

          // Try to determine platform from account_id first
          if (account_id_str) {
            account = await strapi.db.query('api::account.account').findOne({
              where: { account_id: account_id_str },
              populate: ['platform'],
            });

            if (account?.platform) {
              platform = account.platform;
              strapi.log.debug(`Platform determined from account_id="${account_id_str}": ${platform.name} (id=${platform.id})`);
            }
          }

          // Fallback to platform_id if account not found or didn't have platform
          if (!platform && platform_id) {
            platform = await strapi.db.query('api::platform.platform').findOne({
              where: { id: platform_id },
            });
          }

          if (!platform) {
            results.push({
              ok: false,
              reason: 'platform_not_found',
              note: account_id_str 
                ? `Could not determine platform for account_id="${account_id_str}" and no valid platform_id fallback provided.`
                : `Platform with id=${platform_id} not found. Please create it first.`,
              payload: item,
            });
            continue;
          }

          let customer = await strapi.db.query('api::customer.customer').findOne({
            where: {
              platform_user_id: effective_sender_id,
              platform: platform.id,
            },
          });

          if (!customer) {
            customer = await strapi.db.query('api::customer.customer').create({
              data: {
                platform_user_id: effective_sender_id,
                name: customer_name,
                platform: platform.id,
              },
            });
          } else {
            if (name && customer.name !== name) {
              customer = await strapi.db.query('api::customer.customer').update({
                where: { id: customer.id },
                data: { name: name },
              });
            }
          }

          if (account_id_str) {
            if (!account) {
              strapi.log.warn(`Account with account_id="${account_id_str}" not found. Auto-creation is temporarily disabled.`);
            } else if (token && account.token !== token) {
              strapi.log.warn(`Incoming token for account_id="${account_id_str}" differs from stored token. Modification is not permitted.`);
            }
          }

          let conversation = null;

          if (platform_conv_id) {
            const whereClause: any = {
              platform_conv_id,
              platform: platform.id,
            };

            if (conversation_type === 'private' && account) {
              whereClause.account = account.id;
            }

            conversation = await strapi.db.query('api::conversation.conversation').findOne({
              where: whereClause,
              populate: ['account'],
            });
          }

          if (!conversation) {
            conversation = await strapi.db.query('api::conversation.conversation').create({
              data: {
                type: conversation_type,
                platform_conv_id: platform_conv_id || `${platform.id}_${customer.id}_${Date.now()}`,
                title: payload_title || conversation_title_default,
                platform: platform.id,
                account: account?.id || null,
              },
            });
          } else {
            // Update title if provided in payload and different from current
            if (payload_title && conversation.title !== payload_title) {
              conversation = await strapi.db.query('api::conversation.conversation').update({
                where: { id: conversation.id },
                data: { title: payload_title },
              });
              strapi.log.info(`Updated title for conversation ${conversation.id} to "${payload_title}"`);
            }
          }

          let member = await strapi.db.query('api::conversation-member.conversation-member').findOne({
            where: {
              customer: customer.id,
              conversation: conversation.id,
            },
          });

          if (!member) {
            member = await strapi.db.query('api::conversation-member.conversation-member').create({
              data: {
                role_app: 'customer',
                conversation: conversation.id,
                customer: customer.id,
              },
            });
            strapi.log.info(`Added customer ${customer.id} to conversation ${conversation.id}`);
          }

          const final_sender_type = member.role_app || 'customer';

          const datetimeIso = datetime.toISOString();

          const message = await strapi.db.query('api::message.message').create({
            data: {
              conversation: conversation.id,
              sender_type: final_sender_type,
              sender_id: String(effective_sender_id),
              platform_msg_id,
              content,
              datetime: datetimeIso,
              publishedAt: datetimeIso,
              message_status: 'sent',
            },
          });

          strapi.log.info(`Created message ${message.id} in conversation ${conversation.id}`);

          strapi.eventHub.emit('message:new', {
            messageId: message.id,
            conversationId: conversation.id,
            platformId: platform.id,
            customerId: customer.id,
            senderType: final_sender_type,
            content,
            datetime: message.datetime,
            messageStatus: 'sent',
          });


          results.push({
            ok: true,
            action: 'synced',
            data: {
              customerId: customer.id,
              customerName: customer.name,
              conversationId: conversation.id,
              conversationType: conversation.type,
              conversationTitle: conversation.title,
              accountId: conversation.account,
              messageId: message.id,
            },
          });

        } catch (itemError) {
          strapi.log.error('Error processing sync-message item:', itemError);
          results.push({
            ok: false,
            reason: 'processing_error',
            error: itemError.message,
            payload: item,
          });
        }
      }

      return ctx.send({ data: results });
    } catch (err) {
      strapi.log.error('Error in syncMessage:', err);
      return ctx.internalServerError('Failed to sync message');
    }
  },

  async receiveMessageStatus(ctx: any) {
    try {
      const expected = process.env.WEBHOOK_SHARED_SECRET;
      if (expected) {
        const secretHeader = ctx.request.header?.['x-webhook-secret'];
        if (secretHeader !== expected) {
          return ctx.unauthorized('Invalid webhook secret');
        }
      }

      const body = ctx.request.body;
      const items = Array.isArray(body) ? body : [body];
      const results: any[] = [];

      for (const rawItem of items) {
        const item: any = rawItem;

        const message_id_in = item.message_id ?? item.messageId ?? item.id ?? null;

        const platform_msg_id =
          item.platform_msg_id ?? item.platform_message_id ?? item.platformMsgId ?? undefined;
        const sender_id = item.sender_id ?? item.senderId ?? item.from ?? undefined;
        const content = item.content ?? item.message ?? item.text ?? undefined;
        const status = item.status ?? item.message_status ?? item.state ?? undefined;
        const datetime = item.datetime ?? item.sent_at ?? item.time ?? undefined;
        const sender_type = item.sender_type ?? item.type ?? undefined;

        if (message_id_in === null || message_id_in === undefined || String(message_id_in).trim() === '') {
          results.push({
            ok: false,
            reason: 'missing_message_id',
            note: 'This endpoint requires message_id to update an existing message. Creation is disabled.',
            payload: item,
          });
          continue;
        }

        const msgIdNum = Number(message_id_in);
        if (Number.isNaN(msgIdNum)) {
          results.push({
            ok: false,
            reason: 'invalid_message_id',
            note: 'message_id must be a numeric id of an existing message.',
            payload: item,
          });
          continue;
        }

        const messageRecord = await strapi.db.query('api::message.message').findOne({
          where: { id: msgIdNum },
          populate: ['conversation'],
        });

        if (!messageRecord) {
          results.push({
            ok: false,
            reason: 'message_not_found',
            note: `No message with id=${msgIdNum} found.`,
            message_id: msgIdNum,
            payload: item,
          });
          continue;
        }

        const updateData: any = {};
        if (platform_msg_id !== undefined) updateData.platform_msg_id = platform_msg_id;
        if (sender_id !== undefined) updateData.sender_id = sender_id;
        if (status !== undefined) updateData.message_status = status;
        if (datetime !== undefined) {
          updateData.datetime = datetime;
          updateData.publishedAt = datetime;
        }
        if (content !== undefined) updateData.content = content;
        if (sender_type !== undefined) updateData.sender_type = sender_type;

        if (Object.keys(updateData).length === 0) {
          results.push({
            ok: true,
            action: 'noop',
            id: messageRecord.id,
            conversation_id: messageRecord.conversation,
            note: 'No updatable fields provided',
          });
          continue;
        }

        await strapi.db.query('api::message.message').update({
          where: { id: messageRecord.id },
          data: updateData,
        });

          const convId = (messageRecord.conversation && typeof messageRecord.conversation === 'object') 
            ? messageRecord.conversation.id 
            : messageRecord.conversation;

          if (updateData.message_status) {
            strapi.plugin('agent-chat-box')
              .service('websocket')
              .emitMessageStatusUpdate({
                messageId: messageRecord.id,
                conversationId: convId,
                messageStatus: updateData.message_status
              });
          }

        results.push({
          ok: true,
          action: 'updated',
          id: messageRecord.id,
          conversation_id: messageRecord.conversation,
        });
      }

      return ctx.send({ data: results });
    } catch (err) {
      strapi.log.error('Error in webhook.receiveMessageStatus (update-only, message_id mode)', err);
      return ctx.internalServerError('Failed to process webhook callback');
    }
  },

  async getConversation(ctx: any) {
    try {
      const expected = process.env.WEBHOOK_SHARED_SECRET;
      if (expected) {
        const secretHeader = ctx.request.header?.['x-webhook-secret'];
        if (secretHeader !== expected) {
          return ctx.unauthorized('Invalid webhook secret');
        }
      }

      const { id } = ctx.params;

      const conversationId = Number(id);
      if (Number.isNaN(conversationId)) {
        return ctx.badRequest('Invalid conversation ID');
      }

      const conversation = await strapi.db.query('api::conversation.conversation').findOne({
        where: { id: conversationId },
        populate: {
          platform: true,
          account: true,
          conversation_members: {
            populate: ['customer'],
          },
        },
      });

      if (!conversation) {
        return ctx.notFound(`Conversation with id=${conversationId} not found`);
      }

      return ctx.send({
        ok: true,
        data: conversation,
      });
    } catch (err) {
      strapi.log.error('Error in getConversation:', err);
      return ctx.internalServerError('Failed to get conversation');
    }
  },

  async getMessages(ctx: any) {
    try {
      const expected = process.env.WEBHOOK_SHARED_SECRET;
      if (expected) {
        const secretHeader = ctx.request.header?.['x-webhook-secret'];
        if (secretHeader !== expected) {
          return ctx.unauthorized('Invalid webhook secret');
        }
      }

      const { id } = ctx.params;
      const { before } = ctx.query;

      const rawMessId = ctx.query?.mess_id ?? ctx.query?.messId ?? ctx.query?.message_id ?? ctx.query?.messageId ?? null;

      const conversationId = Number(id);
      if (Number.isNaN(conversationId)) {
        return ctx.badRequest('Invalid conversation ID');
      }

      const conversation = await strapi.db.query('api::conversation.conversation').findOne({
        where: { id: conversationId },
      });

      if (!conversation) {
        return ctx.notFound(`Conversation with id=${conversationId} not found`);
      }

      const filters: any = { conversation: conversationId };

      if (before) {
        filters.datetime = { $lt: new Date(before) };
      }

      let messIdNum: number | null = null;
      if (rawMessId !== null && rawMessId !== undefined && String(rawMessId).trim() !== '') {
        const parsed = Number(rawMessId);
        if (!Number.isNaN(parsed)) {
          messIdNum = parsed;
          filters.id = { $gte: messIdNum };
        } else {
          return ctx.badRequest('Invalid mess_id (must be numeric)');
        }
      }

      const hasLimit = Object.prototype.hasOwnProperty.call(ctx.query ?? {}, 'limit');

      const findOptions: any = {
        where: filters,
        orderBy: { datetime: 'desc', id: 'desc' },
      };

      if (hasLimit) {
        const parsed = Number(ctx.query.limit);
        if (Number.isNaN(parsed) || parsed < 0) {
          return ctx.badRequest('Invalid limit');
        }
        findOptions.limit = parsed;
      } else {
        const maxFetchEnv = process.env.MAX_MESSAGES_FETCH;
        if (maxFetchEnv) {
          const cap = Number(maxFetchEnv);
          if (!Number.isNaN(cap) && cap > 0) {
            findOptions.limit = cap;
          }
        }
      }

      const messages = await strapi.db.query('api::message.message').findMany(findOptions);

      const reversed = Array.isArray(messages) ? messages.reverse() : [];

      return ctx.send({
        ok: true,
        data: reversed,
        meta: {
          conversationId,
          count: reversed.length,
          limit: hasLimit ? Number(ctx.query.limit) : (findOptions.limit ?? 'all'),
          mess_id: messIdNum ?? null,
        },
      });
    } catch (err) {
      strapi.log.error('Error in getMessages:', err);
      return ctx.internalServerError('Failed to get messages');
    }
  },

  async createBotReply(ctx: any) {
    try {
      const expected = process.env.WEBHOOK_SHARED_SECRET;
      if (expected) {
        const secretHeader = ctx.request.header?.['x-webhook-secret'];
        if (secretHeader !== expected) {
          return ctx.unauthorized('Invalid webhook secret');
        }
      }

      const body = ctx.request.body;
      const items = Array.isArray(body) ? body : [body];
      const results: any[] = [];

      for (const raw of items) {
        try {
          const item: any = raw || {};

          const rawConversationId = item.conversation_id ?? item.conversationId ?? null;
          const platformConvId = item.platform_conv_id ?? item.platformConvId ?? item.platform_conv ?? null;
          const content = item.content ?? item.message ?? null;

          if ((!rawConversationId && !platformConvId) || !content) {
            results.push({
              ok: false,
              reason: 'missing_required_fields',
              note: 'content is required, and either conversation_id or platform_conv_id must be provided',
              payload: item,
            });
            continue;
          }

          let conversation = null;

          if (rawConversationId) {
            const convIdNum = Number(rawConversationId);
            if (!Number.isNaN(convIdNum)) {
              conversation = await strapi.db.query('api::conversation.conversation').findOne({
                where: { id: convIdNum },
                populate: ['account'],
              });
            }
          }

          if (!conversation && platformConvId) {
            conversation = await strapi.db.query('api::conversation.conversation').findOne({
              where: { platform_conv_id: String(platformConvId) },
              populate: ['account'],
            });
          }

          if (!conversation) {
            results.push({
              ok: false,
              reason: 'conversation_not_found',
              conversation_id: rawConversationId,
              platform_conv_id: platformConvId,
              payload: item,
            });
            continue;
          }

          let datetime: Date;
          if (item.sender_time !== undefined && item.sender_time !== null && String(item.sender_time).trim() !== '') {
            const senderTimeStr = String(item.sender_time).trim();
            const asNumber = Number(senderTimeStr);

            if (!Number.isNaN(asNumber) && /^\d+$/.test(senderTimeStr)) {
              if (senderTimeStr.length >= 13) {
                datetime = new Date(asNumber);
                strapi.log.debug(`Parsed Unix milliseconds: ${senderTimeStr} -> ${datetime.toISOString()}`);
              } else {
                datetime = new Date(asNumber * 1000);
                strapi.log.debug(`Parsed Unix seconds: ${senderTimeStr} -> ${datetime.toISOString()}`);
              }
            } else {
              datetime = new Date(senderTimeStr);
              if (Number.isNaN(datetime.getTime())) {
                strapi.log.warn(`Invalid sender_time format: "${senderTimeStr}", using current time`);
                datetime = new Date();
              } else {
                strapi.log.debug(`Parsed ISO sender_time: ${senderTimeStr} -> ${datetime.toISOString()}`);
              }
            }
          } else {
            datetime = new Date();
          }

          const datetimeIso = datetime.toISOString();

          const incomingSenderType = item.sender_type ?? 'bot';
          const incomingSenderId = item.sender_id ?? item.senderId ?? item.sender ?? null;
          const platformMsgId = item.platform_msg_id ?? item.platformMsgId ?? null;
          const incomingMessageStatus = item.message_status ?? item.status ?? 'sent';

          let senderIdToSave: string | null = null;
          const convAccountId = conversation?.account?.account_id ? String(conversation.account.account_id) : null;

          if (incomingSenderId) {
            if (convAccountId && String(incomingSenderId) === convAccountId) {
              senderIdToSave = convAccountId;
            } else {
              senderIdToSave = String(incomingSenderId);
            }
          } else {
            senderIdToSave = convAccountId;
          }

          // create message record
          const message = await strapi.db.query('api::message.message').create({
            data: {
              conversation: conversation.id,
              sender_type: incomingSenderType,
              sender_id: senderIdToSave,
              platform_msg_id: platformMsgId,
              content,
              datetime: datetimeIso,
              publishedAt: datetimeIso,
              message_status: incomingMessageStatus,
            },
          });

          strapi.log.info(`Created bot reply message ${message.id} in conversation ${conversation.id}`);

          try {
            strapi.eventHub.emit('message:new', {
              messageId: message.id,
              conversationId: conversation.id,
              customerId: null,
              senderType: incomingSenderType,
              content,
              datetime: message.datetime,
              messageStatus: incomingMessageStatus,
            });
          } catch (emitErr) {
            strapi.log.error('Error emitting message:new in createBotReply', emitErr);
          }

          results.push({
            ok: true,
            action: 'created',
            data: {
              conversationId: conversation.id,
              messageId: message.id,
            },
          });
        } catch (itemErr) {
          strapi.log.error('Error processing createBotReply item', itemErr);
          results.push({
            ok: false,
            reason: 'processing_error',
            error: itemErr.message,
            payload: raw,
          });
        }
      }

      return ctx.send({ data: results });
    } catch (err) {
      strapi.log.error('Error in createBotReply:', err);
      return ctx.internalServerError('Failed to create bot reply(s)');
    }
  },

  async getConversationMembers(ctx: any) {
    try {
      const expected = process.env.WEBHOOK_SHARED_SECRET;
      if (expected) {
        const secretHeader = ctx.request.header?.['x-webhook-secret'];
        if (secretHeader !== expected) {
          return ctx.unauthorized('Invalid webhook secret');
        }
      }

      const rawId = ctx.params?.id ?? ctx.query?.conversation_id ?? ctx.request.body?.conversation_id;
      if (!rawId) {
        return ctx.badRequest('conversation id is required (in path param or conversation_id)');
      }

      const convId = Number(rawId);
      if (Number.isNaN(convId)) {
        return ctx.badRequest('Invalid conversation id');
      }

      const conversation = await strapi.db.query('api::conversation.conversation').findOne({
        where: { id: convId },
      });

      if (!conversation) {
        return ctx.notFound(`Conversation with id=${convId} not found`);
      }

      const members = await strapi.db.query('api::conversation-member.conversation-member').findMany({
        where: { conversation: convId },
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
            role: m.customer.role,
            platform: m.customer.platform,
          } : null,
        }))
        : [];

      return ctx.send({
        ok: true,
        data: mapped,
        meta: {
          bot_message: conversation.bot_message
        }
      });
    } catch (err) {
      strapi.log.error('Error in getConversationMembers:', err);
      return ctx.internalServerError('Failed to fetch conversation members');
    }
  },

  async platformLookup(ctx: any) {
    try {
      const expected = process.env.WEBHOOK_SHARED_SECRET;
      if (expected) {
        const secretHeader = ctx.request.header?.['x-webhook-secret'];
        if (secretHeader !== expected) {
          return ctx.unauthorized('Invalid webhook secret');
        }
      }

      const { id, name } = ctx.query;

      if (!id && !name) {
        return ctx.badRequest('At least one query parameter is required: id or name');
      }

      let platform = null;

      if (id) {
        const platformId = Number(id);
        if (Number.isNaN(platformId)) {
          return ctx.badRequest('Invalid id (must be numeric)');
        }
        platform = await strapi.db.query('api::platform.platform').findOne({
          where: { id: platformId },
          select: ['id', 'name'],
        });
      } else if (name) {
        platform = await strapi.db.query('api::platform.platform').findOne({
          where: { name: { $eqi: String(name).trim() } },
          select: ['id', 'name'],
        });
      }

      if (!platform) {
        return ctx.notFound(
          id
            ? `Platform with id=${id} not found`
            : `Platform with name="${name}" not found`
        );
      }

      return ctx.send({
        data: {
          platform_id: platform.id,
          platform_name: platform.name,
        },
      });
    } catch (err) {
      strapi.log.error('Error in platformLookup:', err);
      return ctx.internalServerError('Failed to lookup platform');
    }
  },

});

export default webhook;
