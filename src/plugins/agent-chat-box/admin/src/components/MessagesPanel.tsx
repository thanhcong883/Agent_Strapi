import React, { useEffect, useState, useRef } from 'react';
import { Box, Typography, Flex } from '@strapi/design-system';
import { useFetchClient } from '@strapi/strapi/admin';

const PLUGIN_ID = 'agent-chat-box';

interface Conversation {
  id: number;
  title?: string | null;
  conversation_members?: any[];
}

interface Message {
  id: number;
  sender_type?: string;
  sender_id?: string;
  content?: string;
  datetime?: string;
  message_status?: 'wait' | 'sent';
}

interface Props {
  conversation: Conversation | null;
  refreshTrigger?: number;
}

const MessagesPanel: React.FC<Props> = ({ conversation, refreshTrigger }) => {
  const { get } = useFetchClient();
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);
  const [expandedMessageId, setExpandedMessageId] = useState<number | null>(null);
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const previousMessagesLengthRef = useRef(0);
  const isUserScrollingRef = useRef(false);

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

  // Track user scrolling
  useEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller) return;

    const handleScroll = () => {
      const { scrollTop, scrollHeight, clientHeight } = scroller;
      const distanceFromBottom = scrollHeight - scrollTop - clientHeight;
      
      isUserScrollingRef.current = distanceFromBottom > 100;
    };

    scroller.addEventListener('scroll', handleScroll);
    return () => scroller.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller) return;

    const hasNewMessages = messages.length > previousMessagesLengthRef.current;
    previousMessagesLengthRef.current = messages.length;

    if (hasNewMessages && !isUserScrollingRef.current) {
      setTimeout(() => {
        scroller.scrollTop = scroller.scrollHeight;
      }, 100);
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

  const handleMessageClick = (messageId: number) => {
    setExpandedMessageId(expandedMessageId === messageId ? null : messageId);
  };

  const formatDetailedTime = (dateStr?: string) => {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    return date.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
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
      style={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      {/* Messages Container */}
      <Box
        ref={scrollerRef}
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: '16px',
        }}
      >
        {loading ? (
          <Typography>Loading messages...</Typography>
        ) : messages.length === 0 ? (
          <Box textAlign="center" padding={4}>
            <Typography textColor="neutral600">No messages in this conversation.</Typography>
          </Box>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {messages.map((m) => {
              const isOutbound = m.sender_type === 'bot';
              const align = isOutbound ? 'flex-end' : 'flex-start';
              const isExpanded = expandedMessageId === m.id;
              const isSending = m.message_status === 'wait';
              const isSent = m.message_status === 'sent';

              return (
                <div
                  key={m.id}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: align,
                    gap: 4,
                  }}
                >
                  {/* Message Bubble */}
                  <Box
                    padding={3}
                    onClick={() => handleMessageClick(m.id)}
                    style={{
                      background: isOutbound ? '#4285f4' : '#ffffff',
                      color: isOutbound ? '#ffffff' : '#000000',
                      borderRadius: '18px',
                      maxWidth: '70%',
                      boxShadow: '0 1px 2px rgba(0,0,0,0.1)',
                      borderTopLeftRadius: isOutbound ? '18px' : '4px',
                      borderTopRightRadius: isOutbound ? '4px' : '18px',
                      cursor: 'pointer',
                      transition: 'all 0.2s ease',
                      position: 'relative',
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

                  {isOutbound && isSending && !isExpanded && (
                    <Typography 
                      variant="pi" 
                      style={{ 
                        fontSize: '11px',
                        color: '#8e8ea0',
                        fontStyle: 'italic',
                        marginTop: '2px',
                      }}
                    >
                      Sending...
                    </Typography>
                  )}

                  <div
                    style={{
                      maxHeight: isExpanded ? '50px' : '0',
                      overflow: 'hidden',
                      transition: 'max-height 0.3s ease, opacity 0.3s ease',
                      opacity: isExpanded ? 1 : 0,
                    }}
                  >
                    <Flex gap={2} alignItems="center" style={{ paddingTop: '4px' }}>
                      {isOutbound && (
                        <Typography 
                          variant="pi" 
                          style={{ 
                            fontSize: '11px',
                            color: isSending ? '#ff9800' : '#4caf50',
                            fontWeight: '500',
                          }}
                        >
                          {isSending ? 'Sending...' : 'Sent'}
                        </Typography>
                      )}
                      <Typography 
                        variant="pi" 
                        textColor="neutral600" 
                        style={{ 
                          fontSize: '11px',
                        }}
                      >
                        {formatDetailedTime(m.datetime)}
                      </Typography>
                    </Flex>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Box>
    </Box>
  );
};

export default MessagesPanel;