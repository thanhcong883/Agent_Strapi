import React from 'react';
import { PLUGIN_ID } from './pluginId';
import { Initializer } from './components/Initializer';
import { Message, ChartPie } from '@strapi/icons';
import { initGlobalNotifications } from './utils/globalNotifications';
import QRCodeButton from './components/QRCodeButton';

export default {
  register(app: any) {
    app.addMenuLink({
      to: `plugins/${PLUGIN_ID}/chat`,
      icon: Message,
      intlLabel: {
        id: `${PLUGIN_ID}.chat.name`,
        defaultMessage: 'Chat Box',
      },
      Component: async () => {
        const { App } = await import('./pages/App');
        return App;
      },
    });

    app.addMenuLink({
      to: `plugins/${PLUGIN_ID}/statistics`,
      icon: ChartPie,
      intlLabel: {
        id: `${PLUGIN_ID}.analytics.name`,
        defaultMessage: 'Analytics',
      },
      Component: async () => {
        const { App } = await import('./pages/App');
        return App;
      },
    });
    
    app.registerPlugin({
      id: PLUGIN_ID,
      initializer: Initializer,
      isReady: false,
      name: PLUGIN_ID,
    });

    console.log('🚀 Initializing global notifications for', PLUGIN_ID);
    initGlobalNotifications();
  },

  bootstrap(app: any) {
    const contentManager = app.getPlugin('content-manager');

    const QRCodePanel = () => {
      return {
        title: 'Bot Actions',
        content: React.createElement(QRCodeButton),
      };
    };

    // Register the function (not an object) to resolve the 'description is not a function' error
    contentManager.apis.addEditViewSidePanel([QRCodePanel]);
  },

  async registerTrads(app: any) {
    const { locales } = app;

    const importedTranslations = await Promise.all(
      (locales as string[]).map((locale) => {
        return import(`./translations/${locale}.json`)
          .then(({ default: data }) => {
            return {
              data: data, PLUGIN_ID,
              locale,
            };
          })
          .catch(() => {
            return {
              data: {},
              locale,
            };
          });
      })
    );

    return importedTranslations;
  },
};