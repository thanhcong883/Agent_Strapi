import { io, Socket } from 'socket.io-client';

const STORAGE_KEY_UNREAD = 'agent-chat-box:unread-counts';
const STORAGE_KEY_LAST_MSG = 'agent-chat-box:last-message-times';
const STORAGE_KEY_CURRENT = 'agent-chat-box:current-conversation';
const STORAGE_KEY_PROCESSED = 'agent-chat-box:processed-messages';
const STYLE_ID = 'agent-chat-box-menu-badge';
const PLUGIN_PATH = '/admin/plugins/agent-chat-box/chat';
const STORAGE_KEY_PLATFORM_MAP = 'agent-chat-box:platform-mapping';
const STORAGE_KEY_PLATFORM_UNREAD = 'agent-chat-box:platform-unread-counts';

interface UnreadCounts {
  [conversationId: number]: number;
}

interface LastMessageTimes {
  [conversationId: number]: string;
}

interface ProcessedMessages {
  [messageId: number]: number;
}

let globalSocket: Socket | null = null;
let isInitialized = false;

// Helpers
const readUnread = (): UnreadCounts => {
  try {
    const s = localStorage.getItem(STORAGE_KEY_UNREAD);
    return s ? JSON.parse(s) : {};
  } catch {
    return {};
  }
};

const writeUnread = (obj: UnreadCounts) => {
  try {
    localStorage.setItem(STORAGE_KEY_UNREAD, JSON.stringify(obj));
    window.dispatchEvent(new CustomEvent('agent-chat-box:unread-changed', { detail: obj }));
  } catch { }
};

const readLastMessageTimes = (): LastMessageTimes => {
  try {
    const s = localStorage.getItem(STORAGE_KEY_LAST_MSG);
    return s ? JSON.parse(s) : {};
  } catch {
    return {};
  }
};

const writeLastMessageTimes = (obj: LastMessageTimes) => {
  try {
    localStorage.setItem(STORAGE_KEY_LAST_MSG, JSON.stringify(obj));
  } catch { }
};

const readProcessed = (): ProcessedMessages => {
  try {
    const s = localStorage.getItem(STORAGE_KEY_PROCESSED);
    return s ? JSON.parse(s) : {};
  } catch {
    return {};
  }
};

const writeProcessed = (obj: ProcessedMessages) => {
  try {
    localStorage.setItem(STORAGE_KEY_PROCESSED, JSON.stringify(obj));
  } catch { }
};

const cleanupProcessed = () => {
  const processed = readProcessed();
  const now = Date.now();
  const oneHour = 60 * 60 * 1000;

  let changed = false;
  for (const [msgId, timestamp] of Object.entries(processed)) {
    if (now - timestamp > oneHour) {
      delete processed[Number(msgId)];
      changed = true;
    }
  }

  if (changed) {
    writeProcessed(processed);
    console.log(' Cleaned up old processed messages');
  }
};

const buildBadgeCss = (count: number) => {
  const text = count > 99 ? '99+' : String(count);
  return `
    a[href="${PLUGIN_PATH}"]::after {
      content: "${text}";
      position: absolute;
      top: 8px;
      right: 8px;
      background: #f44336;
      color: white;
      border-radius: 10px;
      min-width: 20px;
      height: 20px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 11px;
      font-weight: bold;
      padding: 0 6px;
      border: 2px solid white;
      box-shadow: 0 2px 4px rgba(0,0,0,0.2);
      z-index: 1;
    }
    a[href="${PLUGIN_PATH}"] {
      position: relative;
    }
  `;
};

const updateBadge = (counts: UnreadCounts) => {
  let style = document.getElementById(STYLE_ID) as HTMLStyleElement | null;
  if (!style) {
    style = document.createElement('style');
    style.id = STYLE_ID;
    document.head.appendChild(style);
  }

  const total = Object.values(counts).reduce((s, n) => s + (Number(n) || 0), 0);
  style.innerHTML = total > 0 ? buildBadgeCss(total) : '';

  console.log(' Badge updated:', total, 'unread messages');
};

