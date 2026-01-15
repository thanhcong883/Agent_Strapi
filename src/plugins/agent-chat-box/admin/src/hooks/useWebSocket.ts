import { useEffect, useRef, useState } from 'react';
import { io, Socket } from 'socket.io-client';

interface NewMessageEvent {
  messageId: number;
  conversationId: number;
  customerId: number;
  senderType: string;
  content: string;
  datetime: string;
}

interface UseWebSocketReturn {
  connected: boolean;
  socket: Socket | null;
}

export const useWebSocket = (
  onMessageReceived?: (data: NewMessageEvent) => void
): UseWebSocketReturn => {
  const [connected, setConnected] = useState(false);
  const socketRef = useRef<Socket | null>(null);
  const onMessageReceivedRef = useRef(onMessageReceived);

  useEffect(() => {
    onMessageReceivedRef.current = onMessageReceived;
  }, [onMessageReceived]);

  useEffect(() => {
    const baseUrl = window.location.origin;
    
    console.log('🔌 Connecting to WebSocket...', baseUrl);

    const socket = io(baseUrl, {
      path: '/socket.io',
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      reconnectionAttempts: 5,
    });

    socketRef.current = socket;

    socket.on('connect', () => {
      console.log(' WebSocket connected:', socket.id);
      setConnected(true);
      
      socket.emit('authenticate', {
        userId: 1, 
        username: 'admin',
      });
    });

    socket.on('disconnect', (reason: any) => {
      console.log(' WebSocket disconnected:', reason);
      setConnected(false);
    });

    socket.on('connect_error', (error: any) => {
      console.error(' WebSocket connection error:', error);
    });

    socket.on('message:new', (data: NewMessageEvent) => {
      console.log(' New message received via WebSocket:', data);
      
      if (onMessageReceivedRef.current) {
        onMessageReceivedRef.current(data);
      }
    });

    return () => {
      console.log('🔌 Disconnecting WebSocket...');
      socket.disconnect();
    };
  }, []);

  return {
    connected,
    socket: socketRef.current,
  };
};