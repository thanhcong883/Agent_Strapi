import React, { useEffect, useState, useMemo } from 'react';
import {
    Box,
    Flex,
    Typography,
    Grid,
    Card,
    CardBody,
    SingleSelect,
    SingleSelectOption,
    DatePicker,
    Loader,
    Status,
    Divider,
    Button
} from '@strapi/design-system';
import { useFetchClient } from '@strapi/strapi/admin';
import { PLUGIN_ID } from '../pluginId';
import { Message, User, Monitor, ChartPie, ArrowClockwise } from '@strapi/icons';
import styled, { keyframes } from 'styled-components';

/* --- Styled Components for Premium Feel --- */

const fadeIn = keyframes`
  from { opacity: 0; transform: translateY(10px); }
  to { opacity: 1; transform: translateY(0); }
`;

const PremiumCard = styled(Card)`
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  animation: ${fadeIn} 0.5s ease-out;
  background: ${({ theme }) => theme.colors.neutral0};
  border: 1px solid ${({ theme }) => theme.colors.neutral150};
  
  &:hover {
    transform: translateY(-5px);
    box-shadow: ${({ theme }) => theme.shadows.tableShadow};
    border-color: ${({ theme }) => theme.colors.primary200};
  }
`;

const ChartBar = styled(Box)`
  transition: height 1s cubic-bezier(0.175, 0.885, 0.32, 1.275);
  cursor: pointer;
  position: relative;

  &:hover {
    filter: brightness(1.2);
    &:after {
      content: attr(data-value);
      position: absolute;
      top: -25px;
      left: 50%;
      transform: translateX(-50%);
      background: ${({ theme }) => theme.colors.neutral800};
      color: ${({ theme }) => theme.colors.neutral0};
      padding: 2px 6px;
      border-radius: 4px;
      font-size: 10px;
      z-index: 10;
      white-space: nowrap;
    }
  }
`;

const IconContainer = styled(Box) <{ $bg: string }>`
  background: ${({ theme, $bg }) => (theme.colors as any)[$bg] || theme.colors.primary100};
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 12px;
  border-radius: 12px;
  box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05);
`;

interface AdminPerf {
    sender_id: string;
    name: string;
    count: number;
}

interface DailyVolume {
    date: string;
    count: number;
}

interface Stats {
    totalMessages: number;
    totalConversations: number;
    totalConversationsActive: number;
    totalCustomersActive: number;
    botMessages: number;
    adminPerformance: AdminPerf[];
}

