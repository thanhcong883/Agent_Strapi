import React, { useEffect, useState, useRef } from 'react';
import { Box, Typography, Badge, Flex } from '@strapi/design-system';
import { useFetchClient } from '@strapi/strapi/admin';
import { PLUGIN_ID } from '../pluginId';

interface Conversation {
  id: number;
  title?: string | null;
}

interface Message {
  id: number;
  sender_type?: string;
  sender_id?: string;
  content?: string;
  datetime?: string;
}

interface Props {
  conversation: Conversation | null;
  refreshTrigger?: number;
}

const MessagesPanel: React.FC<Props> = ({ conversation, refreshTrigger }) => {
  const { get } = useFetchClient();
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);
  const scrollerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (conversation) {
      loadMessages(conversation.id);
    } else {
      setMessages([]);
    }
  }, [conversation, refreshTrigger]);

  // Auto-refresh messages every 3 seconds
  useEffect(() => {
    if (!conversation) return;

    const interval = setInterval(() => {
      loadMessages(conversation.id, true);
    }, 3000);

    return () => clearInterval(interval);
  }, [conversation]);

  useEffect(() => {
    // Scroll to bottom when messages change
    const el = scrollerRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [messages]);

  const loadMessages = async (conversationId: number, silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await get(`/${PLUGIN_ID}/conversations/${conversationId}/messages`);
      const payload = res?.data || res;
      const data = payload?.data || payload || [];
      setMessages(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Failed to load messages', err);
      setMessages([]);
    } finally {
      if (!silent) setLoading(false);
    }
  };

  if (!conversation) {
    return (
      <Box padding={4} background="neutral100">
        <Typography>Select a conversation to view messages.</Typography>
      </Box>
    );
  }

  const customerName =
    (conversation as any).conversation_members?.[0]?.customer?.name || 'Unknown User';
  const displayTitle = conversation.title || customerName;

  return (
    <Box
      padding={4}
      style={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      {/* Conversation Header */}
      <Box
        padding={3}
        background="neutral0"
        style={{
          borderRadius: '8px',
          marginBottom: '16px',
          boxShadow: '0 1px 4px rgba(0,0,0,0.08)',
        }}
      >
        <Flex alignItems="center" gap={3}>
          <Box
            style={{
              width: '40px',
              height: '40px',
              borderRadius: '50%',
              background: '#5b8def',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#ffffff',
              fontWeight: 'bold',
              fontSize: '16px',
            }}
          >
            {displayTitle.charAt(0).toUpperCase()}
          </Box>
          <Typography variant="beta" style={{ color: '#32324d' }}>
            {displayTitle}
          </Typography>
        </Flex>
      </Box>

      {/* Messages Container */}
      <div
        ref={scrollerRef}
        style={{
          flex: 1,
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
          padding: '8px',
        }}
      >
        {loading ? (
          <Typography>Loading messages...</Typography>
        ) : messages.length === 0 ? (
          <Box textAlign="center" padding={4}>
            <Typography textColor="neutral600">No messages in this conversation.</Typography>
          </Box>
        ) : (
          messages.map((m) => {
            const isOutbound = m.sender_type === 'bot' || m.sender_type === 'admin';
            const align = isOutbound ? 'flex-end' : 'flex-start';

            return (
              <div
                key={m.id}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: align,
                  gap: 6,
                }}
              >
                {/* Message Bubble */}
                <Box
                  padding={3}
                  style={{
                    background: isOutbound ? '#4285f4' : '#ffffff',
                    color: isOutbound ? '#ffffff' : '#000000',
                    borderRadius: '18px',
                    maxWidth: '70%',
                    boxShadow: '0 1px 2px rgba(0,0,0,0.1)',
                    borderTopLeftRadius: isOutbound ? '18px' : '4px',
                    borderTopRightRadius: isOutbound ? '4px' : '18px',
                  }}
                >
                  <Typography
                    variant="omega"
                    style={{
                      whiteSpace: 'pre-wrap',
                      wordBreak: 'break-word',
                      color: isOutbound ? '#ffffff' : '#000000',
                    }}
                  >
                    {m.content}
                  </Typography>
                </Box>

                {/* Metadata */}
                <Flex gap={2} alignItems="center">
                  <Badge
                    style={{
                      background: isOutbound ? '#e3f2fd' : '#f5f5f5',
                      color: isOutbound ? '#1976d2' : '#666687',
                    }}
                  >
                    {m.sender_type === 'bot' ? ' Bot' : m.sender_type === 'admin' ? ' Admin' : ' Customer'}
                  </Badge>
                  <Typography variant="pi" textColor="neutral600" style={{ fontSize: '11px' }}>
                    {m.datetime ? new Date(m.datetime).toLocaleString() : ''}
                  </Typography>
                </Flex>
              </div>
            );
          })
        )}
      </div>
    </Box>
  );
};

export default MessagesPanel;