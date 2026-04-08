import React, { useEffect, useState, useRef } from 'react';
import { Box, Typography, Flex } from '@strapi/design-system';
import { useFetchClient } from '@strapi/strapi/admin';
import { useNotifications } from '../contexts/NotificationContext';
import { getGlobalSocket } from '../utils/globalNotifications';

const PLUGIN_ID = 'agent-chat-box';
const INITIAL_LOAD = 20;
const LOAD_MORE_BATCH = 20;

interface Conversation {
  id: number;
  title?: string | null;
  account?: { id: number; name: string } | null;
  conversation_members?: any[];
}

interface Customer {
  id?: number;
  documentId?: string;
  platform_user_id?: string | number;
  name?: string;
  avatar?: string;
  [k: string]: any;
}

interface ConversationMember {
  id?: number;
  documentId?: string;
  role?: string;
  createdAt?: string;
  customer?: Customer | null;
  [k: string]: any;
}

interface ConversationRef {
  id?: number;
  documentId?: string;
  platform_conv_id?: string;
  title?: string;
  conversation_members?: ConversationMember[] | null;
  [k: string]: any;
}

interface Message {
  id: number;
  sender_type?: string;
  sender_id?: string | number | null;
  content?: string;
  datetime?: string;
  message_status?: 'wait' | 'sent' | string;
  conversation?: ConversationRef | null;
  [k: string]: any;
}

interface Props {
  conversation: Conversation | null;
  refreshTrigger?: number;
}

