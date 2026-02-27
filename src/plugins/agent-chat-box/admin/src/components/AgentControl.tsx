import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Box,
  Flex,
  Typography,
  Button,
  Badge,
  NumberInput,
  Textarea,
  Tabs,
} from '@strapi/design-system';
import { useFetchClient, useNotification } from '@strapi/strapi/admin';
import { Cog } from '@strapi/icons';
import { PLUGIN_ID } from '../pluginId';
import MemberRoleModal from './MemberRoleModal';
import BotSentToSelection from './BotSentToSelection';
import { useIsMobile } from '../utils/useMediaQuery';

interface Conversation {
  id: number;
  title?: string | null;
  use_agent?: boolean;
  time_to_use_agent?: any;
  group_admin?: boolean;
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
  width?: number;
}> = ({ title, onClose, footer, children, width = 520 }) => {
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
        zIndex: 500,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '10px',
      }}
      role="dialog"
      aria-modal="true"
    >
      <div
        onClick={onClose}
        style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.45)' }}
      />
      <div style={{ position: 'relative', zIndex: 501, width: '100%', maxWidth: width }}>
        <Box padding={4} background="neutral0" hasRadius shadow="tableShadow" style={{ maxHeight: '90vh', overflowY: 'auto' }}>
          <Flex direction="column" alignItems="stretch" gap={3}>
            <Flex justifyContent="space-between" alignItems="center">
              <Typography as="h2" variant="beta">{title}</Typography>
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

const SettingsModal: React.FC<{
  conversation: Conversation;
  initialMinutes: number;
  initialSeconds: number;
  onClose: () => void;
  onSaveAgent: (minutes: number, seconds: number, botMessage: string) => void;
  onSaveRecipients: (recipients: string[]) => void;
  savingAgent: boolean;
  savingRecipients: boolean;
}> = ({ conversation, initialMinutes, initialSeconds, onClose, onSaveAgent, onSaveRecipients, savingAgent, savingRecipients }) => {
  const [mins, setMins] = useState<number>(initialMinutes);
  const [secs, setSecs] = useState<number>(initialSeconds);
  const [botMsg, setBotMsg] = useState<string>(conversation?.bot_message || '');

  return (
    <SimpleModal
      title="Conversation Settings"
      onClose={onClose}
      width={640}
    >
      <Tabs.Root variant="simple" defaultValue="agent">
        <Tabs.List>
          <Tabs.Trigger value="agent">Agent Config</Tabs.Trigger>
          <Tabs.Trigger value="members">Members</Tabs.Trigger>
          <Tabs.Trigger value="recipients">Bot Recipients</Tabs.Trigger>
        </Tabs.List>
        <Tabs.Content value="agent">
          <Box paddingTop={4} paddingBottom={4}>
            <Typography variant="delta" marginBottom={2}>
              Auto-reply Timer
            </Typography>
            <Flex gap={3} alignItems="center" wrap="wrap">
              <Box style={{ width: '100%', maxWidth: 120 }}>
                <Typography variant="pi" style={{ fontSize: 11 }}>Minutes</Typography>
                <NumberInput
                  name="agentMinutes"
                  value={mins}
                  onValueChange={(v: any) => setMins(Math.max(0, Math.floor(Number(v) || 0)))}
                  step={1}
                  min={0}
                />
              </Box>

              <Box style={{ width: '100%', maxWidth: 120 }}>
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

            <Box marginTop={4}>
              <Typography variant="delta" marginBottom={2}>
                Current Agent Prompt
              </Typography>
              <Box padding={3} background="neutral150" hasRadius marginBottom={4} style={{ whiteSpace: 'pre-wrap' }}>
                <Typography variant="pi" textColor="neutral800">
                  {conversation?.bot_message || 'No prompt set.'}
                </Typography>
              </Box>

              <Typography variant="delta" marginBottom={2}>
                Update Agent Prompt
              </Typography>
              <Textarea
                placeholder="Enter the prompt for the agent to use when replying..."
                label="Prompt content"
                name="botMessage"
                value={botMsg}
                onChange={(e: any) => setBotMsg(e.target.value)}
              />
            </Box>

            <Flex justifyContent="flex-end" marginTop={4}>
              <Button
                onClick={() => onSaveAgent(mins, secs, botMsg)}
                loading={savingAgent}
                size="S"
              >
                Save Agent Settings
              </Button>
            </Flex>
          </Box>
        </Tabs.Content>
        <Tabs.Content value="members">
          <Box paddingTop={2}>
            <MemberRoleModal
              conversationId={conversation.id}
              onClose={onClose}
            />
          </Box>
        </Tabs.Content>
        <Tabs.Content value="recipients">
          <Box paddingTop={4}>
            <BotSentToSelection
              conversationId={conversation.id}
              platformId={conversation.platform?.id}
              initialSelected={(() => {
                if (!conversation.bot_sent_to) return [];
                if (Array.isArray(conversation.bot_sent_to)) return conversation.bot_sent_to;
                try {
                  return JSON.parse(conversation.bot_sent_to);
                } catch (e) {
                  return [];
                }
              })()}
              onSave={onSaveRecipients}
              saving={savingRecipients}
            />
          </Box>
        </Tabs.Content>
      </Tabs.Root>

      <Flex justifyContent="flex-end" marginTop={2} style={{ borderTop: '1px solid #f0f0f0', paddingTop: 12 }}>
        <Button onClick={onClose} variant="tertiary" size="S">Close</Button>
      </Flex>
    </SimpleModal>
  );
};

