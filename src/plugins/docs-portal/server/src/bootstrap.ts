import type { Core } from '@strapi/strapi';

const bootstrap = async ({ strapi }: { strapi: Core.Strapi }) => {
  // bootstrap phase
  try {
    const publicRole = await strapi.db.query('plugin::users-permissions.role').findOne({
      where: { type: 'public' },
    });

    if (publicRole) {
      const permissionsToEnable = [
        'api::category.category.find',
        'api::category.category.findOne',
        'api::article.article.find',
        'api::article.article.findOne',
      ];

      // Find existing permissions for the public role
      const existingPermissions = await strapi.db.query('plugin::users-permissions.permission').findMany({
        where: {
          role: publicRole.id,
          action: { $in: permissionsToEnable },
        },
      });

      const existingActions = existingPermissions.map((p: any) => p.action);
      const actionsToAdd = permissionsToEnable.filter(
        (action) => !existingActions.includes(action)
      );

      if (actionsToAdd.length > 0) {
        await Promise.all(
          actionsToAdd.map((action) =>
            strapi.db.query('plugin::users-permissions.permission').create({
              data: {
                action,
                role: publicRole.id,
              },
            })
          )
        );
        strapi.log.info(
          `[Docs Portal] Enabled public permissions for: ${actionsToAdd.join(', ')}`
        );
      }
    }
  } catch (error) {
    strapi.log.error('[Docs Portal] Failed to set permissions:', error);
  }
};

export default bootstrap;
