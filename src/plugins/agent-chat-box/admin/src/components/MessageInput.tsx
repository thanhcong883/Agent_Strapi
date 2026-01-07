import React, { useState } from 'react';
import { Box, Flex, Textarea, Button } from '@strapi/design-system';
import { PaperPlane } from '@strapi/icons';
import { useFetchClient } from '@strapi/strapi/admin';
import { PLUGIN_ID } from '../pluginId';

interface Props {
  conversationId: number;
  onMessageSent?: () => void;
}

const MessageInput: React.FC<Props> = ({ conversationId, onMessageSent }) => {
  const [content, setContent] = useState('');
  const [sending, setSending] = useState(false);
  const { post } = useFetchClient();

  const handleSend = async () => {
    if (!content.trim() || sending) return;

    setSending(true);
    try {
      await post(`/${PLUGIN_ID}/conversations/${conversationId}/messages`, {
        content: content.trim(),
      });
      setContent('');
      if (onMessageSent) onMessageSent();
    } catch (err) {
      console.error('Failed to send message', err);
    } finally {
      setSending(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <Box padding={3}>
      <Flex gap={2} alignItems="flex-end">
        <Box flex="1">
          <Textarea
            placeholder="Type a message... (Enter to send, Shift+Enter for new line)"
            value={content}
            onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setContent(e.target.value)}
            onKeyPress={handleKeyPress}
            disabled={sending}
            style={{
              minHeight: '60px',
              resize: 'none',
              borderRadius: '8px',
            }}
          />
        </Box>
        <Button
          onClick={handleSend}
          disabled={!content.trim() || sending}
          startIcon={<PaperPlane />}
          size="L"
        >
          {sending ? 'Sending...' : 'Send'}
        </Button>
      </Flex>
    </Box>
  );
};

export default MessageInput;