import React, { useEffect, useState } from 'react';
import {
    Box,
    Flex,
    Typography,
    Button,
    SingleSelect,
    SingleSelectOption,
    Loader,
} from '@strapi/design-system';
import { useFetchClient, useNotification } from '@strapi/strapi/admin';
import { PLUGIN_ID } from '../pluginId';

interface Customer {
    id: number;
    name: string;
    platform_user_id: string;
}

interface Member {
    id: number;
    role: string;
    role_app: string;
    customer: Customer | null;
}

interface Props {
    conversationId: number;
    onClose: () => void;
}

const MemberRoleModal: React.FC<Props> = ({ conversationId, onClose }) => {
    const { get, put } = useFetchClient();
    const { toggleNotification } = useNotification();
    const [members, setMembers] = useState<Member[]>([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    // Track pending changes locally: { [memberId]: newRole }
    const [pendingChanges, setPendingChanges] = useState<Record<number, string>>({});

    useEffect(() => {
        fetchMembers();
    }, [conversationId]);

    const fetchMembers = async () => {
        setLoading(true);
        try {
            const res = await get(`/${PLUGIN_ID}/conversations/${conversationId}/members`);
            const data = res.data?.data || [];
            setMembers(data);
            setPendingChanges({}); // Reset pending changes on fetch
        } catch (err) {
            console.error('Failed to fetch members', err);
            toggleNotification({
                type: 'danger',
                message: 'Failed to load conversation members',
            });
        } finally {
            setLoading(false);
        }
    };

    const handleRoleChangeLocally = (memberId: number, newRole: string) => {
        setPendingChanges(prev => ({
            ...prev,
            [memberId]: newRole
        }));
    };

    const handleSaveBatch = async () => {
        const entries = Object.entries(pendingChanges);
        if (entries.length === 0) return;

        setSaving(true);
        try {
            // Sequential updates for simplicity, or we could add a bulk endpoint
            for (const [id, role] of entries) {
                await put(`/${PLUGIN_ID}/members/${id}`, {
                    role_app: role,
                });
            }

            toggleNotification({
                type: 'success',
                message: 'All member roles updated successfully',
            });

            // Refresh members to reflect changes and reset pending
            await fetchMembers();
        } catch (err) {
            console.error('Failed to save some member roles', err);
            toggleNotification({
                type: 'danger',
                message: 'Some roles could not be updated. Please try again.',
            });
        } finally {
            setSaving(false);
        }
    };

    const hasChanges = Object.keys(pendingChanges).length > 0;

    return (
        <Box padding={2}>
            <Flex direction="column" alignItems="stretch" gap={4}>
                <Typography variant="delta" marginBottom={2}>Manage Participants</Typography>

                {loading ? (
                    <Flex justifyContent="center" padding={4}>
                        <Loader>Loading members...</Loader>
                    </Flex>
                ) : members.length === 0 ? (
                    <Typography>No members found in this conversation.</Typography>
                ) : (
                    <Box style={{ maxHeight: '400px', overflowY: 'auto' }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                            <thead>
                                <tr style={{ borderBottom: '1px solid #eaeaef' }}>
                                    <th style={{ textAlign: 'left', padding: '8px 0' }}>
                                        <Typography variant="sigma">Name</Typography>
                                    </th>
                                    <th style={{ textAlign: 'right', padding: '8px 0', width: '150px' }}>
                                        <Typography variant="sigma">App Role</Typography>
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {members.map((member) => {
                                    const currentRole = pendingChanges[member.id] !== undefined
                                        ? pendingChanges[member.id]
                                        : (member.role_app || 'customer');

                                    return (
                                        <tr key={member.id} style={{ borderBottom: '1px solid #f6f6f9' }}>
                                            <td style={{ padding: '12px 0' }}>
                                                <Typography fontWeight="semiBold">
                                                    {member.customer?.name || 'Unknown'}
                                                </Typography>
                                            </td>
                                            <td style={{ padding: '12px 0', textAlign: 'right' }}>
                                                <SingleSelect
                                                    size="S"
                                                    value={currentRole}
                                                    onChange={(val: string) => handleRoleChangeLocally(member.id, val)}
                                                    disabled={saving}
                                                >
                                                    <SingleSelectOption value="customer">Customer</SingleSelectOption>
                                                    <SingleSelectOption value="admin">Admin</SingleSelectOption>
                                                </SingleSelect>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </Box>
                )}

                <Flex justifyContent="flex-end" marginTop={2} gap={2}>
                    <Button
                        onClick={handleSaveBatch}
                        disabled={!hasChanges || saving}
                        loading={saving}
                        variant="default"
                        size="S"
                    >
                        Save Member Roles
                    </Button>
                </Flex>
            </Flex>
        </Box>
    );
};

export default MemberRoleModal;
