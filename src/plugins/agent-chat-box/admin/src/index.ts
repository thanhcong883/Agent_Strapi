import { PLUGIN_ID } from './pluginId';
import { Initializer } from './components/Initializer';
import { Message, ChartPie } from '@strapi/icons';
import { initGlobalNotifications } from './utils/globalNotifications';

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

    /*
    // Add Dashboard Widget (Strapi 5.13+ API)
    console.log('🚀 agent-chat-box: Registering dashboard widget via app.widgets.register...');

    if (app.widgets && app.widgets.register) {
      try {
        app.widgets.register({
          id: `${PLUGIN_ID}-statistics`,
          pluginId: PLUGIN_ID,
          icon: ChartPie,
          title: {
            id: `${PLUGIN_ID}.widget.title`,
            defaultMessage: 'Thống kê Chat Box',
          },
          component: async () => {
            const component = await import('./components/StatisticsDashboard');
            return component.default;
          },
        });
        console.log(' agent-chat-box: Dashboard widget registered successfully!');
      } catch (err) {
        console.error(' agent-chat-box: Error during widgets.register:', err);
      }
    } else {
      console.warn(' agent-chat-box: app.widgets.register not found.');
    }
    */

    console.log('🚀 Initializing global notifications for', PLUGIN_ID);
    initGlobalNotifications();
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