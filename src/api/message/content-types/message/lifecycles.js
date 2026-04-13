
module.exports = {
  async afterCreate(event) {
    const { result } = event;

    // 1. Only act if it's a bot message waiting to be sent
    if (result.sender_type !== 'bot' || result.message_status !== 'wait') {
      return;
    }

    // 2. Detect the context (Source of the creation)
    const ctx = strapi.requestContext.get();
    const url = ctx ? ctx.request.url : '';
    
    // Check if this request came from the Strapi Content Manager (Admin UI)
    const isContentManager = url.includes('/content-manager/');
    const isPlugin = url.includes('/agent-chat-box/');

    // Log the detection for debugging
    strapi.log.info(`[Message Lifecycle] New bot message ${result.id} detected. URL: ${url}`);

    if (isPlugin) {
      strapi.log.info(`[Message Lifecycle] Creation detected from Chat Plugin. Skipping duplicate outbound call.`);
      return;
    }

    if (!isContentManager) {
      strapi.log.info(`[Message Lifecycle] Creation detected from unknown context (URL: ${url}). Skipping outbound call to stay safe.`);
      return;
    }

    strapi.log.info(`[Message Lifecycle] Creation detected from Admin UI. Triggering outbound API call...`);

    try {
      // 3. Fetch detailed data (conversation, account, platform)
      const message = await strapi.db.query('api::message.message').findOne({
        where: { id: result.id },
        populate: {
          conversation: {
            populate: ['account', 'platform']
          }
        }
      });

      if (!message || !message.conversation) {
        strapi.log.warn(`[Message Lifecycle] Could not fetch conversation details for message ${result.id}`);
        return;
      }

      const conversation = message.conversation;
      const account = conversation.account;

      if (!account || !account.account_id) {
        strapi.log.warn(`[Message Lifecycle] No bot account associated with conversation ${conversation.id}`);
        return;
      }

      // 4. Construct Payload
      const convType = conversation.type || 'private';
      const isPrivate = convType === 'private';
      const userId = isPrivate ? (conversation.platform_conv_id || '') : '';
      const groupId = !isPrivate ? (conversation.platform_conv_id || '') : '';

      const payload = {
        content: message.content,
        user_id: userId,
        group_id: groupId,
        type: convType,
        message_id: String(message.id),
      };

      // 5. Send Outbound Webhook
      const baseUrl = (process.env.OUTBOUND_WEBHOOK_URL).replace(/\/$/, '');
      const botId = account.account_id;
      const targetUrl = `${baseUrl}/bots/${botId}/send`;
      const outboundSecret = process.env.OUTBOUND_WEBHOOK_SECRET;

      const headers = { 'Content-Type': 'application/json' };
      if (outboundSecret) {
        headers['Authorization'] = `Bearer ${outboundSecret}`;
      }

      strapi.log.info(`[Message Lifecycle] Sending outbound message to ${targetUrl}`);

      const resp = await fetch(targetUrl, {
        method: 'POST',
        headers,
        body: JSON.stringify(payload),
      });

      if (!resp.ok) {
        const text = await resp.text().catch(() => '');
        strapi.log.warn(`[Message Lifecycle] Outbound API returned ${resp.status}: ${text}`);
      } else {
        strapi.log.info(`[Message Lifecycle] Outbound message sent successfully for message ${message.id}`);
      }
    } catch (err) {
      strapi.log.error('[Message Lifecycle] Failed to lead/send outbound message:', err);
    }
  },
};
