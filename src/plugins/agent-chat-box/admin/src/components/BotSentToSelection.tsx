import React, { useEffect, useState } from 'react';
import {
    Box,
    Flex,
    Typography,
    Checkbox,
    Loader,
    Divider,
    Button
} from '@strapi/design-system';
import { useFetchClient, useNotification } from '@strapi/strapi/admin';
import { PLUGIN_ID } from '../pluginId';

interface Conversation {
    id: number;
    title?: string | null;
    platform_conv_id?: string;
}

interface Props {
    conversationId: number;
    platformId?: number;
    initialSelected: string[];
    onSave: (selected: string[]) => void;
    saving: boolean;
}

const BotSentToSelection: React.FC<Props> = ({ conversationId, platformId, initialSelected, onSave, saving }) => {
    const { get } = useFetchClient();
    const { toggleNotification } = useNotification();
    const [groupAdminConversations, setGroupAdminConversations] = useState<Conversation[]>([]);
    const [loading, setLoading] = useState(true);
    const [selectedIds, setSelectedIds] = useState<string[]>(initialSelected || []);

    useEffect(() => {
        fetchGroupAdminConversations();
    }, [platformId]);

    useEffect(() => {
        setSelectedIds(initialSelected || []);
    }, [initialSelected]);

    const fetchGroupAdminConversations = async () => {
        setLoading(true);
        try {
            const query = platformId ? `?platformId=${platformId}` : '';
            const res = await get(`/${PLUGIN_ID}/group-admin-conversations${query}`);
            const data = res.data?.data || [];
            setGroupAdminConversations(data);
        } catch (err) {
            console.error('Failed to fetch group admin conversations', err);
            toggleNotification({
                type: 'danger',
                message: 'Failed to load group admin conversations',
            });
        } finally {
            setLoading(false);
        }
    };

    const handleToggle = (id: string) => {
        setSelectedIds(prev => {
            const newSelected = prev.includes(id)
                ? prev.filter(i => i !== id)
                : [...prev, id];
            console.log('Toggle conversation ID:', id, 'New selected:', newSelected);
            return newSelected;
        });
    };

    const handleSave = () => {
        console.log('Saving recipients:', selectedIds);
        onSave(selectedIds);
    };

    if (loading) {
        return (
            <Flex justifyContent="center" padding={4}>
                <Loader>Loading recipients...</Loader>
            </Flex>
        );
    }

    return (
        <Box>
            <Typography variant="delta" marginBottom={2}>Bot Message Recipients</Typography>
            <Typography variant="pi" textColor="neutral600" marginBottom={4} as="p">
                Select group admin conversations that should receive bot notifications.
            </Typography>

            <Box marginTop={3} marginBottom={4} style={{ maxHeight: '300px', overflowY: 'auto', border: '1px solid #eaeaef', borderRadius: '4px' }}>
                {groupAdminConversations.length === 0 ? (
                    <Box padding={4}>
                        <Typography>No group admin conversations found.</Typography>
                    </Box>
                ) : (
                    groupAdminConversations.map((conversation) => {
                        const convId = String(conversation.id);
                        const isChecked = selectedIds.includes(convId);

                        return (
                            <Box key={conversation.id} padding={3} style={{ borderBottom: '1px solid #f6f6f9' }}>
                                <Checkbox
                                    checked={isChecked}
                                    onCheckedChange={(checked: boolean) => {
                                        console.log('Checkbox changed:', convId, checked);
                                        handleToggle(convId);
                                    }}
                                >
                                    <Flex direction="column" alignItems="flex-start">
                                        <Typography fontWeight="bold">{conversation.title || `Conversation #${conversation.id}`}</Typography>
                                        <Typography variant="pi" textColor="neutral600">ID: {conversation.platform_conv_id || conversation.id}</Typography>
                                    </Flex>
                                </Checkbox>
                            </Box>
                        );
                    })
                )}
            </Box>

            <Flex justifyContent="flex-end" gap={2}>
                <Button variant="default" size="S" onClick={handleSave} loading={saving}>
                    Save Recipients
                </Button>
            </Flex>
        </Box>
    );
};

export default BotSentToSelection;
