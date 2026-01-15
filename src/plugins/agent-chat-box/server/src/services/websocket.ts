
import type { Core } from '@strapi/strapi';
import { Server as SocketIOServer } from 'socket.io';

let io: SocketIOServer | null = null;

const websocket = ({ strapi }: { strapi: Core.Strapi }) => ({

  initialize(httpServer: any) {
    if (io) {
      strapi.log.info('WebSocket already initialized');
      return io;
    }

    io = new SocketIOServer(httpServer, {
      cors: {
        origin: process.env.ADMIN_URL || 'http://localhost:1337',
        methods: ['GET', 'POST'],
        credentials: true,
      },
      path: '/socket.io',
    });

    io.on('connection', (socket) => {
      strapi.log.info(` WebSocket client connected: ${socket.id}`);

      socket.on('authenticate', (data) => {
        const { userId, username } = data || {};
        strapi.log.info(` Client authenticated: ${username} (${userId})`);
        
        if (userId) {
          socket.join(`user_${userId}`);
        }
      });

      socket.on('disconnect', () => {
        strapi.log.info(` WebSocket client disconnected: ${socket.id}`);
      });
    });

    strapi.log.info(' WebSocket server initialized');
    return io;
  },


  getIO(): SocketIOServer | null {
    return io;
  },


  emitNewMessage(data: {
    messageId: number;
    conversationId: number;
    customerId: number;
    senderType: string;
    content: string;
    datetime: string;
  }) {
    if (!io) {
      strapi.log.warn(' WebSocket not initialized, cannot emit event');
      return;
    }

    strapi.log.info(` Emitting new message notification: conversation ${data.conversationId}`);
    
    io.emit('message:new', data);
  },


  emitConversationUpdate(conversationId: number) {
    if (!io) return;
    
    io.emit('conversation:updated', { conversationId });
  },
});

export default websocket;