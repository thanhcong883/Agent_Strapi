import React, { useEffect, useState } from 'react';
import { Page, Layouts } from '@strapi/strapi/admin';
import { Box, Flex, Typography, Button } from '@strapi/design-system';
import { Message, ArrowLeft } from '@strapi/icons';
import { useFetchClient } from '@strapi/strapi/admin';
import ConversationsList from '../components/ConversationsList';
import MessagesPanel from '../components/MessagesPanel';
import MessageInput from '../components/MessageInput';
import { PLUGIN_ID } from '../pluginId';
import { useNotifications } from '../contexts/NotificationContext';
import StatisticsDashboard from '../components/StatisticsDashboard';
import { getGlobalSocket, setPlatformMapping } from '../utils/globalNotifications';
import { useIsMobile } from '../utils/useMediaQuery';

import { useLocation } from 'react-router-dom';

interface Platform { id: number; name: string; }
interface Conversation { id: number; title?: string | null; }

interface Props {
  initialView?: 'chat' | 'stats';
}

const HomePageContent: React.FC<Props> = ({ initialView = 'chat' }) => {
  const isMobile = useIsMobile();
  const location = useLocation();
  const [view, setView] = useState<'chat' | 'stats'>(initialView);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(null);
  const [loadingConversations, setLoadingConversations] = useState(false);

  // Sync view with URL path
  useEffect(() => {
    if (location.pathname.includes('/statistics')) {
      setView('stats');
    } else {
      setView('chat');
    }
  }, [location.pathname]);

  const [platformUnreads, setPlatformUnreads] = useState<Record<number, number>>(() => {
    try {
      const saved = localStorage.getItem('agent-chat-box:platform-unread-counts');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const { get } = useFetchClient();
  const { setCurrentConversation } = useNotifications();

  useEffect(() => {
    if (view === 'chat') {
      loadConversations();
    }
    syncUnreadCounts();
  }, [view]);

  const syncUnreadCounts = async () => {
    try {
      const res = await get(`/${PLUGIN_ID}/unread-counts`);
      const { conversationPlatforms, platformUnreads: unreads } = res?.data || {};
      if (conversationPlatforms && Object.keys(conversationPlatforms).length > 0) {
        setPlatformMapping(conversationPlatforms);
      }
      if (unreads) {
        setPlatformUnreads(unreads);
      }
    } catch (err) {
      console.error(' HomePage: Failed to sync unread counts', err);
    }
  };

  // Real-time conversation updates via WebSocket
  useEffect(() => {
    if (view !== 'chat') return;

    const socket = getGlobalSocket();
    if (!socket) return;

    const handleNewMessageGlobal = () => {
      loadConversations(true);
    };

    socket.on('message:new', handleNewMessageGlobal);
    return () => {
      socket.off('message:new', handleNewMessageGlobal);
    };
  }, [view]);

  useEffect(() => {
    const handlePlatformUnread = (e: any) => {
      setPlatformUnreads(e.detail || {});
    };
    window.addEventListener('agent-chat-box:platform-unread-changed', handlePlatformUnread);
    return () => window.removeEventListener('agent-chat-box:platform-unread-changed', handlePlatformUnread);
  }, []);

  useEffect(() => {
    if (selectedConversation && view === 'chat') {
      setCurrentConversation(selectedConversation.id);
    } else {
      setCurrentConversation(null);
    }
    return () => {
      setCurrentConversation(null);
    };
  }, [selectedConversation, setCurrentConversation, view]);

  const loadConversations = async (silent = false) => {
    if (!silent) {
      setLoadingConversations(true);
      setConversations([]);
      if (!isMobile) setSelectedConversation(null);
    }

    try {
      const res = await get(`/${PLUGIN_ID}/conversations`);
      const data = res?.data?.data || res?.data || [];
      setConversations(Array.isArray(data) ? data : []);

      if (selectedConversation) {
        const updated = data.find((c: any) => c.id === selectedConversation.id);
        if (updated) {
          setSelectedConversation(updated);
        }
      }
    } catch (err) {
      console.error('Failed to load conversations', err);
    } finally {
      if (!silent) setLoadingConversations(false);
    }
  };

  const handleAgentUpdate = () => {
    loadConversations(true);
  };

  const handleMessageSent = () => {
    loadConversations(true);
  };

  return (
    <Layouts.Root>
      <Page.Main>
        <style>
          {`
            /* 1. Reset the specific container from DevTools */
            [data-strapi-main-content="true"] {
              padding: 0 !important;
              margin: 0 !important;
              height: 100vh !important;
              overflow: hidden !important;
            }

            /* 2. Global Lock for Strapi Framework */
            html, body, #strapi, #strapi > div, #strapi > div > div, main {
              height: 100% !important;
              max-height: 100vh !important;
              overflow: hidden !important;
              margin: 0 !important;
              padding: 0 !important;
              background: var(--strapi-colors-neutral0, #ffffff) !important;
            }
          `}
        </style>
        <Box
          background="neutral0"
          style={{
            height: '100dvh', // Use dynamic viewport height
            width: '100%',
            display: 'flex',
            flexDirection: 'row',
            overflow: 'hidden',
          }}
        >
          {view === 'chat' ? (
            <>
              {/* Conversations List (30%) */}
              {(!isMobile || !selectedConversation) && (
                <Box
                  style={{
                    width: isMobile ? '100%' : '30%',
                    borderRight: isMobile ? 'none' : '1px solid #dcdce4',
                    background: '#ffffff',
                    display: 'flex',
                    flexDirection: 'column',
                    height: '100%',
                  }}
                >
                  <ConversationsList
                    conversations={conversations}
                    loading={loadingConversations}
                    selectedConversation={selectedConversation}
                    onSelectConversation={setSelectedConversation}
                  />
                </Box>
              )}

              {/* Main Chat Area (70%) */}
              {(!isMobile || selectedConversation) && (
                <Box
                  style={{
                    flex: isMobile ? 1 : '0 0 70%',
                    display: 'flex',
                    flexDirection: 'column',
                    background: '#f6f6f9',
                    height: '100%',
                    overflow: 'hidden',
                  }}
                >
                  {isMobile && selectedConversation && (
                    <Box padding={2} background="neutral0" style={{ borderBottom: '1px solid #dcdce4' }}>
                      <Button
                        variant="tertiary"
                        onClick={() => setSelectedConversation(null)}
                        startIcon={<ArrowLeft />}
                        size="S"
                      >
                        Back
                      </Button>
                    </Box>
                  )}

                  {selectedConversation ? (
                    <>
                      {/* Messages Panel */}
                      <Box style={{ flex: 1, overflowY: 'auto', position: 'relative' }}>
                        <MessagesPanel conversation={selectedConversation} />
                      </Box>

                      {/* Message Input */}
                      <Box
                        padding={isMobile ? 2 : 3}
                        background="neutral0"
                        style={{ borderTop: '1px solid #dcdce4', flexShrink: 0 }}
                      >
                        <MessageInput
                          conversation={selectedConversation}
                          onMessageSent={handleMessageSent}
                        />
                      </Box>
                    </>
                  ) : (
                    !isMobile && (
                      <Flex justifyContent="center" alignItems="center" direction="column" style={{ height: '100%' }}>
                        <Box style={{ textAlign: 'center' }}>
                          <Message width="64px" height="64px" color="#dcdce4" />
                          <Typography variant="omega" textColor="neutral600" display="block" marginTop={4}>
                            Choose a conversation from the list to start chatting
                          </Typography>
                        </Box>
                      </Flex>
                    )
                  )}
                </Box>
              )}
            </>
          ) : (
            <Box style={{ flex: 1, overflowY: 'auto', background: '#f6f6f9' }}>
              <StatisticsDashboard />
            </Box>
          )}
        </Box>
      </Page.Main>
    </Layouts.Root>
  );
};

export default HomePageContent;