const StatisticsDashboard = () => {
    const [stats, setStats] = useState<Stats | null>(null);
    const [volume, setVolume] = useState<DailyVolume[]>([]);
    const [loading, setLoading] = useState(true);
    const [refetching, setRefetching] = useState(false);

    // Filter State
    const [platforms, setPlatforms] = useState<{ id: number; name: string }[]>([]);
    const [selectedPlatform, setSelectedPlatform] = useState<string>('');
    const [startDate, setStartDate] = useState<Date | undefined>(() => {
        const d = new Date();
        d.setDate(d.getDate() - 29);
        return d;
    });
    const [endDate, setEndDate] = useState<Date | undefined>(new Date());

    const { get } = useFetchClient();

    const fetchPlatforms = async () => {
        try {
            const res = await get(`/${PLUGIN_ID}/platforms`);
            setPlatforms(res.data.data || []);
        } catch (err) {
            console.error('Failed to fetch platforms', err);
        }
    };

    const fetchData = async (isRefetch = false) => {
        if (!startDate || !endDate) return;

        if (isRefetch) setRefetching(true);
        else setLoading(true);

        try {
            const params: any = {};
            if (selectedPlatform) params.platformId = selectedPlatform;
            if (startDate) params.startDate = startDate.toISOString();
            if (endDate) params.endDate = endDate.toISOString();

            const [statsRes, volumeRes] = await Promise.all([
                get(`/${PLUGIN_ID}/statistics`, { params }),
                get(`/${PLUGIN_ID}/statistics/daily-volume`, { params })
            ]);

            setStats(statsRes.data.data);
            setVolume(volumeRes.data.data || []);
        } catch (err) {
            console.error('Failed to fetch dashboard data', err);
        } finally {
            setLoading(false);
            setRefetching(false);
        }
    };

    useEffect(() => {
        fetchPlatforms();
    }, []);

    useEffect(() => {
        fetchData();
    }, [selectedPlatform, startDate, endDate]);

    const handleStartDateChange = (date: Date) => {
        setStartDate(date);
        if (endDate && date > endDate) setEndDate(date);
    };

    const handleEndDateChange = (date: Date) => {
        setEndDate(date);
        if (startDate && date < startDate) setStartDate(date);
    };

    const botEfficiency = useMemo(() => {
        if (!stats || stats.totalMessages === 0) return 0;
        return Math.round((stats.botMessages / stats.totalMessages) * 100);
    }, [stats]);

    if (loading && !stats) {
        return (
            <Flex justifyContent="center" alignItems="center" height="400px">
                <Loader>Đang tải dữ liệu thống kê...</Loader>
            </Flex>
        );
    }

    return (
        <Box padding={6}>
            {/* Header and Filters */}
            <Flex justifyContent="space-between" alignItems="flex-end" marginBottom={7} wrap="wrap" gap={5}>
                <Box>
                    <Flex gap={3} alignItems="center">
                        <ChartPie width="32px" height="32px" color="primary600" />
                        <Typography variant="alpha" fontWeight="bold">
                            Báo cáo Hoạt động Chat
                        </Typography>
                    </Flex>
                    <Typography variant="epsilon" textColor="neutral600" display="block" marginTop={1}>
                        Phân tích hiệu quả tương tác và năng suất vận hành (Giới hạn trong 30 ngày)
                    </Typography>
                </Box>

                <Flex gap={4} wrap="wrap" alignItems="flex-end">
                    <Box width="200px">
                        <SingleSelect
                            label="Chọn Nền tảng"
                            placeholder="Tất cả"
                            value={selectedPlatform || ''}
                            onChange={(v: any) => setSelectedPlatform(v)}
                        >
                            <SingleSelectOption value="">Tất cả nền tảng</SingleSelectOption>
                            {platforms.map((p) => (
                                <SingleSelectOption key={p.id} value={p.id?.toString() || ""}>{p.name}</SingleSelectOption>
                            ))}
                        </SingleSelect>
                    </Box>
                    <Box>
                        <DatePicker
                            label="Từ ngày"
                            selectedDate={startDate}
                            onChange={handleStartDateChange}
                        />
                    </Box>
                    <Box>
                        <DatePicker
                            label="Đến ngày"
                            selectedDate={endDate}
                            onChange={handleEndDateChange}
                        />
                    </Box>
                    <Box paddingBottom={1}>
                        <Button
                            variant="primary"
                            startIcon={<ArrowClockwise />}
                            onClick={() => fetchData(true)}
                            loading={refetching}
                        >
                            Làm mới
                        </Button>
                    </Box>
                </Flex>
            </Flex>

            {/* Metrics Grid */}
            <Grid.Root gap={4} marginBottom={8}>
                <Grid.Item col={3} s={6} xs={12}>
                    <StatsCard
                        title="TỔNG TIN NHẮN"
                        value={stats?.totalMessages.toLocaleString() || 0}
                        icon={Message}
                        iconBg="primary100"
                        iconColor="primary600"
                        subtitle="Quy mô tương tác"
                    />
                </Grid.Item>
                <Grid.Item col={3} s={6} xs={12}>
                    <StatsCard
                        title="KHÁCH HÀNG"
                        value={stats?.totalCustomersActive || 0}
                        icon={User}
                        iconBg="secondary100"
                        iconColor="secondary600"
                        subtitle="Người dùng mới"
                    />
                </Grid.Item>
                <Grid.Item col={3} s={6} xs={12}>
                    <StatsCard
                        title="HỘI THOẠI"
                        value={stats?.totalConversationsActive || 0}
                        icon={ChartPie}
                        iconBg="success100"
                        iconColor="success600"
                        subtitle={`Trên ${stats?.totalConversations || 0} hội thoại`}
                    />
                </Grid.Item>
                <Grid.Item col={3} s={6} xs={12}>
                    <StatsCard
                        title="TỰ ĐỘNG HÓA"
                        value={`${botEfficiency}%`}
                        icon={Monitor}
                        iconBg="alternative100"
                        iconColor="alternative600"
                        subtitle={`${stats?.botMessages || 0} tin từ Bot`}
                    />
                </Grid.Item>
            </Grid.Root>

            {/* Visual Charts and Tables */}
            <Grid.Root gap={6}>
                <Grid.Item col={12}>
                    <PremiumCard hasRadius>
                        <CardBody padding={6}>
                            <Typography variant="delta" fontWeight="bold" marginBottom={5} display="block">
                                Xu hướng lưu lượng tin nhắn theo ngày
                            </Typography>
                            <VolumeChart data={volume} />
                        </CardBody>
                    </PremiumCard>
                </Grid.Item>

                <Grid.Item col={8} s={12}>
                    <PremiumCard hasRadius height="100%">
                        <CardBody padding={6}>
                            <Typography variant="delta" fontWeight="bold" marginBottom={4} display="block">
                                Xếp hạng năng suất Admin
                            </Typography>
                            <Divider marginBottom={5} />
                            {stats?.adminPerformance && stats.adminPerformance.length > 0 ? (
                                <Box>
                                    {stats.adminPerformance.slice(0, 5).map((admin, index) => (
                                        <AdminRow
                                            key={admin.sender_id}
                                            admin={admin}
                                            index={index}
                                            maxCount={stats.adminPerformance[0].count}
                                        />
                                    ))}
                                </Box>
                            ) : (
                                <Flex justifyContent="center" height="200px" alignItems="center" direction="column" gap={3}>
                                    <Monitor width="32px" height="32px" color="neutral300" />
                                    <Typography textColor="neutral500">Chưa có hoạt động từ Admin.</Typography>
                                </Flex>
                            )}
                        </CardBody>
                    </PremiumCard>
                </Grid.Item>

                <Grid.Item col={4} s={12}>
                    <PremiumCard hasRadius height="100%">
                        <CardBody padding={6}>
                            <Typography variant="delta" fontWeight="bold" marginBottom={4} display="block">
                                Sức khỏe Hệ thống
                            </Typography>
                            <Divider marginBottom={5} />
                            <Box marginTop={2}>
                                <SystemStatusItem
                                    label="Dữ liệu lưu trữ"
                                    value={stats?.totalConversations || 0}
                                    status="success"
                                    note="Tổng số hội thoại"
                                />
                                <SystemStatusItem
                                    label="Hoạt động Bot"
                                    value={`${botEfficiency}%`}
                                    status={botEfficiency > 40 ? "success" : "warning"}
                                    note="Mức độ tự động hóa"
                                />
                                <SystemStatusItem
                                    label="Số lượng Admin"
                                    value={stats?.adminPerformance.length || 0}
                                    status="success"
                                    note="Nhân viên đang trực"
                                />
                            </Box>
                        </CardBody>
                    </PremiumCard>
                </Grid.Item>
            </Grid.Root>
        </Box>
    );
};

