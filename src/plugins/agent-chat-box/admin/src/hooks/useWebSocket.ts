
import { getGlobalSocket } from '../utils/globalNotifications';

interface UseWebSocketReturn {
  connected: boolean;
  socket: any;
}

export const useWebSocket = (
  onMessageReceived?: (data: any) => void
): UseWebSocketReturn => {
  const socket = getGlobalSocket();
  
  return {
    connected: socket?.connected ?? false,
    socket: socket,
  };
};