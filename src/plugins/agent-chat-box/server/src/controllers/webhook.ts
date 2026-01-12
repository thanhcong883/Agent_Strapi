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
});

export default webhook;