/* --- Sub-components --- */

const StatsCard = ({ title, value, icon: Icon, iconBg, iconColor, subtitle }: any) => {
    return (
        <PremiumCard hasRadius>
            <CardBody padding={4}>
                <Flex justifyContent="space-between" alignItems="center">
                    <Box style={{ flex: 1 }}>
                        <Typography variant="sigma" textColor="neutral600" textTransform="uppercase" fontWeight="bold">
                            {title}
                        </Typography>
                        <Typography variant="alpha" fontWeight="bold" display="block" style={{ fontSize: '1.75rem', marginTop: '4px' }}>
                            {value}
                        </Typography>
                    </Box>
                    <IconContainer $bg={iconBg}>
                        {Icon && <Icon width="24px" height="24px" color={iconColor} />}
                    </IconContainer>
                </Flex>
                <Box marginTop={3}>
                    <Typography variant="pi" textColor="neutral500">{subtitle}</Typography>
                </Box>
            </CardBody>
        </PremiumCard>
    );
};

const AdminRow = ({ admin, index, maxCount }: { admin: AdminPerf; index: number; maxCount: number }) => {
    const percentage = Math.max(5, Math.round((admin.count / maxCount) * 100));

    return (
        <Box marginBottom={5}>
            <Flex justifyContent="space-between" marginBottom={2} alignItems="center">
                <Flex gap={3} alignItems="center">
                    <Box
                        width="24px"
                        height="24px"
                        background="neutral150"
                        hasRadius
                        display="flex"
                        alignItems="center"
                        justifyContent="center"
                    >
                        <Typography variant="pi" fontWeight="bold">{index + 1}</Typography>
                    </Box>
                    <Box>
                        <Typography fontWeight="bold">{admin.name}</Typography>
                        <Typography variant="pi" textColor="neutral500" display="block">ID: {admin.sender_id}</Typography>
                    </Box>
                </Flex>
                <Box textAlign="right">
                    <Typography fontWeight="bold" textColor="primary600">{admin.count.toLocaleString()}</Typography>
                    <Typography variant="pi" textColor="neutral500" display="block">tin nhắn</Typography>
                </Box>
            </Flex>
            <Box background="neutral150" height="8px" hasRadius style={{ overflow: 'hidden' }}>
                <Box
                    background="primary600"
                    height="100%"
                    style={{
                        width: `${percentage}%`,
                        transition: 'width 1s ease-out',
                    }}
                />
            </Box>
        </Box>
    );
};

