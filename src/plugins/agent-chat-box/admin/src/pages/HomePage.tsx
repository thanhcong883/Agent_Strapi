import React, { useEffect, useState } from 'react';
import { Page, Layouts } from '@strapi/strapi/admin';
import { Box, Flex, Typography } from '@strapi/design-system';
import { useFetchClient } from '@strapi/strapi/admin';
import PlatformSelector from '../components/PlatformSelector';
import ConversationsList from '../components/ConversationsList';
import MessagesPanel from '../components/MessagesPanel';
import MessageInput from '../components/MessageInput';
import { PLUGIN_ID } from '../pluginId';
import { useNotifications } from '../contexts/NotificationContext';
import AgentControl from '../components/AgentControl';
import { Divider } from '@strapi/design-system';
import { getGlobalSocket, setPlatformMapping } from '../utils/globalNotifications';

interface Platform { id: number; name: string; }
interface Conversation { id: number; title?: string | null; }

const HomePageContent = () => {
  const [platforms, setPlatforms] = useState<Platform[]>([]);
  const [selectedPlatform, setSelectedPlatform] = useState<Platform | null>(null);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(null);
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
      console.log(' HomePage: Syncing unread counts starting...');
      const res = await get(`/${PLUGIN_ID}/unread-counts`);
      console.log(' HomePage: Syncing unread counts response raw:', res);

      const { conversationPlatforms, platformUnreads } = res?.data || {};

      console.log(' HomePage: Extracted Data:', { conversationPlatforms, platformUnreads });

      if (conversationPlatforms && Object.keys(conversationPlatforms).length > 0) {
        setPlatformMapping(conversationPlatforms);
      } else {
        console.warn(' HomePage: Received empty conversationPlatforms mapping from server');
      }

      if (platformUnreads) {
        setPlatformUnreads(platformUnreads);
      }
    } catch (err) {
      console.error(' HomePage: Failed to sync unread counts', err);
    }
  };

  useEffect(() => {
    if (selectedPlatform) {
      loadConversations(selectedPlatform.id);
    }
  }, [selectedPlatform]);

  // Real-time conversation updates via WebSocket
  useEffect(() => {
    if (!selectedPlatform) return;

    const socket = getGlobalSocket();
    if (!socket) return;

    const handleNewMessageGlobal = () => {
      console.log('📡 HomePage: New message detected, refreshing conversation list');
      loadConversations(selectedPlatform.id, true);
    };

    socket.on('message:new', handleNewMessageGlobal);

    return () => {
      socket.off('message:new', handleNewMessageGlobal);
    };
  }, [selectedPlatform?.id]);

  useEffect(() => {
    const handlePlatformUnread = (e: any) => {
      console.log(' HomePage: Received platform unread update:', e.detail);
      setPlatformUnreads(e.detail || {});
    };
    window.addEventListener('agent-chat-box:platform-unread-changed', handlePlatformUnread);
    return () => window.removeEventListener('agent-chat-box:platform-unread-changed', handlePlatformUnread);
  }, []);

  useEffect(() => {
    if (selectedConversation) {
      console.log(' User opened conversation:', selectedConversation.id);
      setCurrentConversation(selectedConversation.id);
    } else {
      setCurrentConversation(null);
    }

    return () => {
      setCurrentConversation(null);
    };
  }, [selectedConversation, setCurrentConversation]);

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

  const loadConversations = async (platformId: number, silent = false) => {
    if (!silent) {
      setLoadingConversations(true);
      setConversations([]);
      setSelectedConversation(null);
    }

    try {
      const res = await get(`/${PLUGIN_ID}/conversations?platformId=${platformId}`);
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
      loadConversations(selectedPlatform.id, true);
    }
  };

  const handleMessageSent = () => {
    if (selectedPlatform) {
      loadConversations(selectedPlatform.id, true);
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
          <Box
            background="neutral0"
            shadow="tableShadow"
            style={{
              flexShrink: 0,
              zIndex: 2,
              borderBottom: '1px solid #4a4a6a',
            }}
          >
            <Box padding={3}>
              <Box marginBottom={3}>
                <PlatformSelector
                  platforms={platforms}
                  selectedPlatform={selectedPlatform}
                  onSelect={setSelectedPlatform}
                  loading={loadingPlatforms}
                  platformUnreads={platformUnreads}
                />
              </Box>

              <Divider />

              <Box marginTop={3}>
                <AgentControl
                  conversation={selectedConversation}
                  onUpdate={handleAgentUpdate}
                />
              </Box>
            </Box>
          </Box>

          <Flex
            alignItems="stretch"
            style={{
              flex: 1,
              overflow: 'hidden',
              height: '100%',
            }}
          >
            {/* Conversations List */}
            <Box
              style={{
                width: '360px',
                borderRight: '1px solid #dcdce4',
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

            {/* Main Chat Area */}
            <Box
              style={{
                flex: 1,
                display: 'flex',
                flexDirection: 'column',
                background: '#f6f6f9',
                height: '100%',
                overflow: 'hidden',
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
                    padding={3}
                    background="neutral0"
                    style={{
                      borderTop: '1px solid #4a4a6a',
                      flexShrink: 0,
                    }}
                  >
                    <MessageInput
                      conversationId={selectedConversation.id}
                      onMessageSent={handleMessageSent}
                    />
                  </Box>
                </>
              ) : (
                <Flex
                  justifyContent="center"
                  alignItems="center"
                  direction="column"
                  style={{ height: '100%' }}
                >
                  <Box style={{ textAlign: 'center' }}>
                    <Typography variant="omega" textColor="neutral600">
                      Choose a conversation from the list to start chatting
                    </Typography>
                  </Box>
                </Flex>
              )}
            </Box>
          </Flex>
        </Box>
      </Page.Main>
    </Layouts.Root>
  );
};

export default HomePageContent;