import type { Core } from '@strapi/strapi';

export default ({ strapi }: { strapi: Core.Strapi }) => ({
    async getDetailedStats(params: { platformId?: number; startDate?: string; endDate?: string }) {
        const { platformId, startDate, endDate } = params;

        // Base where clause for messages
        const messageWhere: any = {};
        if (platformId) {
            messageWhere.conversation = { platform: platformId };
        }
        if (startDate || endDate) {
            messageWhere.datetime = {};
            if (startDate) messageWhere.datetime.$gte = startDate;
            if (endDate) messageWhere.datetime.$lte = endDate;
        }

        // 1. Total Messages
        const totalMessages = await strapi.db.query('api::message.message').count({
            where: messageWhere
        });

        // 2. Identify Active Conversations and Customers in this period
        const activeMessages = await strapi.db.query('api::message.message').findMany({
            where: messageWhere,
            populate: { conversation: { select: ['id'] } },
            select: ['id', 'sender_id', 'sender_type']
        });

        const activeConvIds = new Set<number>();
        const activeCustomerIds = new Set<string>();

        activeMessages.forEach((msg: any) => {
            if (msg.conversation) {
                activeConvIds.add(msg.conversation.id);
            }
            // Count as active customer if sender_type is 'customer'
            if (msg.sender_type === 'customer' && msg.sender_id) {
                activeCustomerIds.add(msg.sender_id);
            }
        });

        const totalConversationsActive = activeConvIds.size;
        const totalCustomersActive = activeCustomerIds.size;

        // 3. Global Total Conversations (filtered by platform if provided)
        const globalConvWhere: any = {};
        if (platformId) globalConvWhere.platform = platformId;

        const totalConversations = await strapi.db.query('api::conversation.conversation').count({
            where: globalConvWhere
        });

        // 4. Bot Messages
        const botMessages = await strapi.db.query('api::message.message').count({
            where: {
                ...messageWhere,
                sender_type: 'bot'
            }
        });

        // 5. Admin Performance
        const adminMessages = activeMessages.filter((msg: any) => msg.sender_type === 'admin');
        const adminPerfMap: Record<string, number> = {};
        const uniqueAdminSenderIds: string[] = [];

        adminMessages.forEach((msg: any) => {
            const sid = msg.sender_id || 'unknown';
            if (sid !== 'unknown' && !uniqueAdminSenderIds.includes(sid)) {
                uniqueAdminSenderIds.push(sid);
            }
            adminPerfMap[sid] = (adminPerfMap[sid] || 0) + 1;
        });

        // Fetch names for these sender_ids from the customer table
        const customerWhere: any = {
            platform_user_id: { $in: uniqueAdminSenderIds }
        };
        if (platformId) {
            customerWhere.platform = platformId;
        }

        const customers = await strapi.db.query('api::customer.customer').findMany({
            where: customerWhere,
            select: ['platform_user_id', 'name']
        });

        const nameMap: Record<string, string> = {};
        customers.forEach((c: any) => {
            nameMap[c.platform_user_id] = c.name;
        });

        // Sort by count descending and include name
        const adminPerformance = Object.entries(adminPerfMap)
            .map(([sender_id, count]) => ({
                sender_id,
                name: nameMap[sender_id] || sender_id,
                count
            }))
            .sort((a, b) => b.count - a.count);

        return {
            totalMessages,
            totalConversations,
            totalConversationsActive,
            totalCustomersActive,
            botMessages,
            adminPerformance
        };
    },

    async getPlatformStats() {
        const platforms = await strapi.db.query('api::platform.platform').findMany();

        const results = await Promise.all(platforms.map(async (p: any) => {
            const count = await strapi.db.query('api::conversation.conversation').count({
                where: { platform: p.id }
            });
            return {
                platformName: p.name,
                count: Number(count)
            };
        }));

        return results;
    },

    async getDailyVolume(params: { platformId?: number; startDate?: string; endDate?: string; days?: number }) {
        const { platformId, startDate, endDate, days = 7 } = params;

        const messageWhere: any = {};
        if (platformId) {
            messageWhere.conversation = { platform: platformId };
        }

        if (startDate || endDate) {
            messageWhere.datetime = {};
            if (startDate) messageWhere.datetime.$gte = startDate;
            if (endDate) messageWhere.datetime.$lte = endDate;
        } else {
            const start = new Date();
            start.setDate(start.getDate() - days);
            start.setHours(0, 0, 0, 0);
            messageWhere.datetime = { $gte: start.toISOString() };
        }

        const messages = await strapi.db.query('api::message.message').findMany({
            where: messageWhere,
            select: ['datetime']
        });

        const volumeMap: Record<string, number> = {};
        messages.forEach((m: any) => {
            if (m.datetime) {
                const date = m.datetime.split('T')[0];
                volumeMap[date] = (volumeMap[date] || 0) + 1;
            }
        });

        // Fill in missing dates if needed? User might prefer just the existing ones.
        // For now, let's keep it consistent with what they saw.
        const volume = Object.entries(volumeMap)
            .map(([date, count]) => ({ date, count }))
            .sort((a, b) => a.date.localeCompare(b.date));

        return volume;
    }
});
