import type { Core } from '@strapi/strapi';

export default ({ strapi }: { strapi: Core.Strapi }) => ({
    async getStats(ctx) {
        try {
            const { platformId, startDate, endDate } = ctx.query;

            // Date Range Validation
            let start = startDate ? new Date(startDate as string) : null;
            let end = endDate ? new Date(endDate as string) : null;

            if (start && end) {
                // Set start to beginning of day, end to end of day to be inclusive
                start.setHours(0, 0, 0, 0);
                end.setHours(23, 59, 59, 999);

                const diffTime = Math.abs(end.getTime() - start.getTime());
                const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                if (diffDays > 32) { // 32 to allow a full month buffer
                    return ctx.badRequest('Khoảng thời gian không được vượt quá 31 ngày (1 tháng).');
                }
            } else if (!start && !end) {
                // Default to last 30 days if no range provided
                end = new Date();
                end.setHours(23, 59, 59, 999);
                start = new Date();
                start.setDate(end.getDate() - 30);
                start.setHours(0, 0, 0, 0);
            } else if (start && !end) {
                end = new Date(start);
                end.setHours(23, 59, 59, 999);
            } else if (!start && end) {
                end.setHours(23, 59, 59, 999);
            }

            const stats = await strapi
                .plugin('agent-chat-box')
                .service('statistics')
                .getDetailedStats({
                    platformId: platformId ? Number(platformId) : undefined,
                    startDate: start?.toISOString(),
                    endDate: end?.toISOString(),
                });

            return ctx.send({
                data: stats
            });
        } catch (error) {
            strapi.log.error('Error fetching statistics:', error);
            return ctx.internalServerError('Failed to fetch statistics');
        }
    },

    async getDailyVolume(ctx) {
        try {
            const { days, platformId, startDate, endDate } = ctx.query;

            let startStr: string | undefined = undefined;
            let endStr: string | undefined = undefined;

            if (startDate || endDate) {
                const s = startDate ? new Date(startDate as string) : new Date();
                const e = endDate ? new Date(endDate as string) : new Date();
                if (!startDate) s.setDate(e.getDate() - 30);

                s.setHours(0, 0, 0, 0);
                e.setHours(23, 59, 59, 999);

                startStr = s.toISOString();
                endStr = e.toISOString();
            }

            const volume = await strapi
                .plugin('agent-chat-box')
                .service('statistics')
                .getDailyVolume({
                    days: days ? Number(days) : undefined,
                    platformId: platformId ? Number(platformId) : undefined,
                    startDate: startStr,
                    endDate: endStr,
                });

            return ctx.send({ data: volume });
        } catch (error) {
            strapi.log.error('Error fetching daily volume:', error);
            return ctx.internalServerError('Failed to fetch daily volume');
        }
    }
});