const findToken = () => {
  const keys = ['jwtToken', 'token', 'strapi-jwt', 'admin-token'];
  for (const k of keys) {
    const v = localStorage.getItem(k) || sessionStorage.getItem(k);
    if (v && v.length > 50) return v;
  }
  return null;
};

const syncFromServer = async () => {
  try {
    const jwt = findToken();
    if (!jwt) {
      console.warn(' Sync: No JWT token found, waiting for manual push from HomePage');
      return;
    }

    console.log(' Syncing unread counts from server...');
    const res = await fetch('/admin/api/agent-chat-box/unread-counts', {
      headers: { Authorization: `Bearer ${jwt}` },
    });

    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }

    const payload = await res.json();
    console.log(' Sync: Raw server payload:', payload);
    const { conversationPlatforms, unreadCounts, platformUnreads } = payload || {};

    if (conversationPlatforms && Object.keys(conversationPlatforms).length > 0) {
      localStorage.setItem(STORAGE_KEY_PLATFORM_MAP, JSON.stringify(conversationPlatforms));
    }

    if (unreadCounts) {
      writeUnread(unreadCounts);
    }

    if (platformUnreads) {
      localStorage.setItem(STORAGE_KEY_PLATFORM_UNREAD, JSON.stringify(platformUnreads));
      window.dispatchEvent(new CustomEvent('agent-chat-box:platform-unread-changed', { detail: platformUnreads }));
    }

    updateBadge(readUnread());
  } catch (err) {
    console.error(' Failed to sync from server:', err);
    updateBadge(readUnread());
  }
};

const handleNewMessage = (data: any) => {
  try {
    const { messageId, conversationId, platformId, datetime, content } = data;

    if (!messageId) {
      console.warn(' Message without ID, skipping');
      return;
    }

    console.log(' New message received:', { messageId, conversationId, content: content?.substring(0, 50) });

    const processed = readProcessed();
    if (processed[messageId]) {
      console.log(' Message', messageId, 'already processed, skipping');
      return;
    }

    processed[messageId] = Date.now();
    writeProcessed(processed);
    console.log(' Marked message', messageId, 'as processed');

    const currentConvId = localStorage.getItem(STORAGE_KEY_CURRENT);
    const isViewing = currentConvId && Number(currentConvId) === Number(conversationId);

    if (isViewing) {
      console.log(' User is viewing conversation, not incrementing unread');

      // Update last message time only
      const lastTimes = readLastMessageTimes();
      lastTimes[conversationId] = datetime;
      writeLastMessageTimes(lastTimes);

      return;
    }

    const counts = readUnread();
    counts[conversationId] = (counts[conversationId] || 0) + 1;

    console.log(' Incremented unread for conversation', conversationId, '→', counts[conversationId]);

    writeUnread(counts);
    updateBadge(counts);

    // Update platform counts real-time if we have mapping or info
    let pId = platformId;
    if (!pId) {
      try {
        const map = JSON.parse(localStorage.getItem(STORAGE_KEY_PLATFORM_MAP) || '{}');
        pId = map[conversationId];
      } catch { }
    }

    if (pId) {
      try {
        const pUnreads = JSON.parse(localStorage.getItem(STORAGE_KEY_PLATFORM_UNREAD) || '{}');
        pUnreads[pId] = (pUnreads[pId] || 0) + 1;
        localStorage.setItem(STORAGE_KEY_PLATFORM_UNREAD, JSON.stringify(pUnreads));
        window.dispatchEvent(new CustomEvent('agent-chat-box:platform-unread-changed', { detail: pUnreads }));
      } catch { }
    }

    // Update last message time
    const lastTimes = readLastMessageTimes();
    lastTimes[conversationId] = datetime;
    writeLastMessageTimes(lastTimes);

    if (Math.random() < 0.1) {
      cleanupProcessed();
    }

  } catch (err) {
    console.error(' Error handling new message:', err);
  }
};

