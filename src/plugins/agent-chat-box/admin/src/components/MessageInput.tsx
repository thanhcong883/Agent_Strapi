import React, { useState, useRef, useEffect } from 'react';
import { Box, Flex, Button } from '@strapi/design-system';
import { PaperPlane } from '@strapi/icons';
import { useFetchClient } from '@strapi/strapi/admin';
import { PLUGIN_ID } from '../pluginId';

interface Props {
  conversation: { id: number };
  onMessageSent?: () => void;
}

const MessageInput: React.FC<Props> = ({ conversation, onMessageSent }) => {
  const [content, setContent] = useState('');
  const [sending, setSending] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const { post } = useFetchClient();

  const conversationId = conversation.id;

  useEffect(() => {
    const textarea = textareaRef.current;
    if (textarea) {
      textarea.style.height = 'auto';
      const newHeight = Math.min(textarea.scrollHeight, 120);
      textarea.style.height = `${newHeight}px`;
    }
  }, [content]);

  useEffect(() => {
    textareaRef.current?.focus();
  }, [conversation.id]);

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
      // Re-focus the textarea so the user can keep typing immediately
      setTimeout(() => {
        textareaRef.current?.focus();
      }, 0);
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
    </Box>
  );
};

export default MessageInput;