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

    async createMessageAsBot(conversationId: number, content: string) {

        // Fetch conversation including account and platform
        const conversation = await strapi.db.query('api::conversation.conversation').findOne({
            where: { id: conversationId },
            populate: ['account', 'platform'],
        });

        if (!conversation) {
            throw new Error(`Conversation with id ${conversationId} not found`);
        }

        const account = conversation.account;

        if (!account || !account.account_id) {
            throw new Error(`No bot account associated with conversation ${conversationId}`);
        }

        const accountId = account.account_id || String(account.id);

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
            const isPrivate = convType === 'private';
            
            // Map IDs based on type
            const userId = isPrivate ? (conversation.platform_conv_id || '') : '';
            const groupId = !isPrivate ? (conversation.platform_conv_id || '') : '';

            const payload = {
                content,
                user_id: userId,
                group_id: groupId,
                type: convType,
                message_id: String(message.id),
            };

            const baseUrl = (process.env.OUTBOUND_WEBHOOK_URL || '').replace(/\/$/, '');
            const botId = account.account_id;
            const targetUrl = `${baseUrl}/bots/${botId}/send`;

            strapi.log.info(`Sending outbound message to ${targetUrl}: ${JSON.stringify(payload)}`);

            const outboundSecret = process.env.OUTBOUND_WEBHOOK_SECRET;
            const headers: Record<string, string> = { 'Content-Type': 'application/json' };
            if (outboundSecret) {
                headers['Authorization'] = `Bearer ${outboundSecret}`;
            }

            const resp = await fetch(targetUrl, {
                method: 'POST',
                headers,
                body: JSON.stringify(payload),
            });

            if (!resp.ok) {
                const text = await resp.text().catch(() => '');
                strapi.log.warn(`Outbound API returned ${resp.status}: ${text}`);
            } else {
                strapi.log.info(`Outbound message sent successfully to ${botId}`);
            }
        } catch (err) {
            strapi.log.error('Failed to send outbound message in createMessageAsBot:', err);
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