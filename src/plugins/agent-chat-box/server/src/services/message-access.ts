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
        const conversation = await strapi.entityService.findOne(
            'api::conversation.conversation',
            conversationId,
            {
                populate: ['account', 'platform'],
            }
        );

        if (!conversation) {
            throw new Error('Conversation not found');
        }

        if (!conversation.account) {
            throw new Error('Conversation has no associated account');
        }

        const senderId = conversation.account.account_id || String(conversation.account.id);

        const now = new Date();
        const message = await strapi.entityService.create('api::message.message', {
            data: {
                conversation: conversationId,
                sender_type: 'bot',
                // sender_id: senderId,
                content,
                datetime: now,
                publishedAt: now,
            },
        });

        try {
            await strapi.entityService.update('api::conversation.conversation', conversationId, {
                data: {
                    updatedAt: now,
                },
            });
        } catch (err) {
            strapi.log.warn('Failed to update conversation timestamp', err);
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
                // sender_id: String(customerId),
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