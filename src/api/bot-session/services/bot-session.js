'use strict';

/**
 * bot-session service
 */

const { createCoreService } = require('@strapi/strapi').factories;

module.exports = createCoreService('api::bot-session.bot-session');