const AgentControl: React.FC<Props> = ({ conversation, onUpdate }) => {
  if (!conversation) return null;

  const isMobile = useIsMobile();
  const { put } = useFetchClient();
  const { toggleNotification } = useNotification();

  const [localIsActive, setLocalIsActive] = useState<boolean>(conversation?.use_agent ?? false);
  const [toggleLoading, setToggleLoading] = useState(false);

  const [isOpen, setIsOpen] = useState(false);
  const [modalInitMins, setModalInitMins] = useState<number>(0);
  const [modalInitSecs, setModalInitSecs] = useState<number>(0);
  const [saving, setSaving] = useState(false);
  const [savingRecipients, setSavingRecipients] = useState(false);
  const [togglingGroupAdmin, setTogglingGroupAdmin] = useState(false);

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

  const openSettings = () => {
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

  const closeSettings = () => {
    isEditingRef.current = false;
    setIsOpen(false);
  };

  const handleSaveAgent = async (m: number, s: number, botMsg: string) => {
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
        bot_message: botMsg,
      };

      await put(`/${PLUGIN_ID}/conversations/${conversation.id}/agent`, payload);

      if (onUpdate) onUpdate();

      toggleNotification({
        type: 'success',
        message: 'Agent configuration saved successfully',
      });

    } catch (err) {
      console.error('Failed to save time_to_use_agent', err);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveRecipients = async (recipients: string[]) => {
    if (!conversation || typeof conversation.id === 'undefined') return;
    setSavingRecipients(true);
    try {
      await put(`/${PLUGIN_ID}/conversations/${conversation.id}`, {
        bot_sent_to: recipients, // Send array directly, backend will handle it
      });

      if (onUpdate) onUpdate();

      toggleNotification({
        type: 'success',
        message: 'Bot recipients updated successfully',
      });
    } catch (err) {
      console.error('Failed to save bot recipients', err);
      toggleNotification({
        type: 'danger',
        message: 'Failed to update bot recipients',
      });
    } finally {
      setSavingRecipients(false);
    }
  };

  const handleToggleGroupAdmin = async () => {
    if (!conversation || typeof conversation.id === 'undefined') return;
    setTogglingGroupAdmin(true);
    try {
      const nextValue = !conversation.group_admin;
      await put(`/${PLUGIN_ID}/conversations/${conversation.id}`, {
        group_admin: nextValue,
      });

      if (onUpdate) onUpdate();

      toggleNotification({
        type: 'success',
        message: nextValue ? 'Group Admin enabled' : 'Group Admin disabled',
      });
    } catch (err) {
      console.error('Failed to toggle group admin', err);
      toggleNotification({
        type: 'danger',
        message: 'Failed to update Group Admin status',
      });
    } finally {
      setTogglingGroupAdmin(false);
    }
  };


  return (
    <>
      <Flex alignItems="center" justifyContent={isMobile ? "space-between" : "flex-start"} wrap="wrap" style={{ width: isMobile ? '100%' : 'auto', gap: 12 }}>
        <Flex alignItems="center" wrap="wrap" style={{ gap: 8 }}>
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
            disabled={toggleLoading || !conversation || conversation?.group_admin}
            title={conversation?.group_admin ? 'Cannot enable agent for Group Admin conversations' : ''}
            style={{ minWidth: '80px' }}
          >
            {toggleLoading ? '...' : localIsActive ? 'Turn Off' : 'Turn On'}
          </Button>

          <Button
            onClick={openSettings}
            variant="tertiary"
            size="S"
            disabled={!conversation}
            aria-label="Configuration"
          >
            <Cog />
          </Button>
        </Flex>

        <Flex alignItems="center" gap={2}>
          <Button
            onClick={handleToggleGroupAdmin}
            variant={conversation?.group_admin ? 'success' : 'secondary'}
            size="S"
            disabled={!conversation || togglingGroupAdmin}
            style={{ minWidth: '100px' }}
          >
            {togglingGroupAdmin ? '...' : conversation?.group_admin ? 'GA: ON' : 'GA: OFF'}
          </Button>
        </Flex>
      </Flex>

      {isOpen && conversation && (
        <SettingsModal
          conversation={conversation}
          initialMinutes={modalInitMins}
          initialSeconds={modalInitSecs}
          onClose={closeSettings}
          onSaveAgent={handleSaveAgent}
          onSaveRecipients={handleSaveRecipients}
          savingAgent={saving}
          savingRecipients={savingRecipients}
        />
      )}
    </>
  );
};

export default AgentControl;
