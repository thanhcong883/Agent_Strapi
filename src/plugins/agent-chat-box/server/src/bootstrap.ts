import type { Core } from '@strapi/strapi';

const bootstrap = ({ strapi }: { strapi: Core.Strapi }) => {
  const httpServer = strapi.server.httpServer;
  strapi.plugin('agent-chat-box').service('websocket').initialize(httpServer);

  const handleNewMessage = async (data: {
    messageId: number;
    conversationId: number;
    customerId: number;
    senderType: string;
    content: string;
    datetime: string;
    messageStatus?: string;
  }): Promise<void> => {
    strapi.log.info(' Received message:new event, emitting via WebSocket');
    strapi.plugin('agent-chat-box').service('websocket').emitNewMessage(data);
  };

  strapi.eventHub.on('message:new', handleNewMessage);
};

export default bootstrap;