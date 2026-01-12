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

    async createMessageAsBot(conversationId, content) {
        const conversation = await strapi.db.query('api::conversation.conversation').findOne({
            where: { id: conversationId },
            populate: ['account', 'platform'],
        });

        if (!conversation) {
            throw new Error('Conversation not found');
        }

        if (!conversation.account) {
            throw new Error('Conversation has no associated account');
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

            const platformName = (conversation.platform?.name || '').toString().toLowerCase();
            let platformIdForWebhook = '';

            if (platformName.includes('telegram')) {
                platformIdForWebhook = '8';
            } else if (platformName.includes('zalo')) {
                platformIdForWebhook = '7';
            } else {
                platformIdForWebhook = String(conversation.platform?.id ?? '');
                strapi.log.warn(
                    `Unknown platform "${conversation.platform?.name}". Using fallback platform_id=${platformIdForWebhook}`
                );
            }

            const messageIdForWebhook = String(message.id);
            const userIdForWebhook = conversation.platform_conv_id ?? '';

            const payload = [
                {
                    type: convType,
                    group_id: groupId,
                    content,
                    platform_id: platformIdForWebhook,
                    message_id: messageIdForWebhook,
                    user_id: userIdForWebhook,
                },
            ];

            const webhookUrl =
                process.env.OUTBOUND_WEBHOOK_URL ||
                'https://agent-dev.data.irsocial.vn/webhook/7843cf43-2a5c-4ef5-9090-24a3d79f5532';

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

        return message;
    },


    async createMessageAsCustomer(customerId: number, conversationId: number, content: string) {
        const hasAccess = await this.isCustomerInConversation(customerId, conversationId);

        if (!hasAccess) {
            throw new Error('Customer is not a member of this conversation');
        }

        const now = new Date();
        const message = await strapi.entityService.create('api::message.message', {
            data: {
                conversation: conversationId,
                sender_type: 'customer',
                content,
                datetime: now,
                publishedAt: now,
            },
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