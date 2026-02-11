import type { Core } from '@strapi/strapi';

export default ({ strapi }: { strapi: Core.Strapi }) => ({
    async getDetailedStats(params: { platformId?: number; startDate?: string; endDate?: string }) {
        const { platformId, startDate, endDate } = params;

        // Base where clause for messages (respects global filter)
        const messageWhere: any = {};
        if (platformId) {
            messageWhere.conversation = { platform: platformId };
        }
        if (startDate || endDate) {
            messageWhere.datetime = {};
            if (startDate) messageWhere.datetime.$gte = startDate;
            if (endDate) messageWhere.datetime.$lte = endDate;
        }

        // 1. Global Metrics
        const totalMessages = await strapi.db.query('api::message.message').count({
            where: messageWhere
        });

        const activeMessages = await strapi.db.query('api::message.message').findMany({
            where: messageWhere,
            populate: { conversation: { select: ['id'], populate: { platform: true } } },
            select: ['id', 'sender_id', 'sender_type']
        });

        const activeConvIds = new Set<number>();
        const activeCustomerIds = new Set<string>();
        const platformDistMap: Record<string, { id: number, name: string, count: number }> = {};

        activeMessages.forEach((msg: any) => {
            if (msg.conversation) {
                activeConvIds.add(msg.conversation.id);

                // Platform Dist (based on period)
                const p = msg.conversation.platform;
                if (p) {
                    if (!platformDistMap[p.id]) {
                        platformDistMap[p.id] = { id: p.id, name: p.name, count: 0 };
                    }
                    platformDistMap[p.id].count++;
                }
            }
            if (msg.sender_type === 'customer' && msg.sender_id) {
                activeCustomerIds.add(msg.sender_id);
            }
        });

        const totalConversationsActive = activeConvIds.size;
        const totalCustomersActive = activeCustomerIds.size;

        // Total Global Conversations
        const globalConvWhere: any = {};
        if (platformId) globalConvWhere.platform = platformId;
        const totalConversations = await strapi.db.query('api::conversation.conversation').count({
            where: globalConvWhere
        });

        // Bot Messages in period
        const botMessages = await strapi.db.query('api::message.message').count({
            where: { ...messageWhere, sender_type: 'bot' }
        });

        // 2. Admin Performance (based on period)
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

        // Fetch admin names
        const customers = await strapi.db.query('api::customer.customer').findMany({
            where: { platform_user_id: { $in: uniqueAdminSenderIds } },
            select: ['platform_user_id', 'name']
        });
        const nameMap: Record<string, string> = {};
        customers.forEach((c: any) => { nameMap[c.platform_user_id] = c.name; });

        const adminPerformance = Object.entries(adminPerfMap)
            .map(([sender_id, count]) => ({
                sender_id,
                name: nameMap[sender_id] || sender_id,
                count
            }))
            .sort((a, b) => b.count - a.count);

        // 3. Hourly Activity (Strictly Today UTC+7, Dynamic 24 slots)
        const now = new Date();
        const vnOffset = 7 * 60 * 60 * 1000;
        const nowVN = new Date(now.getTime() + vnOffset);
        const startOfTodayVN = new Date(nowVN.getFullYear(), nowVN.getMonth(), nowVN.getDate());
        const startOfTodayUTC = new Date(startOfTodayVN.getTime() - vnOffset);

        const todayMessages = await strapi.db.query('api::message.message').findMany({
            where: {
                datetime: { $gte: startOfTodayUTC.toISOString(), $lte: now.toISOString() },
                ...(platformId ? { conversation: { platform: platformId } } : {})
            },
            select: ['datetime']
        });

        const totalDuration = now.getTime() - startOfTodayUTC.getTime();
        const duration = Math.max(totalDuration, 24 * 60 * 1000);
        const step = duration / 23;

        const hourlyActivity = [];
        for (let i = 0; i < 24; i++) {
            const slotTimeUTC = startOfTodayUTC.getTime() + (i * step);
            const slotTimeLN = new Date(slotTimeUTC + vnOffset);

            const halfStep = step / 2;
            const windowStart = slotTimeUTC - (i === 0 ? 0 : halfStep);
            const windowEnd = slotTimeUTC + (i === 23 ? 0 : halfStep);

            const count = todayMessages.filter((m: any) => {
                const mt = new Date(m.datetime).getTime();
                return mt >= windowStart && mt < windowEnd;
            }).length;

            hourlyActivity.push({
                hour: i,
                label: `${String(slotTimeLN.getUTCHours()).padStart(2, '0')}:${String(slotTimeLN.getUTCMinutes()).padStart(2, '0')}`,
                count
            });
        }

        return {
            totalMessages,
            totalConversations,
            totalConversationsActive,
            totalCustomersActive,
            botMessages,
            adminPerformance,
            platformDistribution: Object.values(platformDistMap).sort((a, b) => b.count - a.count),
            activityTrend: hourlyActivity
        };
    },

    async getPlatformStats() {
        const platforms = await strapi.db.query('api::platform.platform').findMany();
        const results = await Promise.all(platforms.map(async (p: any) => {
            const count = await strapi.db.query('api::conversation.conversation').count({
                where: { platform: p.id }
            });
            return { platformName: p.name, count: Number(count) };
        }));
        return results;
    },

    async getDailyVolume(params: { platformId?: number; startDate?: string; endDate?: string; days?: number }) {
        const { platformId, startDate, endDate, days = 30 } = params;
        const messageWhere: any = {};
        if (platformId) messageWhere.conversation = { platform: platformId };

        let rangeStart: Date;
        let rangeEnd: Date;

        if (startDate || endDate) {
            messageWhere.datetime = {};
            if (startDate) {
                messageWhere.datetime.$gte = startDate;
                rangeStart = new Date(startDate);
            } else {
                rangeEnd = new Date(endDate!);
                rangeStart = new Date(rangeEnd);
                rangeStart.setDate(rangeStart.getDate() - days);
                messageWhere.datetime.$gte = rangeStart.toISOString();
            }
            if (endDate) {
                messageWhere.datetime.$lte = endDate;
                rangeEnd = new Date(endDate);
            } else {
                rangeEnd = new Date();
                messageWhere.datetime.$lte = rangeEnd.toISOString();
            }
        } else {
            rangeEnd = new Date();
            rangeStart = new Date();
            rangeStart.setDate(rangeStart.getDate() - days);
            rangeStart.setHours(0, 0, 0, 0);
            rangeEnd.setHours(23, 59, 59, 999);
            messageWhere.datetime = { $gte: rangeStart.toISOString(), $lte: rangeEnd.toISOString() };
        }

        rangeStart.setHours(0, 0, 0, 0);
        rangeEnd.setHours(0, 0, 0, 0);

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

        const volume: Array<{ date: string; count: number }> = [];
        const currentDate = new Date(rangeStart);
        while (currentDate <= rangeEnd) {
            const dateStr = currentDate.toISOString().split('T')[0];
            volume.push({ date: dateStr, count: volumeMap[dateStr] || 0 });
            currentDate.setDate(currentDate.getDate() + 1);
        }
        return volume;
    }
});