const setupStorageListener = () => {
  window.addEventListener('storage', (e: StorageEvent) => {
    if (e.key === STORAGE_KEY_UNREAD && e.newValue) {
      try {
        const newCounts = JSON.parse(e.newValue);
        console.log(' Cross-tab unread update:', newCounts);
        updateBadge(newCounts);
      } catch { }
    }
  });

  window.addEventListener('agent-chat-box:unread-changed', (e: any) => {
    const counts = e.detail ?? {};
    console.log(' Internal unread update, recalculating platform totals...');
    updateBadge(counts);

    try {
      // If total counts are zero, platform totals MUST be zero. Reset immediately.
      if (!counts || Object.keys(counts).length === 0) {
        console.log(' Sync: Clearing platform totals (no unreads)');
        localStorage.setItem(STORAGE_KEY_PLATFORM_UNREAD, JSON.stringify({}));
        window.dispatchEvent(new CustomEvent('agent-chat-box:platform-unread-changed', { detail: {} }));
        return;
      }

      const mapStr = localStorage.getItem(STORAGE_KEY_PLATFORM_MAP) || '{}';
      const map = JSON.parse(mapStr);

      const pUnreads: Record<number, number> = {};

      for (const [convId, count] of Object.entries(counts)) {
        const pId = map[convId] || map[Number(convId)];
        if (pId) {
          pUnreads[pId] = (pUnreads[pId] || 0) + Number(count);
        }
      }

      console.log(' Sync: Calculated Result:', pUnreads);
      localStorage.setItem(STORAGE_KEY_PLATFORM_UNREAD, JSON.stringify(pUnreads));
      window.dispatchEvent(new CustomEvent('agent-chat-box:platform-unread-changed', { detail: pUnreads }));
    } catch (err) {
      console.error(' Failed to recalculate platform unreads:', err);
    }
  });
};

export const initGlobalNotifications = () => {
  if (isInitialized) {
    console.log(' Global notifications already initialized');
    return globalSocket;
  }

  console.log(' Initializing global notifications...');

  // Setup storage listener
  setupStorageListener();

  // Initial badge update
  updateBadge(readUnread());

  cleanupProcessed();

  // Create WebSocket
  const baseUrl = window.location.origin;

  globalSocket = io(baseUrl, {
    path: '/socket.io',
    transports: ['websocket', 'polling'],
    reconnection: true,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 5000,
    reconnectionAttempts: 5,
  });

  globalSocket.on('connect', () => {
    console.log(' Global WebSocket connected:', globalSocket?.id);
    syncFromServer();
  });

  globalSocket.on('disconnect', (reason: any) => {
    console.log(' Global WebSocket disconnected:', reason);
  });

  globalSocket.on('connect_error', (error: any) => {
    console.error(' Global WebSocket connection error:', error);
  });

  globalSocket.on('message:new', handleNewMessage);

  isInitialized = true;
  console.log(' Global notifications initialized');

  return globalSocket;
};

export const getGlobalSocket = (): Socket | null => {
  if (!isInitialized) {
    console.warn(' Global notifications not initialized yet');
  }
  return globalSocket;
};

export const setPlatformMapping = (mapping: Record<string | number, number>) => {
  if (!mapping) return;
  console.log(' Sync: Manual platform mapping push:', mapping);
  localStorage.setItem(STORAGE_KEY_PLATFORM_MAP, JSON.stringify(mapping));

  // Recalculate immediately with new mapping
  recalculatePlatformTotals();
};

export const recalculatePlatformTotals = () => {
  const counts = readUnread();
  window.dispatchEvent(new CustomEvent('agent-chat-box:unread-changed', { detail: counts }));
};

export const updateGlobalBadge = () => {
  updateBadge(readUnread());
};