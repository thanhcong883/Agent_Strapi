import type { Core } from '@strapi/strapi';

const webhook = ({ strapi }: { strapi: Core.Strapi }) => ({
  async receiveMessageStatus(ctx: any) {
    try {
      const expected = process.env.WEBHOOK_SHARED_SECRET || '';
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

        const conversation_id_in = item.conversation_id ?? item.conversationId ?? null;
        const platform_msg_id =
          item.platform_msg_id ?? item.platform_message_id ?? item.platformMsgId ?? null;
        const sender_id = item.sender_id ?? item.senderId ?? item.from ?? null;
        const content = item.content ?? item.message ?? item.text ?? null;
        const status = item.status ?? item.message_status ?? item.state ?? undefined;
        const datetime = item.datetime ?? item.sent_at ?? item.time ?? undefined;
        const sender_type = item.sender_type ?? item.type ?? undefined;

        let messageRecord: any = null;

        if (platform_msg_id) {
          const found = await strapi.db.query('api::message.message').findMany({
            where: { platform_msg_id },
            limit: 1,
          });
          if (found && found.length) messageRecord = found[0];
        }

        if (!messageRecord && conversation_id_in && sender_id) {
          const convIdNum = Number(conversation_id_in);
          if (!Number.isNaN(convIdNum)) {
            const found = await strapi.db.query('api::message.message').findMany({
              where: {
                conversation: convIdNum,
                sender_id,
                message_status: 'wait',
              },
              orderBy: { datetime: 'desc' },
              limit: 1,
            });
            if (found && found.length) messageRecord = found[0];
          }
        }

        if (!messageRecord && conversation_id_in && content) {
          const convIdNum = Number(conversation_id_in);
          if (!Number.isNaN(convIdNum)) {
            const found = await strapi.db.query('api::message.message').findMany({
              where: {
                conversation: convIdNum,
                content,
                message_status: 'wait',
              },
              orderBy: { datetime: 'desc' },
              limit: 1,
            });
            if (found && found.length) messageRecord = found[0];
          }
        }

        if (!messageRecord) {
          results.push({
            ok: false,
            reason: 'no_matching_message',
            note: 'No existing message matched. This endpoint only updates existing messages; creation is disabled.',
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

        results.push({
          ok: true,
          action: 'updated',
          id: messageRecord.id,
          conversation_id: messageRecord.conversation,
        });
      }

      return ctx.send({ data: results });
    } catch (err) {
      strapi.log.error('Error in webhook.receiveMessageStatus (update-only)', err);
      return ctx.internalServerError('Failed to process webhook callback');
    }
  },
});

export default webhook;
