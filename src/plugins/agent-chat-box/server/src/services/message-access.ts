import type { Core } from '@strapi/strapi';

export default ({ strapi }) => ({
    async isCustomerInConversation(customerId: number, conversationId: number): Promise<boolean> {
        const memberships = await strapi.entityService.findMany(
            'api::conversation-member.conversation-member',
            {
                filters: {
                    customer: customerId,
                    conversation: conversationId,
                },
                limit: 1,
            }
        );

        return memberships && memberships.length > 0;
    },

    async getCustomerConversationIds(customerId: number): Promise<number[]> {
        const memberships = await strapi.entityService.findMany(
            'api::conversation-member.conversation-member',
            {
                filters: {
                    customer: customerId,
                },
                populate: ['conversation'],
            }
        );

        return memberships.map((m: any) => m.conversation.id);
    },

    async createMessageAsBot(conversationId: number, content: string, overrideAccountId?: number) {
        const strapi = (this as any).strapi as Core.Strapi;

        // Fetch conversation including account and platform
        const conversation = await strapi.db.query('api::conversation.conversation').findOne({
            where: { id: conversationId },
            populate: ['account', 'platform'],
        });

        if (!conversation) {
            throw new Error(`Conversation with id ${conversationId} not found`);
        }

        let account = conversation.account;

        // If an override accountId is provided, fetch that account instead
        if (overrideAccountId) {
            const overrideAccount = await strapi.db.query('api::account.account').findOne({
                where: { id: overrideAccountId }
            });
            if (overrideAccount) {
                account = overrideAccount;
            } else {
                strapi.log.warn(`Override accountId ${overrideAccountId} not found, falling back to conversation default`);
            }
        }

        if (!account || !account.account_id) {
            throw new Error(`No bot account associated with conversation ${conversationId}`);
        }

        const accountId = conversation.account.account_id || String(conversation.account.id);
        console.log(accountId)

        const nowIso = new Date().toISOString();

        const message = await strapi.db.query('api::message.message').create({
            data: {
                conversation: conversationId,
                sender_type: 'bot',
                sender_id: accountId,
                content,
                datetime: nowIso,
                publishedAt: nowIso,
                message_status: 'wait',
            },
        });

        try {
            const convType = conversation.type || 'private';
            const groupId = convType === 'private' ? '' : (conversation.platform_conv_id || '');

            const platformIdForWebhook = String(conversation.platform?.id ?? '');

            if (!platformIdForWebhook) {
                strapi.log.warn(`Conversation ${conversationId} has no associated platform. Outbound ID will be empty.`);
            }

            const messageIdForWebhook = String(message.id);
            const userIdForWebhook = conversation.platform_conv_id ?? '';

            const payload = [
                {
                    type: convType,
                    group_id: groupId,
                    content,
                    platform_id: platformIdForWebhook,
                    platform_name: conversation.platform?.name || '',
                    message_id: messageIdForWebhook,
                    user_id: userIdForWebhook,
                    account_id: account.account_id || '',
                    token: account.token || '',
                },
            ];

            const webhookUrl = process.env.OUTBOUND_WEBHOOK_URL;

            strapi.log.info(`Sending outbound webhook for conversation ${conversationId}: ${JSON.stringify(payload)}`);

            const resp = await fetch(webhookUrl, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload),
            });

            if (!resp.ok) {
                const text = await resp.text().catch(() => '');
                strapi.log.warn(`Outbound webhook returned ${resp.status}: ${text}`);
            } else {
                strapi.log.info(`Outbound webhook succeeded for conversation ${conversationId}`);
            }
        } catch (err) {
            strapi.log.error('Failed to send outbound webhook in createMessageAsBot:', err);
        }

        strapi.eventHub.emit('message:new', {
            messageId: message.id,
            conversationId: Number(conversationId),
            platformId: conversation.platform?.id,
            customerId: null,
            senderId: accountId,
            senderType: 'bot',
            content,
            datetime: message.datetime,
            messageStatus: 'wait',
        });

        return message;
    },

    async getAccountConversations(accountId: number, platformId?: number) {
        const filters: any = {
            account: accountId,
        };

        if (platformId) {
            filters.platform = platformId;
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

        return conversations;
    },

    async getConversationMessages(conversationId: number) {
        const messages = await strapi.entityService.findMany('api::message.message', {
            filters: {
                conversation: conversationId,
            },
            sort: { datetime: 'asc' },
        });

        return messages;
    },
});