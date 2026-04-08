'use strict';

module.exports = {
  register({ strapi }) {
    const cmController = strapi.plugin('content-manager').controllers['collection-types'];
    
    if (cmController && cmController.find) {
      const originalFind = cmController.find;
      cmController.find = async (ctx) => {
        const { model } = ctx.params;
        
        if (model === 'api::conversation.conversation' || model === 'api::conversation-member.conversation-member') {
          const user = ctx.state?.user;
          const isRestricted = user?.roles?.some((r) => Number(r.id) === 5 || r.name === 'Chat Manager');
          
          if (isRestricted) {
            if (!ctx.query) ctx.query = {};
            if (!ctx.query.filters) ctx.query.filters = {};
            
            if (model === 'api::conversation.conversation') {
              const allowedRecords = await strapi.db.query(model).findMany({
                where: { assigned_admin: { id: user.id } },
                select: ['documentId']
              });
              const allowedIds = allowedRecords.map(r => r.documentId).filter(Boolean);
              
              if (allowedIds.length === 0) {
                 return ctx.send({ results: [], pagination: { page: 1, pageSize: 10, pageCount: 0, total: 0 } });
              }
              
              ctx.query.filters.documentId = { $in: allowedIds };
            } else {
              const allowedRecords = await strapi.db.query(model).findMany({
                where: { conversation: { assigned_admin: { id: user.id } } },
                select: ['documentId']
              });
              const allowedIds = allowedRecords.map(r => r.documentId).filter(Boolean);
              
              if (allowedIds.length === 0) {
                 return ctx.send({ results: [], pagination: { page: 1, pageSize: 10, pageCount: 0, total: 0 } });
              }
              // Set conversation_member filter
              ctx.query.filters.documentId = { $in: allowedIds };
            }
          }
        }
        
        await originalFind(ctx);
      };
      
      const originalFindOne = cmController.findOne;
      cmController.findOne = async (ctx) => {
        const { model, id } = ctx.params;
        if (model === 'api::conversation.conversation' || model === 'api::conversation-member.conversation-member') {
          const user = ctx.state?.user;
          const isRestricted = user?.roles?.some((r) => Number(r.id) === 5 || r.name === 'Chat Manager');
          
          if (isRestricted) {
            let check;
            const numericId = Number(id);
            const whereClause = Number.isNaN(numericId) ? { documentId: id } : { id: numericId };
            
            if (model === 'api::conversation.conversation') {
              check = await strapi.db.query(model).findOne({ 
                where: { ...whereClause, assigned_admin: { id: user.id } }
              });
            } else {
              check = await strapi.db.query(model).findOne({
                  where: { ...whereClause },
                  populate: ['conversation']
              });
              if (check) {
                // To safely handle manyToMany on the conversation populate, we do a deeper check
                // because 'populate' doesn't filter the actual conversation, it just loads it.
                const deepCheck = await strapi.db.query('api::conversation.conversation').findOne({
                    where: { id: check.conversation?.id || 0, assigned_admin: { id: user.id } }
                });
                if (!deepCheck) check = null;
              }
            }
            
            if (!check) return ctx.forbidden('Access denied to this record');
          }
        }
        await originalFindOne(ctx);
      };
    }
  },

  bootstrap(/*{ strapi }*/) {},
};
