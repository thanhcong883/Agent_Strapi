import React, { useState, useRef, useEffect } from 'react';
import { Box, Flex, Button, Popover, Typography, Divider } from '@strapi/design-system';
import { PaperPlane, Monitor } from '@strapi/icons';
import { useFetchClient } from '@strapi/strapi/admin';
import { PLUGIN_ID } from '../pluginId';
import styled from 'styled-components';

const BotOption = styled(Box)`
  cursor: pointer;
  &:hover {
    background: #f6f6f9;
  }
`;

interface Account {
  id: number;
  name: string;
  account_id: string;
}

interface Platform {
  id: number;
  name: string;
  accounts?: Account[];
}

interface Props {
  conversationId: number;
  onMessageSent?: () => void;
  platform?: Platform | null;
}

const MessageInput: React.FC<Props> = ({ conversationId, onMessageSent, platform }) => {
  const [content, setContent] = useState('');
  const [sending, setSending] = useState(false);
  const [showBotSelector, setShowBotSelector] = useState(false);
  const [selectedBot, setSelectedBot] = useState<Account | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const botButtonRef = useRef<HTMLButtonElement>(null);
  const { post } = useFetchClient();

  // Reset selected bot when platform changes or conversation changes
  useEffect(() => {
    setSelectedBot(null);
  }, [platform?.id, conversationId]);

  useEffect(() => {
    const textarea = textareaRef.current;
    if (textarea) {
      textarea.style.height = 'auto';
      const newHeight = Math.min(textarea.scrollHeight, 120);
      textarea.style.height = `${newHeight}px`;
    }
  }, [content]);

  const accounts = platform?.accounts || [];
  const hasMultipleBots = accounts.length > 1;

  const handleSend = async () => {
    if (!content.trim() || sending) return;

    setSending(true);
    try {
      await post(`/${PLUGIN_ID}/conversations/${conversationId}/messages`, {
        content: content.trim(),
        accountId: selectedBot?.id,
      });
      setContent('');
      if (onMessageSent) onMessageSent();
    } catch (err) {
      console.error('Failed to send message', err);
    } finally {
      setSending(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <Box>
      <Flex gap={2} alignItems="flex-end">
        {hasMultipleBots && (
          <Box position="relative">
            <Button
              ref={botButtonRef}
              variant="tertiary"
              onClick={() => setShowBotSelector((prev) => !prev)}
              size="S"
              style={{ padding: '8px' }}
              title="Select Bot to send from"
            >
              <Monitor />
              {selectedBot && (
                <Box
                  position="absolute"
                  top="-4px"
                  right="-4px"
                  background="primary600"
                  padding="2px 4px"
                  style={{ borderRadius: '10px', fontSize: '8px', color: 'white' }}
                >
                  AI
                </Box>
              )}
            </Button>
            {showBotSelector && (
              <Popover source={botButtonRef} spacing={8} onDismiss={() => setShowBotSelector(false)}>
                <Box padding={2} minWidth="200px">
                  <Typography variant="sigma" textColor="neutral600">Send message as:</Typography>
                  <Box marginTop={2}>
                    <BotOption
                      padding={2}
                      onClick={() => {
                        setSelectedBot(null);
                        setShowBotSelector(false);
                      }}
                      style={{ background: !selectedBot ? '#f0f0ff' : 'transparent' }}
                    >
                      <Typography variant="pi">Default Platform Bot</Typography>
                    </BotOption>
                    <Divider unsetMargin={false} />
                    {accounts.map((acc) => (
                      <BotOption
                        key={acc.id}
                        padding={2}
                        onClick={() => {
                          setSelectedBot(acc);
                          setShowBotSelector(false);
                        }}
                        style={{ background: selectedBot?.id === acc.id ? '#f0f0ff' : 'transparent' }}
                      >
                        <Flex direction="column" alignItems="flex-start">
                          <Typography variant="pi" fontWeight="bold">{acc.name}</Typography>
                          <Typography variant="pi" textColor="neutral600">{acc.account_id}</Typography>
                        </Flex>
                      </BotOption>
                    ))}
                  </Box>
                </Box>
              </Popover>
            )}
          </Box>
        )}
        <Box flex="1">
          <textarea
            ref={textareaRef}
            placeholder="Type a message..."
            value={content}
            onChange={(e) => setContent(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={sending}
            style={{
              width: '100%',
              minHeight: '40px',
              maxHeight: '120px',
              padding: '10px 12px',
              border: '1px solid #dcdce4',
              borderRadius: '8px',
              resize: 'none',
              fontFamily: 'inherit',
              fontSize: '14px',
              lineHeight: '1.4',
              overflow: 'hidden',
              transition: 'border-color 0.2s',
            }}
            onFocus={(e) => (e.target.style.borderColor = '#4945ff')}
            onBlur={(e) => (e.target.style.borderColor = '#dcdce4')}
          />
        </Box>
        <Button
          onClick={handleSend}
          disabled={!content.trim() || sending}
          startIcon={<PaperPlane />}
        >
          {sending ? 'Sending...' : 'Send'}
        </Button>
      </Flex>
      {selectedBot && (
        <Box marginTop={1}>
          <Typography variant="pi" textColor="primary600">
            Sending as: <strong>{selectedBot.name}</strong>
          </Typography>
        </Box>
      )}
    </Box>
  );
};

export default MessageInput;