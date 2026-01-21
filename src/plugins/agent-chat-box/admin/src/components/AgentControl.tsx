import React, { useEffect, useRef, useState } from 'react';
import { Box, Flex, Typography, Button, Badge } from '@strapi/design-system';
import { PLUGIN_ID } from '../pluginId';

interface Conversation {
  id: number;
  title?: string | null;
  use_agent?: boolean;
  time_to_use_agent?: string | null;
}

interface Props {
  conversation: Conversation | null;
  onUpdate?: () => void;
}

const AgentControl: React.FC<Props> = ({ conversation, onUpdate }) => {
  const [localIsActive, setLocalIsActive] = useState<boolean>(conversation?.use_agent ?? false);
  const [timeRemaining, setTimeRemaining] = useState<string>('00:00:00');
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    setLocalIsActive(conversation?.use_agent ?? false);
  }, [conversation?.id, conversation?.use_agent]);

  useEffect(() => {
    // clear existing timer
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }

    if (!localIsActive) {
      setTimeRemaining('00:00:00');
      return;
    }

    if (!conversation?.time_to_use_agent) {
      setTimeRemaining('00:00:00');
      return;
    }

    // parse target time
    const targetTs = Date.parse(conversation.time_to_use_agent);
    if (Number.isNaN(targetTs)) {
      setTimeRemaining('00:00:00');
      return;
    }

    const tick = () => {
      const now = Date.now();
      const diff = targetTs - now;

      if (diff <= 0) {
        setTimeRemaining('00:00:00');
        if (timerRef.current) {
          window.clearInterval(timerRef.current);
          timerRef.current = null;
        }
        return;
      }

      const hours = Math.floor(diff / (1000 * 60 * 60));
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((diff % (1000 * 60)) / 1000);

      setTimeRemaining(
        [hours, minutes, seconds].map((n) => String(n).padStart(2, '0')).join(':')
      );
    };

    tick();
    timerRef.current = window.setInterval(tick, 1000);

    return () => {
      if (timerRef.current) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [localIsActive, conversation?.time_to_use_agent]);

  const handleToggleAgent = () => {

    // purely UI toggle, no API call
    setLocalIsActive((s) => !s);

    if (onUpdate) {
      try {
        onUpdate();
      } catch (err) {
        // ignore
      }
    }
  };

  if (!conversation) {
    return (
      <Flex gap={2} alignItems="center">
        <Typography variant="sigma" textColor="neutral500" style={{ fontSize: '12px' }}>
          AI Agent:
        </Typography>
        <Typography variant="pi" textColor="neutral400" style={{ fontSize: '12px' }}>
          Select a conversation
        </Typography>
      </Flex>
    );
  }

  const isActive = localIsActive;

  return (
    <Flex gap={3} alignItems="center">
      <Typography variant="sigma" style={{ fontSize: '12px', whiteSpace: 'nowrap' }}>
        AI Agent:
      </Typography>

      {isActive ? (
        <Badge active size="S">
          <Flex gap={1} alignItems="center">
            <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#5cb176' }} />
            <span style={{ fontSize: '11px' }}>Active</span>
          </Flex>
        </Badge>
      ) : (
        <Badge size="S">
          <Flex gap={1} alignItems="center">
            <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#8e8ea0' }} />
            <span style={{ fontSize: '11px' }}>Off</span>
          </Flex>
        </Badge>
      )}

      {isActive && (
        <Box padding={1} paddingLeft={2} paddingRight={2} background="primary100" hasRadius style={{ display: 'inline-block' }}>
          <Typography style={{ fontSize: '14px', fontWeight: 'bold', fontFamily: 'monospace', color: '#4945ff', letterSpacing: '1px' }}>
            {timeRemaining}
          </Typography>
        </Box>
      )}

      <Button
        onClick={handleToggleAgent}
        variant={isActive ? 'danger-light' : 'success-light'}
        size="S"
        style={{ fontSize: '12px', padding: '4px 12px', height: '28px' }}
      >
        {isActive ? 'Turn Off' : 'Turn On'}
      </Button>
    </Flex>
  );
};

export default AgentControl;