const MessagesPanel: React.FC<Props> = ({ conversation }) => {
  const { markAsRead, setCurrentConversation } = useNotifications();
  const { get, post } = useFetchClient();
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMoreMessages, setHasMoreMessages] = useState<boolean | null>(null);
  const [expandedMessageId, setExpandedMessageId] = useState<number | null>(null);

  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const currentConversationIdRef = useRef<number | null>(null);
  const shouldScrollToBottomRef = useRef(false);
  const previousScrollHeightRef = useRef(0);
  const isLoadingMoreRef = useRef(false);
  const messagesRef = useRef<Message[]>([]);
  const lastMessageCountRef = useRef(0);

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  useEffect(() => {
    if (conversation) {
      const isNewConversation = currentConversationIdRef.current !== conversation.id;
      currentConversationIdRef.current = conversation.id;

      if (isNewConversation) {
        console.log(`\n=== Switching to conversation ${conversation.id} ===`);

        setCurrentConversation(conversation.id);

        markAsRead(conversation.id);

        shouldScrollToBottomRef.current = true;
        setHasMoreMessages(null);
        setMessages([]);
        setExpandedMessageId(null);
        isLoadingMoreRef.current = false;
        lastMessageCountRef.current = 0;
        loadInitialMessages(conversation.id);
      }
    } else {
      setMessages([]);
      currentConversationIdRef.current = null;
      setCurrentConversation(null);
    }
  }, [conversation?.id, markAsRead, setCurrentConversation]);

  useEffect(() => {
    if (!conversation) return;

    const socket = getGlobalSocket();
    if (!socket) return;

    const handleNewSocketMessage = (data: any) => {
      if (Number(data.conversationId) !== conversation.id) {
        return;
      }

      console.log(' MessagesPanel: Received new message via socket', data.messageId, 'status:', data.messageStatus);

      setMessages((prev) => {
        // Avoid duplicates
        if (prev.some((m) => m.id === data.messageId)) {
          console.log(' MessagesPanel: Message already exists, skipping');
          return prev;
        }

        const newMessage: Message = {
          id: data.messageId,
          sender_type: data.senderType,
          sender_id: data.senderId || data.customerId,
          content: data.content,
          datetime: data.datetime,
          message_status: data.messageStatus || 'sent',
          conversation: conversation as any,
        };

        const updated = [...prev, newMessage].sort((a, b) => {
          const timeA = a.datetime ? new Date(a.datetime).getTime() : 0;
          const timeB = b.datetime ? new Date(b.datetime).getTime() : 0;
          if (timeA !== timeB) return timeA - timeB;
          return (a.id || 0) - (b.id || 0);
        });

        shouldScrollToBottomRef.current = true;
        return updated;
      });

      // Mark as read on server since we are viewing it
      post(`/agent-chat-box/conversations/${conversation.id}/mark-read`, {}).catch((err: any) => {
        console.error('Failed to mark incoming message as read on server:', err);
      });
    };

    const handleStatusUpdate = (data: any) => {
      if (Number(data.conversationId) !== conversation.id) return;

      console.log(' MessagesPanel: Received status update via socket', data.messageId, '->', data.messageStatus);

      setMessages((prev) => {
        const index = prev.findIndex((m) => m.id === data.messageId);
        if (index === -1) return prev;

        const updatedMessages = [...prev];
        updatedMessages[index] = {
          ...updatedMessages[index],
          message_status: data.messageStatus
        };
        return updatedMessages;
      });
    };

    socket.on('message:new', handleNewSocketMessage);
    socket.on('message:status_updated', handleStatusUpdate);

    return () => {
      socket.off('message:new', handleNewSocketMessage);
      socket.off('message:status_updated', handleStatusUpdate);
    };
  }, [conversation?.id]);

  // Auto-scroll to bottom when appropriate
  useEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller || messages.length === 0) return;

    if (shouldScrollToBottomRef.current) {
      requestAnimationFrame(() => {
        scroller.scrollTop = scroller.scrollHeight;
        shouldScrollToBottomRef.current = false;
        console.log('Scrolled to bottom');
      });
    }
  }, [messages]);

  const loadInitialMessages = async (conversationId: number) => {
    setLoading(true);
    console.log(`Loading initial ${INITIAL_LOAD} messages...`);

    try {
      const res = await get(`/${PLUGIN_ID}/conversations/${conversationId}/messages?limit=${INITIAL_LOAD}`);
      const payload = res?.data || res;
      const data = payload?.data || payload || [];
      const fetchedMessages = Array.isArray(data) ? data : [];

      console.log(`✓ Loaded ${fetchedMessages.length} initial messages`);

      setMessages(fetchedMessages);
      messagesRef.current = fetchedMessages;
      lastMessageCountRef.current = fetchedMessages.length;
      setHasMoreMessages(fetchedMessages.length >= INITIAL_LOAD);
    } catch (err) {
      console.error('✗ Failed to load initial messages:', err);
      setMessages([]);
      messagesRef.current = [];
      setHasMoreMessages(false);
    } finally {
      setLoading(false);
    }
  };

  const handleLoadMoreClick = async () => {
    if (!conversation || isLoadingMoreRef.current || !hasMoreMessages) return;

    isLoadingMoreRef.current = true;
    setLoadingMore(true);

    const scroller = scrollerRef.current;
    if (scroller) previousScrollHeightRef.current = scroller.scrollHeight;

    if (messages.length === 0) {
      console.log('✗ No messages to load from');
      setHasMoreMessages(false);
      setLoadingMore(false);
      isLoadingMoreRef.current = false;
      return;
    }

    const firstMsg = messages[0];
    const beforeCursor = firstMsg.datetime;

    if (!beforeCursor) {
      console.warn('✗ First message has no datetime');
      setHasMoreMessages(false);
      setLoadingMore(false);
      isLoadingMoreRef.current = false;
      return;
    }

    console.log(`\nLoad more - Loading ${LOAD_MORE_BATCH} messages before ${beforeCursor}...`);

    try {
      const url = `/${PLUGIN_ID}/conversations/${conversation.id}/messages?limit=${LOAD_MORE_BATCH}&before=${encodeURIComponent(beforeCursor)}`;
      const res = await get(url);
      const payload = res?.data || res;
      const data = payload?.data || payload || [];
      const olderMessages = Array.isArray(data) ? data : [];

      console.log(`✓ Fetched ${olderMessages.length} older messages`);

      if (olderMessages.length === 0) {
        console.log('✓ No more messages - reached beginning');
        setHasMoreMessages(false);
      } else {
        const existingIds = new Set(messages.map((m) => m.id));
        const toPrepend = olderMessages.filter((m) => !existingIds.has(m.id));

        console.log(`Prepending ${toPrepend.length} new messages`);

        if (toPrepend.length > 0) {
          setMessages((prev) => {
            const next = [...toPrepend, ...prev];
            messagesRef.current = next;
            lastMessageCountRef.current = next.length;
            return next;
          });

          requestAnimationFrame(() => {
            if (scroller) {
              const newScrollHeight = scroller.scrollHeight;
              const scrollDiff = newScrollHeight - previousScrollHeightRef.current;
              scroller.scrollTop = scrollDiff;
              console.log(`Adjusted scroll by ${scrollDiff}px`);
            }
          });
        }

        if (olderMessages.length < LOAD_MORE_BATCH) {
          console.log('✓ Got fewer than requested - reached beginning');
          setHasMoreMessages(false);
        }
      }
    } catch (err) {
      console.error('✗ Failed to load more messages:', err);
    } finally {
      setLoadingMore(false);
      setTimeout(() => {
        isLoadingMoreRef.current = false;
        console.log('Load more ready again\n');
      }, 500);
    }
  };

  const refreshNewMessages = async (conversationId: number) => {
    try {
      console.log('Checking for new messages...');

      const currentMessageCount = messagesRef.current.length;
      const limitToFetch = Math.max(currentMessageCount, INITIAL_LOAD);

      const res = await get(`/${PLUGIN_ID}/conversations/${conversationId}/messages?limit=${limitToFetch}`);
      const payload = res?.data || res;
      const data = payload?.data || payload || [];
      const latestMessages = Array.isArray(data) ? data : [];

      if (latestMessages.length === 0) return;

      const currentMessagesMap = new Map(messagesRef.current.map(m => [m.id, m]));
      let hasChanges = false;
      let hasNewMessages = false;

      const updatedMessages = [...messagesRef.current];

      latestMessages.forEach((latestMsg) => {
        const existingMsg = currentMessagesMap.get(latestMsg.id);

        if (!existingMsg) {
          updatedMessages.push(latestMsg);
          hasChanges = true;
          hasNewMessages = true;
          console.log(`✓ New message ID: ${latestMsg.id}`);
        } else if (
          existingMsg.message_status !== latestMsg.message_status ||
          existingMsg.content !== latestMsg.content
        ) {
          const index = updatedMessages.findIndex(m => m.id === latestMsg.id);
          if (index !== -1) {
            updatedMessages[index] = latestMsg;
            hasChanges = true;
            console.log(`✓ Updated message ID ${latestMsg.id}: ${existingMsg.message_status} → ${latestMsg.message_status}`);
          }
        }
      });

      if (hasChanges) {
        updatedMessages.sort((a, b) => {
          const timeA = a.datetime ? new Date(a.datetime).getTime() : 0;
          const timeB = b.datetime ? new Date(b.datetime).getTime() : 0;
          if (timeA !== timeB) return timeA - timeB;
          return (a.id || 0) - (b.id || 0);
        });

        setMessages(updatedMessages);
        messagesRef.current = updatedMessages;

        if (hasNewMessages) {
          shouldScrollToBottomRef.current = true;
        }

        console.log(`✓ Updated ${updatedMessages.length} total messages`);
      } else {
        console.log('No changes detected');
      }
    } catch (err) {
      console.error('✗ Failed to refresh messages:', err);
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

  const getCustomerInfo = (message: Message) => {
    if (!message || message.sender_type === 'bot') return null;

    const members = message.conversation?.conversation_members || [];
    const senderRaw = message.sender_id ?? '';
    const senderStr = String(senderRaw).trim();

    if (!members || members.length === 0) return null;

    for (const m of members) {
      const c = m?.customer;
      if (!c) continue;
      if (c.platform_user_id && String(c.platform_user_id) === senderStr) return c;
    }

    for (const m of members) {
      const c = m?.customer;
      if (!c) continue;
      if (c.id !== undefined && String(c.id) === senderStr) return c;
    }

    for (const m of members) {
      const c = m?.customer;
      if (!c) continue;
      if (c.documentId && String(c.documentId) === senderStr) return c;
    }

    const conv = message.conversation;
    if (conv && (conv as any).title) {
      return {
        id: undefined,
        name: (conv as any).title,
        platform_user_id: (conv as any).platform_conv_id ?? undefined,
      } as any;
    }

    return null;
  };


  const getAvatarPlaceholder = (name?: string) => {
    if (!name) return '?';
    const words = name.trim().split(' ');
    if (words.length >= 2) {
      return (words[0][0] + words[words.length - 1][0]).toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
  };

  const getAvatarColor = (name?: string) => {
    if (!name) return '#4945ff';
    const colors = [
      '#4945ff', '#f44336', '#e91e63', '#9c27b0', '#673ab7',
      '#3f51b5', '#2196f3', '#03a9f4', '#00bcd4', '#009688',
      '#4caf50', '#8bc34a', '#cddc39', '#ffc107', '#ff9800',
      '#ff5722', '#795548', '#607d8b'
    ];
    let hash = 0;
    for (let i = 0; i < name.length; i++) {
      hash = name.charCodeAt(i) + ((hash << 5) - hash);
    }
    return colors[Math.abs(hash) % colors.length];
  };

  if (!conversation) {
    return (
      <Box padding={4} background="neutral100">
        <Typography>Select a conversation to view messages.</Typography>
      </Box>
    );
  }

  return (
    <Box style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <Box padding={3} style={{ borderBottom: '1px solid #eaeaef', background: '#ffffff', textAlign: 'center' }}>
        {hasMoreMessages === null ? (
          <div style={{ height: '28px' }} />
        ) : hasMoreMessages ? (
          <button
            onClick={handleLoadMoreClick}
            disabled={loadingMore}
            style={{
              background: 'none',
              border: 'none',
              color: '#4945ff',
              cursor: loadingMore ? 'default' : 'pointer',
              fontSize: '14px',
              fontWeight: 500,
              padding: '4px 8px',
              opacity: loadingMore ? 0.6 : 1,
              transition: 'opacity 0.2s',
            }}
            onMouseEnter={(e) => {
              if (!loadingMore) {
                e.currentTarget.style.textDecoration = 'underline';
              }
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.textDecoration = 'none';
            }}
          >
            {loadingMore ? 'Loading...' : 'Load more'}
          </button>
        ) : (
          <Typography variant="pi" textColor="neutral500" style={{ fontSize: '13px' }}>
            — Beginning of conversation —
          </Typography>
        )}
      </Box>

      <Box ref={scrollerRef} style={{ flex: 1, overflowY: 'auto', padding: '16px' }}>
        {loading ? (
          <Box textAlign="center" padding={4}>
            <Typography>Loading messages...</Typography>
          </Box>
        ) : messages.length === 0 ? (
          <Box textAlign="center" padding={4}>
            <Typography textColor="neutral600">No messages in this conversation.</Typography>
          </Box>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {messages.map((m, index) => {
              const isOutbound = m.sender_type === 'bot';
              const align = isOutbound ? 'flex-end' : 'flex-start';
              const isExpanded = expandedMessageId === m.id;
              const isSending = m.message_status === 'wait';
              const isError = m.message_status === 'error';

              const customer = getCustomerInfo(m);
              const customerName = customer?.name ?? (m.sender_type === 'bot' ? 'Bot' : 'Unknown User');
              const avatarUrl = customer?.avatar ?? undefined;

              return (
                <div key={`${m.id}-${index}`} style={{ display: 'flex', flexDirection: 'column', gap: 4, alignItems: align }}>
                  {!isOutbound ? (
                    <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
                      {/* avatar */}
                      <div style={{ width: 40, flexShrink: 0 }}>
                        {avatarUrl ? (
                          <img
                            src={avatarUrl}
                            alt={customerName}
                            style={{ width: 40, height: 40, borderRadius: '50%', objectFit: 'cover', display: 'block' }}
                          />
                        ) : (
                          <div style={{
                            width: 40,
                            height: 40,
                            borderRadius: '50%',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontWeight: 600,
                            color: '#fff',
                            background: getAvatarColor(customerName),
                            fontSize: 14,
                          }}>
                            {getAvatarPlaceholder(customerName)}
                          </div>
                        )}
                      </div>

                      {/*  name + bubble */}
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxWidth: 'calc(100% - 56px)' }}>
                        <Typography variant="pi" style={{ fontSize: 13, color: '#32324d', fontWeight: 600 }}>
                          {customerName}
                        </Typography>

                        <Box
                          padding={3}
                          onClick={() => handleMessageClick(m.id)}
                          style={{
                            background: '#ffffff',
                            color: '#32324d',
                            borderRadius: '12px',
                            boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
                            maxWidth: '100%',
                            cursor: 'pointer',
                            transition: 'all 0.2s ease',
                          }}
                          onMouseEnter={(e: React.MouseEvent<HTMLDivElement>) => {
                            (e.currentTarget as HTMLDivElement).style.boxShadow = '0 2px 4px rgba(0,0,0,0.08)';
                          }}
                          onMouseLeave={(e: React.MouseEvent<HTMLDivElement>) => {
                            (e.currentTarget as HTMLDivElement).style.boxShadow = '0 1px 2px rgba(0,0,0,0.05)';
                          }}
                        >
                          <Typography variant="omega" style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word', color: 'inherit' }}>
                            {m.content}
                          </Typography>
                        </Box>

                        <div style={{ maxHeight: isExpanded ? 50 : 0, overflow: 'hidden', transition: 'max-height 0.3s ease, opacity 0.3s ease', opacity: isExpanded ? 1 : 0 }}>
                          <Flex gap={2} alignItems="center" style={{ paddingTop: 4 }}>
                            <Typography variant="pi" textColor="neutral600" style={{ fontSize: 11 }}>
                              {formatDetailedTime(m.datetime)}
                            </Typography>
                          </Flex>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 6 }}>
                      <Box
                        padding={3}
                        onClick={() => handleMessageClick(m.id)}
                        style={{
                          background: '#4285f4',
                          color: '#ffffff',
                          borderRadius: 18,
                          maxWidth: '70%',
                          boxShadow: '0 1px 2px rgba(0,0,0,0.1)',
                          borderTopLeftRadius: 18,
                          borderTopRightRadius: 4,
                          cursor: 'pointer',
                          transition: 'all 0.2s ease',
                        }}
                        onMouseEnter={(e: React.MouseEvent<HTMLDivElement>) => {
                          (e.currentTarget as HTMLDivElement).style.boxShadow = '0 2px 4px rgba(0,0,0,0.15)';
                        }}
                        onMouseLeave={(e: React.MouseEvent<HTMLDivElement>) => {
                          (e.currentTarget as HTMLDivElement).style.boxShadow = '0 1px 2px rgba(0,0,0,0.1)';
                        }}
                      >
                        <Typography variant="omega" style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word', color: '#fff' }}>
                          {m.content}
                        </Typography>
                      </Box>
                      {isSending && !isExpanded && !isError && (
                        <Typography variant="pi" style={{ fontSize: 11, color: '#8e8ea0', fontStyle: 'italic', marginTop: 2 }}>
                          Sending...
                        </Typography>
                      )}

                      {isError && (
                        <div style={{ marginTop: 4, textAlign: 'right' }}>
                          <Typography variant="pi" style={{ fontSize: 11, color: '#f44336', fontWeight: 700 }}>
                            Error
                          </Typography>
                          <Typography variant="pi" style={{ fontSize: 10, color: '#8e8ea0', display: 'block', fontStyle: 'italic' }}>
                            Try generating a QR code for the bot account: {conversation?.account?.name || 'this bot'}
                          </Typography>
                        </div>
                      )}

                      <div style={{ maxHeight: isExpanded ? 60 : 0, overflow: 'hidden', transition: 'max-height 0.3s ease, opacity 0.3s ease', opacity: isExpanded ? 1 : 0 }}>
                        <Flex gap={2} direction="column" alignItems="flex-end" style={{ paddingTop: 4 }}>
                          <Flex gap={2} alignItems="center">
                            <Typography variant="pi" style={{ fontSize: 11, color: isError ? '#f44336' : (isSending ? '#ffa500' : '#5cb176'), fontWeight: 500 }}>
                              {isError ? 'Error' : (isSending ? 'Sending...' : 'Sent')}
                            </Typography>
                            <Typography variant="pi" textColor="neutral600" style={{ fontSize: 11 }}>
                              {formatDetailedTime(m.datetime)}
                            </Typography>
                          </Flex>
                        </Flex>
                      </div>
                    </div>
                  )}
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