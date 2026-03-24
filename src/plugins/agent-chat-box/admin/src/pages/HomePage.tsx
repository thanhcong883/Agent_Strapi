import React, { useEffect, useState } from 'react';
import { Page, Layouts } from '@strapi/strapi/admin';
import { Box, Flex, Typography, Button } from '@strapi/design-system';
import { Message, ChartPie, ArrowLeft } from '@strapi/icons';
import { useFetchClient } from '@strapi/strapi/admin';
import PlatformSelector from '../components/PlatformSelector';
import ConversationsList from '../components/ConversationsList';
import MessagesPanel from '../components/MessagesPanel';
import MessageInput from '../components/MessageInput';
import BotSelector from '../components/BotSelector';
import { PLUGIN_ID } from '../pluginId';
import { useNotifications } from '../contexts/NotificationContext';
import AgentControl from '../components/AgentControl';
import StatisticsDashboard from '../components/StatisticsDashboard';
import { getGlobalSocket, setPlatformMapping } from '../utils/globalNotifications';
import { useIsMobile } from '../utils/useMediaQuery';

interface Platform { id: number; name: string; }
interface Conversation { id: number; title?: string | null; }

const HomePageContent = () => {
  const isMobile = useIsMobile();
  const [view, setView] = useState<'chat' | 'stats'>('chat');
  const [platforms, setPlatforms] = useState<Platform[]>([]);
  const [selectedPlatform, setSelectedPlatform] = useState<Platform | null>(null);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(null);
  const [selectedAccountId, setSelectedAccountId] = useState<string | null>(null);
  const [loadingPlatforms, setLoadingPlatforms] = useState(true);
  const [loadingConversations, setLoadingConversations] = useState(false);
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
    loadPlatforms();
    syncUnreadCounts();
  }, []);

  const syncUnreadCounts = async () => {
    try {
      const res = await get(`/${PLUGIN_ID}/unread-counts`);
      const { conversationPlatforms, platformUnreads } = res?.data || {};
      if (conversationPlatforms && Object.keys(conversationPlatforms).length > 0) {
        setPlatformMapping(conversationPlatforms);
      }
      if (platformUnreads) {
        setPlatformUnreads(platformUnreads);
      }
    } catch (err) {
      console.error(' HomePage: Failed to sync unread counts', err);
    }
  };

  useEffect(() => {
    if (selectedPlatform && view === 'chat') {
      loadConversations(selectedPlatform.id, selectedAccountId);
    }
  }, [selectedPlatform, selectedAccountId, view]);

  // Real-time conversation updates via WebSocket
  useEffect(() => {
    if (!selectedPlatform || view !== 'chat') return;

    const socket = getGlobalSocket();
    if (!socket) return;

    const handleNewMessageGlobal = () => {
      loadConversations(selectedPlatform.id, selectedAccountId, true);
    };

    socket.on('message:new', handleNewMessageGlobal);
    return () => {
      socket.off('message:new', handleNewMessageGlobal);
    };
  }, [selectedPlatform?.id, view]);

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

  const loadPlatforms = async () => {
    setLoadingPlatforms(true);
    try {
      const res = await get(`/${PLUGIN_ID}/platforms`);
      const data = res?.data?.data || res?.data || [];
      setPlatforms(Array.isArray(data) ? data : []);
      if (data.length > 0) setSelectedPlatform(data[0]);
    } catch (err) {
      console.error('Failed to load platforms', err);
    } finally {
      setLoadingPlatforms(false);
    }
  };

  const loadConversations = async (platformId: number, accountId: string | null = null, silent = false) => {
    if (!silent) {
      setLoadingConversations(true);
      setConversations([]);
      if (!isMobile) setSelectedConversation(null);
    }

    try {
      const accountQuery = accountId ? `&accountId=${accountId}` : '';
      const res = await get(`/${PLUGIN_ID}/conversations?platformId=${platformId}${accountQuery}`);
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
    if (selectedPlatform) {
      loadConversations(selectedPlatform.id, selectedAccountId, true);
    }
  };

  const handleMessageSent = () => {
    if (selectedPlatform) {
      loadConversations(selectedPlatform.id, selectedAccountId, true);
    }
  };

  return (
    <Layouts.Root>
      <Page.Main>
        <Box
          background="neutral100"
          style={{
            height: 'calc(100vh - 60px)',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
          }}
        >
          {/* Top Header Section */}
          <Box
            background="neutral0"
            shadow="tableShadow"
            style={{
              flexShrink: 0,
              zIndex: 10,
              borderBottom: '1px solid #dcdce4',
              padding: isMobile ? '8px 12px' : '12px 24px',
            }}
          >
            <Flex justifyContent="space-between" alignItems="center" direction={isMobile && view === 'chat' && selectedConversation ? 'column' : 'row'} gap={isMobile ? 2 : 0}>
              <Flex gap={isMobile ? 2 : 4} alignItems="center" style={{ width: isMobile ? '100%' : 'auto' }}>
                {isMobile && view === 'chat' && selectedConversation && (
                  <Button
                    variant="tertiary"
                    onClick={() => setSelectedConversation(null)}
                    startIcon={<ArrowLeft />}
                    size="S"
                    style={{ padding: '4px 8px' }}
                  />
                )}

                {/* Platform Selector and Stats Toggle */}
                <Flex gap={2} alignItems="center" style={{ flex: isMobile ? 1 : 'none' }}>
                  <PlatformSelector
                    platforms={platforms}
                    selectedPlatform={selectedPlatform}
                    onSelect={(p) => {
                      setSelectedPlatform(p);
                      setSelectedAccountId(null);
                      setView('chat');
                      setSelectedConversation(null);
                    }}
                    loading={loadingPlatforms}
                    platformUnreads={platformUnreads}
                  />

                  {selectedPlatform && (selectedPlatform as any).accounts?.length > 1 && (
                    <Box style={{ minWidth: '150px' }}>
                      <BotSelector
                        accounts={(selectedPlatform as any).accounts || []}
                        selectedAccountId={selectedAccountId}
                        onSelect={setSelectedAccountId}
                      />
                    </Box>
                  )}

                  {/* Vertical Separator */}
                  <Box
                    style={{
                      width: '1px',
                      height: '24px',
                      background: '#dcdce4',
                      margin: isMobile ? '0 4px' : '0 12px',
                      opacity: 0.5
                    }}
                  />

                  {/* Switch to Stats Button */}
                  <Button
                    variant={view === 'stats' ? 'default' : 'tertiary'}
                    startIcon={<ChartPie />}
                    onClick={() => setView(view === 'stats' ? 'chat' : 'stats')}
                    size="S"
                  >
                    {!isMobile ? (view === 'stats' ? 'Back to Chat' : 'Analytics') : ''}
                  </Button>
                </Flex>
              </Flex>

              {view === 'chat' && selectedConversation && (
                <Box style={{ maxWidth: '100%', width: isMobile ? '100%' : 'auto' }}>
                  <AgentControl
                    conversation={selectedConversation}
                    onUpdate={handleAgentUpdate}
                  />
                </Box>
              )}
            </Flex>
          </Box>

          {/* Main Content Area */}
          <Box style={{ flex: 1, overflow: 'hidden', position: 'relative' }}>
            {view === 'chat' ? (
              <Flex
                alignItems="stretch"
                style={{
                  height: '100%',
                  overflow: 'hidden',
                }}
              >
                {/* Conversations List */}
                {(!isMobile || !selectedConversation) && (
                  <Box
                    style={{
                      width: isMobile ? '100%' : '360px',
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

                {/* Main Chat Area */}
                {(!isMobile || selectedConversation) && (
                  <Box
                    style={{
                      flex: 1,
                      display: 'flex',
                      flexDirection: 'column',
                      background: '#f6f6f9',
                      height: '100%',
                      overflow: 'hidden',
                      width: isMobile ? '100%' : 'auto',
                    }}
                  >
                    {selectedConversation ? (
                      <>
                        {/* Messages Panel */}
                        <Box
                          style={{
                            flex: 1,
                            overflowY: 'auto',
                            position: 'relative',
                          }}
                        >
                          <MessagesPanel
                            conversation={selectedConversation}
                          />
                        </Box>

                        {/* Message Input */}
                        <Box
                          padding={isMobile ? 2 : 3}
                          background="neutral0"
                          style={{
                            borderTop: '1px solid #dcdce4',
                            flexShrink: 0,
                          }}
                        >
                          <MessageInput
                            conversationId={selectedConversation.id}
                            onMessageSent={handleMessageSent}
                            platform={selectedPlatform}
                          />
                        </Box>
                      </>
                    ) : (
                      !isMobile && (
                        <Flex
                          justifyContent="center"
                          alignItems="center"
                          direction="column"
                          style={{ height: '100%' }}
                        >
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
              </Flex>
            ) : (
              <Box style={{ height: '100%', overflowY: 'auto', background: '#f6f6f9' }}>
                {/* Statistics View */}
                <StatisticsDashboard />
              </Box>
            )}
          </Box>
        </Box>
      </Page.Main>
    </Layouts.Root>
  );
};

export default HomePageContent;