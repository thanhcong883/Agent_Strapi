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

const AgentConfigModal: React.FC<{
  initialMinutes: number;
  initialSeconds: number;
  onClose: () => void;
  onSave: (minutes: number, seconds: number) => void;
  saving: boolean;
}> = ({ initialMinutes, initialSeconds, onClose, onSave, saving }) => {
  const [mins, setMins] = useState<number>(initialMinutes);
  const [secs, setSecs] = useState<number>(initialSeconds);

  return (
    <SimpleModal
      title="Time the agent will wait after a customer's message without a reply"
      onClose={onClose}
      footer={
        <Flex justifyContent="flex-end" gap={2}>
          <Button onClick={onClose} variant="tertiary" size="S">Cancel</Button>
          <Button onClick={() => onSave(Math.max(0, Math.floor(mins || 0)), Math.max(0, Math.min(59, Math.floor(secs || 0))))} loading={saving} size="S">
            {saving ? 'Saving...' : 'Save'}
          </Button>
        </Flex>
      }
    >
      <Box paddingTop={1}>
        <Flex gap={3} alignItems="center">
          <Box style={{ width: 120 }}>
            <Typography variant="pi" style={{ fontSize: 11 }}>Minutes</Typography>
            <NumberInput
              name="agentMinutes"
              value={mins}
              onValueChange={(v: any) => setMins(Math.max(0, Math.floor(Number(v) || 0)))}
              step={1}
              min={0}
            />
          </Box>

          <Box style={{ width: 120 }}>
            <Typography variant="pi" style={{ fontSize: 11 }}>Seconds</Typography>
            <NumberInput
              name="agentSeconds"
              value={secs}
              onValueChange={(v: any) => {
                let val = Math.floor(Number(v) || 0);
                if (val < 0) val = 0;
                if (val > 59) val = 59;
                setSecs(val);
              }}
              step={1}
              min={0}
              max={59}
            />
          </Box>

  
        </Flex>
      </Box>
    </SimpleModal>
  );
};

const AgentControl: React.FC<Props> = ({ conversation, onUpdate }) => {
  const { put } = useFetchClient();

  const [localIsActive, setLocalIsActive] = useState<boolean>(conversation?.use_agent ?? false);
  const [toggleLoading, setToggleLoading] = useState(false);

  const [isOpen, setIsOpen] = useState(false);
  const [modalInitMins, setModalInitMins] = useState<number>(0);
  const [modalInitSecs, setModalInitSecs] = useState<number>(0);
  const [saving, setSaving] = useState(false);

  const isEditingRef = useRef(false);

  useEffect(() => {
    if (isEditingRef.current) return;
    setLocalIsActive(conversation?.use_agent ?? false);
  }, [conversation?.use_agent]);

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
      if (onUpdate) onUpdate();
    } catch (err) {
      console.error('Failed to update agent status', err);
    } finally {
      setToggleLoading(false);
    }
  };

  const openEdit = () => {
    isEditingRef.current = true;
    const t = conversation?.time_to_use_agent;
    const asNum = Number(t);
    if (!Number.isNaN(asNum) && asNum > 0) {
      setModalInitMins(Math.floor(asNum / 60));
      setModalInitSecs(Math.floor(asNum % 60));
    } else {
      setModalInitMins(0);
      setModalInitSecs(0);
    }
    setIsOpen(true);
  };

  const closeEdit = () => {
    isEditingRef.current = false;
    setIsOpen(false);
  };

  const handleSaveFromModal = async (m: number, s: number) => {
    if (!conversation || typeof conversation.id === 'undefined') {
      isEditingRef.current = false;
      setIsOpen(false);
      return;
    }
    setSaving(true);
    try {
      const totalSeconds = Math.max(0, Math.floor(m * 60 + s));
      const payload: any = {
        time_to_use_agent: totalSeconds,
        use_agent: conversation.use_agent ?? false,
      };

      await put(`/${PLUGIN_ID}/conversations/${conversation.id}/agent`, payload);

      isEditingRef.current = false;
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

          <Button
            onClick={openEdit}
            variant="tertiary"
            size="S"
            disabled={!conversation}
            aria-label="Configure reply timeout"
          >
            <Cog />
          </Button>
        </Flex>

        <Box style={{ flex: 1 }} />
      </Flex>

      {isOpen && (
        <AgentConfigModal
          initialMinutes={modalInitMins}
          initialSeconds={modalInitSecs}
          onClose={closeEdit}
          onSave={handleSaveFromModal}
          saving={saving}
        />
      )}
    </>
  );
};

export default AgentControl;
