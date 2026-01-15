import React, { useMemo, useState, useEffect } from 'react';
import { Box, Typography, TextInput, Flex } from '@strapi/design-system';
import { Search } from '@strapi/icons';
import { useNotifications } from '../contexts/NotificationContext';
import { useFetchClient } from '@strapi/strapi/admin';

const PLUGIN_ID = 'agent-chat-box';

interface Conversation {
  id: number;
  title?: string | null;
  last_message_preview?: string | null;
  conversation_members?: any[];
  updatedAt?: string;
}

interface Props {
  conversations: Conversation[];
  loading: boolean;
  selectedConversation: Conversation | null;
  onSelectConversation: (c: Conversation) => void;
}

const ConversationsList: React.FC<Props> = ({
  conversations,
  loading,
  selectedConversation,
  onSelectConversation,
}) => {
  const [search, setSearch] = useState('');
  const { unreadCounts, lastMessageTimes, updateLastMessageTime } = useNotifications();
  const { get } = useFetchClient();

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return conversations;
    return conversations.filter((c) => {
      const t = (c.title || '').toLowerCase();
      const p = (c.last_message_preview || '').toLowerCase();
      return t.includes(q) || p.includes(q);
    });
  }, [conversations, search]);

  useEffect(() => {
    let mounted = true;

    const toFetch = filtered
      .map((c) => c.id)
      .filter((id) => id !== undefined && !lastMessageTimes[id]);

    if (toFetch.length === 0) return;

    (async () => {
      for (const convId of toFetch) {
        if (!mounted) return;
        try {
          const res = await get(`/${PLUGIN_ID}/conversations/${convId}/messages?limit=1`);
          const payload = res?.data || res;
          const data = payload?.data || payload || [];
          if (Array.isArray(data) && data.length > 0) {
            const msg = data[0];
            const dt = msg?.datetime ?? msg?.publishedAt ?? null;
            if (dt) {
              updateLastMessageTime(convId, dt);
            }
          }
        } catch (e) {
        }
      }
    })();

    return () => {
      mounted = false;
    };
  }, [filtered, lastMessageTimes, get, updateLastMessageTime]);

  const formatTime = (conversationId: number, fallbackDate?: string | null) => {
    const lastMsgTime = lastMessageTimes[conversationId];
    const dateStr = lastMsgTime || fallbackDate;

    if (!dateStr) return '';

    const d = new Date(dateStr);
    const now = new Date();
    const diff = now.getTime() - d.getTime();
    const minutes = Math.floor(diff / (1000 * 60));
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));

    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    if (days === 1) return 'Yesterday';
    if (days < 7) return `${days}d ago`;
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  return (
    <Box
      style={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
      }}
    >
      <Box
        padding={3}
        background="neutral0"
        style={{
          flexShrink: 0,
          borderBottom: '1px solid #f6f6f9',
        }}
      >
        <TextInput
          placeholder="Search conversations..."
          value={search}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSearch(e.target.value)}
          startAction={<Search />}
        />
      </Box>

      <Box style={{ flex: 1, overflowY: 'auto' }}>
        {loading ? (
          <Box padding={4} textAlign="center" background="neutral0">
            <Typography>Loading...</Typography>
          </Box>
        ) : filtered.length === 0 ? (
          <Box padding={4} textAlign="center" background="neutral0">
            <Typography textColor="neutral600">
              {search ? 'No conversations found' : 'No conversations yet'}
            </Typography>
          </Box>
        ) : (
          filtered.map((conv) => {
            const isSelected = selectedConversation?.id === conv.id;
            const customerName =
              conv.conversation_members?.[0]?.customer?.name || 'Unknown User';
            const displayTitle = conv.title || customerName;
            const unreadCount = unreadCounts[conv.id] || 0;

            return (
              <Box
                key={conv.id}
                padding={3}
                style={{
                  cursor: 'pointer',
                  background: isSelected ? '#e8f0fe' : '#ffffff',
                  borderBottom: '1px solid #f0f0f0',
                  transition: 'background 0.15s',
                }}
                onMouseEnter={(e: React.MouseEvent<HTMLDivElement>) => {
                  if (!isSelected) (e.currentTarget as HTMLDivElement).style.background = '#f7f9fc';
                }}
                onMouseLeave={(e: React.MouseEvent<HTMLDivElement>) => {
                  if (!isSelected) (e.currentTarget as HTMLDivElement).style.background = '#ffffff';
                }}
                onClick={() => onSelectConversation(conv)}
              >
                <Flex justifyContent="space-between" alignItems="flex-start">
                  <Flex gap={3} style={{ flex: 1, minWidth: 0 }}>
                    {/* Avatar */}
                    <Box
                      style={{
                        width: '48px',
                        height: '48px',
                        borderRadius: '50%',
                        background: isSelected ? '#4285f4' : '#5b8def',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: '#ffffff',
                        fontWeight: 'bold',
                        fontSize: '18px',
                        flexShrink: 0,
                        position: 'relative',
                      }}
                    >
                      {displayTitle.charAt(0).toUpperCase()}

                      {unreadCount > 0 && (
                        <div
                          style={{
                            position: 'absolute',
                            top: -2,
                            right: -2,
                            background: '#f44336',
                            color: 'white',
                            borderRadius: '10px',
                            minWidth: '20px',
                            height: '20px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '11px',
                            fontWeight: 'bold',
                            padding: '0 5px',
                            border: '2px solid white',
                          }}
                        >
                          {unreadCount > 99 ? '99+' : unreadCount}
                        </div>
                      )}
                    </Box>

                    <Box style={{ flex: 1, minWidth: 0 }}>
                      <Typography
                        fontWeight={unreadCount > 0 ? 'bold' : 'semiBold'}
                        style={{
                          color: isSelected ? '#4285f4' : '#32324d',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                          fontSize: '15px',
                        }}
                      >
                        {displayTitle}
                      </Typography>
                      <Typography
                        variant="pi"
                        textColor="neutral600"
                        style={{
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                          marginTop: '4px',
                          fontSize: '13px',
                          fontWeight: unreadCount > 0 ? 600 : 400,
                        }}
                      >
                      </Typography>
                    </Box>
                  </Flex>

                  <Flex direction="column" alignItems="flex-end" gap={1}>
                    <Typography
                      variant="pi"
                      textColor={isSelected ? 'primary600' : 'neutral600'}
                      style={{
                        flexShrink: 0,
                        fontSize: '12px',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {formatTime(conv.id, conv.updatedAt)}
                    </Typography>

                    {unreadCount > 0 && (
                      <div
                        style={{
                          background: '#4285f4',
                          color: 'white',
                          borderRadius: '10px',
                          minWidth: '20px',
                          height: '20px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: '11px',
                          fontWeight: 'bold',
                          padding: '0 6px',
                        }}
                      >
                        {unreadCount > 99 ? '99+' : unreadCount}
                      </div>
                    )}
                  </Flex>
                </Flex>
              </Box>
            );
          })
        )}
      </Box>
    </Box>
  );
};

export default ConversationsList;