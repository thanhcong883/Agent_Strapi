import React, { useEffect, useState } from 'react';
import { Page, Layouts } from '@strapi/strapi/admin';
import { Box, Flex, Typography } from '@strapi/design-system';
import { useFetchClient } from '@strapi/strapi/admin';
import PlatformSelector from '../components/PlatformSelector';
import ConversationsList from '../components/ConversationsList';
import MessagesPanel from '../components/MessagesPanel';
import MessageInput from '../components/MessageInput';
import { PLUGIN_ID } from '../pluginId';

interface Platform { id: number; name: string; }
interface Conversation { id: number; title?: string | null; }

const HomePage = () => {
  const [platforms, setPlatforms] = useState<Platform[]>([]);
  const [selectedPlatform, setSelectedPlatform] = useState<Platform | null>(null);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(null);
  const [loadingPlatforms, setLoadingPlatforms] = useState(true);
  const [loadingConversations, setLoadingConversations] = useState(false);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const { get } = useFetchClient();

  useEffect(() => {
    loadPlatforms();
  }, []);

  useEffect(() => {
    if (selectedPlatform) {
      loadConversations(selectedPlatform.id);
    }
  }, [selectedPlatform]);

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

  const loadConversations = async (platformId: number) => {
    setLoadingConversations(true);
    setConversations([]);
    setSelectedConversation(null);
    try {
      const res = await get(`/${PLUGIN_ID}/conversations?platformId=${platformId}`);
      const data = res?.data?.data || res?.data || [];
      setConversations(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Failed to load conversations', err);
    } finally {
      setLoadingConversations(false);
    }
  };

  const handleMessageSent = () => {
    setRefreshTrigger((prev) => prev + 1);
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
          {/* Header with Platform Selector */}
          <Box
            padding={4}
            background="neutral0"
            shadow="tableShadow"
            style={{
              flexShrink: 0,
              zIndex: 2,
              borderBottom: '1px solid #dcdce4',
            }}
          >
            <PlatformSelector
              platforms={platforms}
              selectedPlatform={selectedPlatform}
              onSelect={setSelectedPlatform}
              loading={loadingPlatforms}
            />
          </Box>

          {/* Main Chat Layout - 2 columns */}
          <Flex
            alignItems="stretch"
            style={{
              flex: 1,
              overflow: 'hidden',
              height: '100%',
            }}
          >
            {/* Left Sidebar - Conversations */}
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

            {/* Right Panel - Messages */}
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
                  {/* Messages Area */}
                  <Box
                    style={{
                      flex: 1,
                      overflowY: 'auto',
                      position: 'relative',
                    }}
                  >
                    <MessagesPanel
                      conversation={selectedConversation}
                      refreshTrigger={refreshTrigger}
                    />
                  </Box>

                  {/* Message Input */}
                  <Box
                    padding={4}
                    background="neutral0"
                    style={{
                      borderTop: '1px solid #dcdce4',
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
                    <Typography variant="beta" textColor="neutral800" marginBottom={2}>
                      Select a conversation
                    </Typography>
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

export default HomePage;