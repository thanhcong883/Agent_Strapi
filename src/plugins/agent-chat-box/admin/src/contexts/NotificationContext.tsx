import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { getGlobalSocket } from '../utils/globalNotifications';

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

const STORAGE_KEY_UNREAD = 'agent-chat-box:unread-counts';
const STORAGE_KEY_LAST_MSG = 'agent-chat-box:last-message-times';

export const NotificationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [unreadCounts, setUnreadCounts] = useState<UnreadCount>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_UNREAD);
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const [lastMessageTimes, setLastMessageTimes] = useState<LastMessageTime>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_LAST_MSG);
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const [currentConversationId, setCurrentConversationId] = useState<number | null>(() => {
    try {
      const saved = localStorage.getItem('agent-chat-box:current-conversation');
      return saved ? Number(saved) : null;
    } catch {
      return null;
    }
  });

  const [connected, setConnected] = useState(false);

  // Check global socket connection status
  useEffect(() => {
    const socket = getGlobalSocket();
    if (socket) {
      setConnected(socket.connected);

      const onConnect = () => {
        console.log('📡 Context: Socket connected');
        setConnected(true);
      };
      const onDisconnect = () => {
        console.log('📡 Context: Socket disconnected');
        setConnected(false);
      };

      socket.on('connect', onConnect);
      socket.on('disconnect', onDisconnect);

      return () => {
        socket.off('connect', onConnect);
        socket.off('disconnect', onDisconnect);
      };
    }
  }, []);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY_UNREAD, JSON.stringify(unreadCounts));
    
    window.dispatchEvent(new CustomEvent('agent-chat-box:unread-changed', { detail: unreadCounts }));
    
    console.log(' Context: Unread counts updated:', unreadCounts);
  }, [unreadCounts]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY_LAST_MSG, JSON.stringify(lastMessageTimes));
  }, [lastMessageTimes]);

  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY_UNREAD && e.newValue) {
        try {
          const newCounts = JSON.parse(e.newValue);
          console.log(' Context: Storage update:', newCounts);
          setUnreadCounts(newCounts);
        } catch {}
      }
      if (e.key === STORAGE_KEY_LAST_MSG && e.newValue) {
        try {
          setLastMessageTimes(JSON.parse(e.newValue));
        } catch {}
      }
    };

    const handleCustomEvent = (e: any) => {
      const newCounts = e.detail ?? {};
      console.log(' Context: Custom event update:', newCounts);
      setUnreadCounts(newCounts);
    };

    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('agent-chat-box:unread-changed', handleCustomEvent);
    
    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('agent-chat-box:unread-changed', handleCustomEvent);
    };
  }, []);

  const incrementUnread = useCallback((conversationId: number) => {
    setUnreadCounts(prev => ({
      ...prev,
      [conversationId]: (prev[conversationId] || 0) + 1,
    }));
  }, []);

  const markAsRead = useCallback((conversationId: number) => {
    console.log('✓ Context: Marking conversation as read:', conversationId);
    setUnreadCounts(prev => {
      const next = { ...prev };
      delete next[conversationId];
      return next;
    });
  }, []);

  const setCurrentConversation = useCallback(async (conversationId: number | null) => {
    console.log(' Context: Setting current conversation:', conversationId);
    setCurrentConversationId(conversationId);

    try {
      if (conversationId === null) {
        localStorage.removeItem('agent-chat-box:current-conversation');
      } else {
        localStorage.setItem('agent-chat-box:current-conversation', String(conversationId));
      }
    } catch (e) {
      console.warn('Failed to save current conversation to localStorage', e);
    }

    if (conversationId !== null) {
      try {
        const jwt = localStorage.getItem('jwtToken') || localStorage.getItem('token') || '';
        const res = await fetch(`/admin/api/agent-chat-box/conversations/${conversationId}/mark-read`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: jwt ? `Bearer ${jwt}` : '',
          },
          body: JSON.stringify({}),
        });

        if (res.ok) {
          console.log('✅ Context: Marked conversation as read on server');
          
          setUnreadCounts(prev => {
            const next = { ...prev };
            delete next[conversationId];
            return next;
          });

          const payload = await res.json().catch(() => null);
          const lastId = payload?.data?.last_read_message_id ?? null;
          if (lastId) {
            console.log('📝 Context: Last read message ID:', lastId);
          }
        } else {
          console.warn('⚠️ Context: mark-read failed:', await res.text());
        }
      } catch (e) {
        console.error('❌ Context: markRead error:', e);
      }
    }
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