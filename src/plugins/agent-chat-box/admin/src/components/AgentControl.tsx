import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Box,
  Flex,
  Typography,
  Button,
  Badge,
  NumberInput,
} from '@strapi/design-system';
import { useFetchClient } from '@strapi/strapi/admin';
import { Cog } from '@strapi/icons';
import { PLUGIN_ID } from '../pluginId';

interface Conversation {
  id: number;
  title?: string | null;
  use_agent?: boolean;
  time_to_use_agent?: any;
  [k: string]: any;
}

interface Props {
  conversation: Conversation | null;
  onUpdate?: () => void;
}

const SimpleModal: React.FC<{
  title?: string;
  onClose: () => void;
  footer?: React.ReactNode;
  children?: React.ReactNode;
}> = ({ title, onClose, footer, children }) => {
  const elRef = useRef<HTMLDivElement | null>(null);
  if (!elRef.current) elRef.current = document.createElement('div');

  useEffect(() => {
    const el = elRef.current!;
    document.body.appendChild(el);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.removeChild(el);
    };
  }, [onClose]);

  const modal = (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
      role="dialog"
      aria-modal="true"
    >
      <div
        onClick={onClose}
        style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.45)' }}
      />
      <div style={{ position: 'relative', zIndex: 10000, width: 520 }}>
        <Box padding={4} background="neutral0" hasRadius shadow="tableShadow">
          <Flex direction="column" alignItems="stretch" gap={3}>
            <Flex justifyContent="space-between" alignItems="center">
              <Typography as="h2">{title}</Typography>
            </Flex>

            <div>{children}</div>

            {footer && <div>{footer}</div>}
          </Flex>
        </Box>
      </div>
    </div>
  );

  return createPortal(modal, elRef.current);
};

const pad2 = (n: number) => String(n).padStart(2, '0');
const formatMMSS = (totalSeconds: number) => {
  if (!Number.isFinite(totalSeconds) || totalSeconds <= 0) return '00:00';
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = Math.floor(totalSeconds % 60);
  return `${pad2(minutes)}:${pad2(seconds)}`;
};

