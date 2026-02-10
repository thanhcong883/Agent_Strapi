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
        const { platformId, startDate, endDate, days = 30 } = params;

        const messageWhere: any = {};
        if (platformId) {
            messageWhere.conversation = { platform: platformId };
        }

        // Determine the date range
        let rangeStart: Date;
        let rangeEnd: Date;

        if (startDate || endDate) {
            messageWhere.datetime = {};
            if (startDate) {
                messageWhere.datetime.$gte = startDate;
                rangeStart = new Date(startDate);
            } else {
                // If only endDate provided, go back 'days' from endDate
                rangeEnd = new Date(endDate);
                rangeStart = new Date(rangeEnd);
                rangeStart.setDate(rangeStart.getDate() - days);
                messageWhere.datetime.$gte = rangeStart.toISOString();
            }

            if (endDate) {
                messageWhere.datetime.$lte = endDate;
                rangeEnd = new Date(endDate);
            } else {
                // If only startDate provided, use current date as end
                rangeEnd = new Date();
                messageWhere.datetime.$lte = rangeEnd.toISOString();
            }
        } else {
            // No dates provided, use 'days' parameter
            rangeEnd = new Date();
            rangeStart = new Date();
            rangeStart.setDate(rangeStart.getDate() - days);
            rangeStart.setHours(0, 0, 0, 0);
            rangeEnd.setHours(23, 59, 59, 999);
            messageWhere.datetime = {
                $gte: rangeStart.toISOString(),
                $lte: rangeEnd.toISOString()
            };
        }

        // Normalize to start of day
        rangeStart.setHours(0, 0, 0, 0);
        rangeEnd.setHours(0, 0, 0, 0);

        const messages = await strapi.db.query('api::message.message').findMany({
            where: messageWhere,
            select: ['datetime']
        });

        // Count messages by date
        const volumeMap: Record<string, number> = {};
        messages.forEach((m: any) => {
            if (m.datetime) {
                const date = m.datetime.split('T')[0];
                volumeMap[date] = (volumeMap[date] || 0) + 1;
            }
        });

        // Generate all dates in the range and fill with 0 if no data
        const volume: Array<{ date: string; count: number }> = [];
        const currentDate = new Date(rangeStart);

        while (currentDate <= rangeEnd) {
            const dateStr = currentDate.toISOString().split('T')[0];
            volume.push({
                date: dateStr,
                count: volumeMap[dateStr] || 0
            });
            currentDate.setDate(currentDate.getDate() + 1);
        }

        return volume;
    }
});
