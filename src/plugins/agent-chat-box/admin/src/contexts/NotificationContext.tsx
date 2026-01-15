import React, { createContext, useContext, useState, useCallback, useRef } from 'react';
import { useWebSocket } from '../hooks/useWebSocket';

interface UnreadCount {
  [conversationId: number]: number;
}

interface LastMessageTime {
  [conversationId: number]: string;
}

interface NotificationContextValue {
  unreadCounts: UnreadCount;
  lastMessageTimes: LastMessageTime;
  connected: boolean;
  currentConversationId: number | null;
  incrementUnread: (conversationId: number) => void;
  markAsRead: (conversationId: number) => void;
  setCurrentConversation: (conversationId: number | null) => void;
  updateLastMessageTime: (conversationId: number, datetime: string) => void;
  getTotalUnread: () => number;
}

const NotificationContext = createContext<NotificationContextValue | null>(null);

export const NotificationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [unreadCounts, setUnreadCounts] = useState<UnreadCount>({});
  const [lastMessageTimes, setLastMessageTimes] = useState<LastMessageTime>({});
  const [currentConversationId, setCurrentConversationId] = useState<number | null>(null);

  const handleNewMessage = useCallback((data: any) => {
    const { conversationId, datetime } = data;
    
    console.log(' New message notification:', conversationId);
    console.log('Current viewing:', currentConversationId);
    
    setUnreadCounts(prev => {
      if (conversationId === currentConversationId) {
        return prev;
      }
      
      return {
        ...prev,
        [conversationId]: (prev[conversationId] || 0) + 1,
      };
    });
    
    setLastMessageTimes(prev => ({
      ...prev,
      [conversationId]: datetime,
    }));
  }, [currentConversationId]);

  const { connected } = useWebSocket(handleNewMessage);

  const incrementUnread = useCallback((conversationId: number) => {
    setUnreadCounts(prev => ({
      ...prev,
      [conversationId]: (prev[conversationId] || 0) + 1,
    }));
  }, []);

  const markAsRead = useCallback((conversationId: number) => {
    console.log(' Marking conversation as read:', conversationId);
    setUnreadCounts(prev => {
      const next = { ...prev };
      delete next[conversationId];
      return next;
    });
  }, []);

  const setCurrentConversation = useCallback((conversationId: number | null) => {
    console.log(' Setting current conversation:', conversationId);
    setCurrentConversationId(conversationId);
  }, []);

  const updateLastMessageTime = useCallback((conversationId: number, datetime: string) => {
    setLastMessageTimes(prev => ({
      ...prev,
      [conversationId]: datetime,
    }));
  }, []);

  const getTotalUnread = useCallback(() => {
    return Object.values(unreadCounts).reduce((sum, count) => sum + count, 0);
  }, [unreadCounts]);

  return (
    <NotificationContext.Provider
      value={{
        unreadCounts,
        lastMessageTimes,
        connected,
        currentConversationId,
        incrementUnread,
        markAsRead,
        setCurrentConversation,
        updateLastMessageTime,
        getTotalUnread,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
};

export const useNotifications = () => {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotifications must be used within NotificationProvider');
  }
  return context;
};