const SystemStatusItem = ({ label, value, status, note }: any) => (
    <Box marginBottom={5}>
        <Flex justifyContent="space-between" alignItems="center" marginBottom={1}>
            <Typography variant="omega" fontWeight="bold">{label}</Typography>
            <Status variant={status}>
                <Typography variant="pi" fontWeight="bold">{value}</Typography>
            </Status>
        </Flex>
        <Typography variant="pi" textColor="neutral500">{note}</Typography>
    </Box>
);

const VolumeChart = ({ data }: { data: DailyVolume[] }) => {
    if (!data.length) return (
        <Flex justifyContent="center" height="200px" alignItems="center">
            <Typography textColor="neutral500">Chưa có dữ liệu biểu đồ.</Typography>
        </Flex>
    );

    const maxVal = Math.max(...data.map(d => d.count), 1);

    return (
        <Box padding={5} background="neutral100" hasRadius height="250px" style={{ border: '1px solid #f0f0f5' }}>
            <Flex alignItems="flex-end" justifyContent="space-between" height="150px" gap={2}>
                {data.map((d, i) => {
                    const barHeight = Math.max(5, (d.count / maxVal) * 100);
                    return (
                        <Flex key={i} direction="column" alignItems="center" style={{ flex: 1, minWidth: 0 }}>
                            <ChartBar
                                width="50%"
                                background="primary600"
                                hasRadius
                                data-value={`${d.count}`}
                                style={{
                                    height: `${barHeight}%`,
                                    borderRadius: '4px 4px 0 0',
                                    boxShadow: '0 2px 4px rgba(73, 69, 255, 0.2)'
                                }}
                            />
                            <Box marginTop={2} style={{ whiteSpace: 'nowrap' }}>
                                <Typography variant="pi" textColor="neutral500" style={{ fontSize: '10px' }}>
                                    {d.date.split('-').slice(1).join('/')}
                                </Typography>
                            </Box>
                        </Flex>
                    );
                })}
            </Flex>
        </Box>
    );
};

export default StatisticsDashboard;