const AgentControl: React.FC<Props> = ({ conversation, onUpdate }) => {
  const { put } = useFetchClient();

  const [localIsActive, setLocalIsActive] = useState<boolean>(conversation?.use_agent ?? false);

  const [toggleLoading, setToggleLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [minutes, setMinutes] = useState<number>(0);
  const [seconds, setSeconds] = useState<number>(0);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setLocalIsActive(conversation?.use_agent ?? false);
    const t = conversation?.time_to_use_agent;
    const asNum = Number(t);
    if (!Number.isNaN(asNum) && asNum > 0) {
      setMinutes(Math.floor(asNum / 60));
      setSeconds(Math.floor(asNum % 60));
    } else {
      setMinutes(0);
      setSeconds(0);
    }
  }, [conversation?.id, conversation?.use_agent, conversation?.time_to_use_agent]);

  const handleToggleAgent = async () => {
    if (!conversation || typeof conversation.id === 'undefined') return;

    const convId = conversation.id;
    const nextValue = !localIsActive;
    setToggleLoading(true);

    try {
      const configured = (() => {
        const t = conversation?.time_to_use_agent;
        if (t == null || t === '') return 0;
        const asNum = Number(t);
        if (!Number.isNaN(asNum)) return Math.max(0, Math.floor(asNum));
        return 0;
      })();

      const payload: any = {
        use_agent: nextValue,
        time_to_use_agent: configured,
      };

      await put(`/${PLUGIN_ID}/conversations/${convId}/agent`, payload);

      setLocalIsActive(nextValue);

      if (onUpdate) {
        try {
          onUpdate();
        } catch {}
      }
    } catch (err) {
      console.error('Failed to update agent status', err);
    } finally {
      setToggleLoading(false);
    }
  };

  const openEdit = () => {
    const t = conversation?.time_to_use_agent;
    const asNum = Number(t);
    if (!Number.isNaN(asNum) && asNum > 0) {
      setMinutes(Math.floor(asNum / 60));
      setSeconds(Math.floor(asNum % 60));
    } else {
      setMinutes(0);
      setSeconds(0);
    }
    setIsOpen(true);
  };

  const closeEdit = () => setIsOpen(false);

  const saveEdit = async () => {
    if (!conversation || typeof conversation.id === 'undefined') {
      setIsOpen(false);
      return;
    }
    setSaving(true);
    try {
      const totalSeconds = Math.max(0, Math.floor((minutes || 0) * 60 + (seconds || 0)));
      const payload: any = {
        time_to_use_agent: totalSeconds,
        use_agent: conversation.use_agent ?? false,
      };

      await put(`/${PLUGIN_ID}/conversations/${conversation.id}/agent`, payload);

      setIsOpen(false);
      if (onUpdate) onUpdate();
    } catch (err) {
      console.error('Failed to save time_to_use_agent', err);
    } finally {
      setSaving(false);
    }
  };

  const configuredSeconds = (() => {
    const t = conversation?.time_to_use_agent;
    if (t == null || t === '') return 0;
    const asNum = Number(t);
    if (!Number.isNaN(asNum)) return Math.max(0, Math.floor(asNum));
    return 0;
  })();

  return (
    <>
      <Flex alignItems="center" style={{ width: '100%', gap: 8 }}>
        {/* Left group: badge + toggle  */}
        <Flex alignItems="center" style={{ gap: 8 }}>
          <Typography variant="sigma" style={{ fontSize: '12px', whiteSpace: 'nowrap' }}>
            AI Agent:
          </Typography>

          {localIsActive ? (
            <Badge active size="S">
              <Flex gap={1} alignItems="center">
                <div style={{ width: 6, height: 6, borderRadius: '50%', background: '#5cb176' }} />
                <span style={{ fontSize: 11 }}>Active</span>
              </Flex>
            </Badge>
          ) : (
            <Badge size="S">
              <Flex gap={1} alignItems="center">
                <div style={{ width: 6, height: 6, borderRadius: '50%', background: '#8e8ea0' }} />
                <span style={{ fontSize: 11 }}>Off</span>
              </Flex>
            </Badge>
          )}

          <Button
            onClick={handleToggleAgent}
            variant={localIsActive ? 'danger-light' : 'success-light'}
            size="S"
            disabled={toggleLoading || !conversation}
          >
            {toggleLoading ? '...' : localIsActive ? 'Turn Off' : 'Turn On'}
          </Button>

                  <Button onClick={openEdit} variant="tertiary" size="S" disabled={!conversation} aria-label="Configure reply timeout">
            <Cog />
          </Button>
        </Flex>

        <Box style={{ flex: 1 }} />
        
      </Flex>

      {isOpen && (
        <SimpleModal
          title="Time the agent will wait after a customer's message without a reply"
          onClose={closeEdit}
          footer={
            <Flex justifyContent="flex-end" gap={2}>
              <Button onClick={closeEdit} variant="tertiary">Cancel</Button>
              <Button onClick={saveEdit} loading={saving}>{saving ? 'Saving...' : 'Save'}</Button>
            </Flex>
          }
        >
          <Box paddingTop={1}>
            <Typography variant="pi" textColor="neutral600" style={{ marginBottom: 8 }}>
              Enter the wait time. 
            </Typography>

            <Flex gap={3} alignItems="center">
              <Box style={{ width: 120 }}>
                <Typography variant="pi" style={{ fontSize: 11 }}>Minutes</Typography>
                <NumberInput
                  name="agentMinutes"
                  value={minutes}
                  onValueChange={(v:any) => setMinutes(Math.max(0, Math.floor(Number(v) || 0)))}
                  step={1}
                  min={0}
                />
              </Box>

              <Box style={{ width: 120 }}>
                <Typography variant="pi" style={{ fontSize: 11 }}>Seconds</Typography>
                <NumberInput
                  name="agentSeconds"
                  value={seconds}
                  onValueChange={(v:any) => {
                    let val = Math.floor(Number(v) || 0);
                    if (val < 0) val = 0;
                    if (val > 59) val = 59;
                    setSeconds(val);
                  }}
                  step={1}
                  min={0}
                  max={59}
                />
              </Box>
            </Flex>
          </Box>
        </SimpleModal>
      )}
    </>
  );
};

export default AgentControl;
