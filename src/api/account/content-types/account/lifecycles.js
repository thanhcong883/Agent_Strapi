'use strict';

const axios = require('axios');
const { errors } = require('@strapi/utils');
const { ApplicationError, ValidationError } = errors;

module.exports = {
  async beforeCreate(event) {
    const { data } = event.params;

    if (!data.account_id) {
      throw new ValidationError('account_id is required');
    }

    if (!data.platform) {
      throw new ValidationError('Platform is required');
    }

    let platformId = data.platform;
    if (typeof platformId === 'object' && platformId.connect && platformId.connect.length > 0) {
      const first = platformId.connect[0];
      platformId = typeof first === 'object' ? first.id : first;
    }

    if (!platformId) {
       throw new ValidationError('Platform is required');
    }

    const platform = await strapi.entityService.findOne('api::platform.platform', platformId);
    if (!platform) {
      throw new ValidationError('Selected platform does not exist');
    }

    const platformName = platform.name.toLowerCase();
    if (platformName === 'telegram' && !data.token) {
      throw new ValidationError('Token is required for Telegram platform');
    }

    // Call external API BEFORE creating in Strapi
    await syncBotToExternalApi({
      account_id: data.account_id,
      platform: { name: platformName },
      token: data.token
    }, 'create', true);
  },

  async beforeUpdate() {
    throw new ApplicationError('Modifying account records is not permitted. Please delete and re-create.');
  },

  async beforeDelete(event) {
    const { where } = event.params;
    // Find records to be deleted to get their account_id
    const accounts = await strapi.db.query('api::account.account').findMany({ where });
    
    for (const account of accounts) {
      // Call external API BEFORE deleting from Strapi
      await syncBotToExternalApi(account, 'delete', true);
    }
  },
};

async function syncBotToExternalApi(account, action, shouldThrow = false) {
  try {
    const webhookUrl = process.env.OUTBOUND_WEBHOOK_URL;

    if (!webhookUrl) {
      strapi.log.warn('OUTBOUND_WEBHOOK_URL not set. Skipping sync.');
      return;
    }

    // Use /bots endpoint as specified by user
    const botUrl = `${webhookUrl.replace(/\/$/, '')}/bots`;

    const headers = {
      'Content-Type': 'application/json',
    };

    const outboundSecret = process.env.OUTBOUND_WEBHOOK_SECRET;
    if (outboundSecret) {
      headers['Authorization'] = `Bearer ${outboundSecret}`;
    }

    if (action === 'delete') {
      const botId = account.account_id;
      if (!botId) {
          strapi.log.warn(`Account ${account.id} has no account_id (botId). Skipping delete sync.`);
          return;
      }
      const deleteUrl = `${botUrl}/${botId}`;
      strapi.log.info(`Deleting bot at ${deleteUrl}`);
      try {
          const response = await axios.delete(deleteUrl, { headers });
          if (response.status >= 200 && response.status < 300) {
            strapi.log.info(`Bot deleted successfully: ${botId}`);
          } else {
            const msg = `Bot delete returned status ${response.status}: ${JSON.stringify(response.data)}`;
            strapi.log.warn(msg);
            if (shouldThrow) throw new ApplicationError(msg);
          }
      } catch (err) {
          const msg = `Failed to delete bot from external API: ${err.message}`;
          strapi.log.error(msg);
          if (shouldThrow) throw new ApplicationError(msg);
      }
      return;
    }

    // For create, we might already have the data in 'account' object
    let fullAccount = account;
    if (!fullAccount.platform || !fullAccount.platform.name) {
        fullAccount = await strapi.entityService.findOne('api::account.account', account.id, {
          populate: ['platform'],
        });
    }

    if (!fullAccount || !fullAccount.platform) {
      strapi.log.warn(`Account ${account.id} has no platform. Skipping sync.`);
      return;
    }

    const payload = {
      botId: fullAccount.account_id,
      options: {
        platform: fullAccount.platform.name.toLowerCase(),
        token: fullAccount.token,
      },
    };

    strapi.log.info(`Syncing bot to ${botUrl} (action: ${action}): ${JSON.stringify(payload)}`);

    try {
        const response = await axios.post(botUrl, payload, { headers });

        if (response.status >= 200 && response.status < 300) {
          strapi.log.info(`Bot synced successfully: ${fullAccount.account_id}`);
        } else {
          const msg = `Bot sync returned status ${response.status}: ${JSON.stringify(response.data)}`;
          strapi.log.warn(msg);
          if (shouldThrow) throw new ApplicationError(msg);
        }
    } catch (err) {
        const msg = `Failed to sync bot to external API: ${err.message}`;
        strapi.log.error(msg);
        if (shouldThrow) throw new ApplicationError(msg);
    }
  } catch (error) {
    if (error instanceof ApplicationError || error instanceof ValidationError) {
        throw error;
    }
    strapi.log.error(`Unexpected error in syncBotToExternalApi: ${error.message}`);
    if (shouldThrow) throw new ApplicationError(error.message);
  }
}
