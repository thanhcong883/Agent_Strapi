import React, { useEffect, useState, useMemo } from 'react';
import {
    Box,
    Flex,
    Typography,
    Grid,
    Card,
    CardBody,
    Loader,
    Button,
    EmptyStateLayout,
    Divider,
} from '@strapi/design-system';
import { Layouts, useFetchClient } from '@strapi/strapi/admin';
import { PLUGIN_ID } from '../pluginId';
import { Message, User, Monitor, ChartPie, ArrowClockwise } from '@strapi/icons';
import styled, { keyframes } from 'styled-components';
import { useIsMobile } from '../utils/useMediaQuery';


/* ===== THEME COLORS ===== */
const THEME = {
    primary: '#B87B2D',      // Golden primary
    secondary: '#D0902A',    // Golden secondary
    light: '#FFF8EC',        // Cream background
    white: '#FFFFFF',        // Pure white
    dark: '#1C1C28',         // Dark accent
    cardBg: '#FFFFFF',       // White cards
    cardHover: '#FFF8EC',    // Cream on hover
    border: '#E8E8E8',       // Light gray border
    textPrimary: '#2C2C2C',  // Dark text
    textSecondary: '#7C878E', // Gray text
    success: '#66CB9F',
    warning: '#F7936F',
    info: '#5B8DEF',
    purple: '#9B8AFB',
};

/* ===== ANIMATIONS ===== */
const fadeIn = keyframes`
  from { opacity: 0; transform: translateY(20px); }
  to { opacity: 1; transform: translateY(0); }
`;

const slideIn = keyframes`
  from { opacity: 0; transform: translateX(-20px); }
  to { opacity: 1; transform: translateX(0); }
`;

const shimmer = keyframes`
  0% { background-position: -1000px 0; }
  100% { background-position: 1000px 0; }
`;

/* ===== STYLED COMPONENTS ===== */
const DashboardWrapper = styled(Box)`
  background: ${THEME.white};
  min-height: 100vh;
  padding-bottom: 40px;
`;

const Header = styled(Box)`
  background: ${THEME.white};
  border-bottom: 2px solid ${THEME.primary};
  padding: 20px 40px;
  position: sticky;
  top: 0;
  z-index: 100;
  animation: ${fadeIn} 0.6s ease-out;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);

  @media (max-width: 768px) {
    padding: 15px 20px;
  }
`;

const StyledCard = styled(Card)`
  background: ${THEME.white};
  border: 1px solid ${THEME.border};
  border-radius: 16px;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  animation: ${fadeIn} 0.6s ease-out;
  overflow: hidden;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
  
  &:hover {
    border-color: ${THEME.primary};
    transform: translateY(-2px);
    box-shadow: 0 8px 16px rgba(184, 123, 45, 0.12);
  }
`;

const MetricCard = styled(StyledCard) <{ $accentColor?: string }>`
  position: relative;
  height: 100%;
  width: 100%;
  display: flex;
  flex-direction: column;
  
  &::before {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    height: 3px;
    background: ${({ $accentColor }) => $accentColor || THEME.primary};
  }
`;

const IconBox = styled(Box) <{ $bgColor: string }>`
  width: 56px;
  height: 56px;
  border-radius: 12px;
  background: ${({ $bgColor }) => $bgColor};
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  
  svg {
    width: 24px;
    height: 24px;
  }
`;

const CircularProgress = styled.div<{ $percentage: number; $color: string }>`
  position: relative;
  width: 72px;
  height: 72px;
  border-radius: 50%;
  background: conic-gradient(
    ${({ $color }) => $color} ${({ $percentage }) => $percentage * 3.6}deg,
    ${THEME.border} 0deg
  );
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  
  &::before {
    content: '';
    position: absolute;
    width: 54px;
    height: 54px;
    border-radius: 50%;
    background: ${THEME.white};
  }
`;

const ProgressText = styled.span`
  position: relative;
  z-index: 1;
  font-weight: 700;
  font-size: 16px;
  color: ${THEME.textPrimary};
`;

const LineChartSVG = styled.svg`
  width: 100%;
  height: 100%;
  overflow: visible;
`;

const ChartPath = styled.path`
  fill: none;
  stroke: ${THEME.primary};
  stroke-width: 3;
  stroke-linecap: round;
  stroke-linejoin: round;
  filter: drop-shadow(0 2px 4px rgba(184, 123, 45, 0.2));
`;

const ChartArea = styled.path`
  fill: url(#areaGradient);
  opacity: 0.3;
`;

const ChartDot = styled.circle`
  fill: ${THEME.white};
  stroke: ${THEME.primary};
  stroke-width: 3;
  cursor: pointer;
  transition: all 0.3s ease;
  
  &:hover {
    r: 6;
    stroke-width: 4;
    fill: ${THEME.primary};
  }
`;

const PerformanceRow = styled.div<{ $index: number }>`
  animation: ${slideIn} 0.5s ease-out;
  animation-delay: ${({ $index }) => $index * 0.08}s;
  animation-fill-mode: both;
  padding: 20px;
  border-radius: 12px;
  transition: all 0.3s ease;
  background: ${THEME.white};
  border: 1px solid ${THEME.border};
  margin-bottom: 12px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);
  
  &:hover {
    background: ${THEME.cardHover};
    border-color: ${THEME.primary};
    transform: translateX(4px);
    box-shadow: 0 2px 8px rgba(184, 123, 45, 0.1);
  }
`;

const ProgressBar = styled.div<{ $percentage: number; $color: string }>`
  width: ${({ $percentage }) => $percentage}%;
  height: 100%;
  background: ${({ $color }) => $color};
  border-radius: 6px;
  transition: width 1.2s cubic-bezier(0.4, 0, 0.2, 1);
  position: relative;
`;

const FilterCard = styled(StyledCard)`
  margin-bottom: 32px;
`;

const CustomInput = styled.input`
  width: 100%;
  height: 40px;
  padding: 8px 12px;
  border-radius: 8px;
  border: 1px solid ${THEME.border};
  background: ${THEME.white};
  color: ${THEME.textPrimary};
  font-size: 14px;
  outline: none;
  transition: all 0.2s;
  cursor: pointer;

  &:focus {
    border-color: ${THEME.primary};
    box-shadow: 0 0 0 2px rgba(184, 123, 45, 0.1);
  }

  &::-webkit-calendar-picker-indicator {
    cursor: pointer;
    filter: invert(48%) sepia(13%) saturate(3207%) hue-rotate(346deg) brightness(95%) contrast(80%); /* Custom color for icon */
  }
`;

const CustomSelect = styled.select`
  width: 150%;
  height: 40px;
  padding: 8px;
  border-radius: 8px;
  border: 1px solid ${THEME.border};
  background: ${THEME.white};
  color: ${THEME.textPrimary};
  font-size: 14px;
  outline: none;
  cursor: pointer;
  appearance: none;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='24' height='24' viewBox='0 0 24 24' fill='none' stroke='%23B87B2D' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpolyline points='6 9 12 15 18 9'%3E%3C/polyline%3E%3C/svg%3E");
  background-repeat: no-repeat;
  background-position: right 12px center;
  background-size: 16px;

  &:focus {
    border-color: ${THEME.primary};
    box-shadow: 0 0 0 2px rgba(184, 123, 45, 0.1);
  }
`;

const StatusBadge = styled.div<{ $variant: 'success' | 'warning' | 'info' }>`
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 8px 16px;
  border-radius: 8px;
  font-size: 13px;
  font-weight: 600;
  background: ${({ $variant }) => {
        switch ($variant) {
            case 'success': return 'rgba(102, 203, 159, 0.15)';
            case 'warning': return 'rgba(247, 147, 111, 0.15)';
            case 'info': return 'rgba(91, 141, 239, 0.15)';
        }
    }};
  color: ${({ $variant }) => {
        switch ($variant) {
            case 'success': return THEME.success;
            case 'warning': return THEME.warning;
            case 'info': return THEME.info;
        }
    }};
  border: 1px solid ${({ $variant }) => {
        switch ($variant) {
            case 'success': return 'rgba(102, 203, 159, 0.3)';
            case 'warning': return 'rgba(247, 147, 111, 0.3)';
            case 'info': return 'rgba(91, 141, 239, 0.3)';
        }
    }};
`;

const CustomEmptyStateWrapper = styled(Box)`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 64px;
  background: ${THEME.white};
  border: 1px dashed ${THEME.border};
  border-radius: 16px;
  width: 100%;
  text-align: center;
  animation: ${fadeIn} 0.8s ease-out;
`;


const StatBadge = styled.div<{ $variant: 'success' | 'warning' | 'info' }>`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 44px;
  height: 36px;
  padding: 0 10px;
  border-radius: 10px;
  font-weight: 700;
  font-size: 14px;
  color: ${THEME.textPrimary};
  background: ${({ $variant }) => $variant === 'success' ? 'rgba(102,203,159,0.12)'
        : $variant === 'info' ? 'rgba(91,141,239,0.08)'
            : 'rgba(247,147,111,0.08)'};
  border: 1px solid ${({ $variant }) => $variant === 'success' ? 'rgba(102,203,159,0.22)'
        : $variant === 'info' ? 'rgba(91,141,239,0.12)'
            : 'rgba(247,147,111,0.12)'};
`;



/* ===== INTERFACES ===== */
interface AdminPerf {
    sender_id: string;
    name: string;
    count: number;
}

interface DailyVolume {
    date: string;
    count: number;
}

interface ActivityTrend {
    hour: number;
    count: number;
    label?: string;
}

interface PlatformDist {
    id: number;
    name: string;
    count: number;
}

interface Stats {
    totalMessages: number;
    totalConversations: number;
    totalConversationsActive: number;
    totalCustomersActive: number;
    botMessages: number;
    adminPerformance: AdminPerf[];
    platformDistribution: PlatformDist[];
    activityTrend: ActivityTrend[];
}

/* ===== MAIN COMPONENT ===== */
const StatisticsDashboard = () => {
    const isMobile = useIsMobile();
    const [stats, setStats] = useState<Stats | null>(null);
    const [volume, setVolume] = useState<DailyVolume[]>([]);
    const [loading, setLoading] = useState(true);
    const [refetching, setRefetching] = useState(false);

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
    }, [selectedPlatform]);

    const handleStartDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const date = e.target.value ? new Date(e.target.value) : undefined;
        if (date) {
            setStartDate(date);
            if (endDate && date > endDate) setEndDate(date);
        }
    };

    const handleEndDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const date = e.target.value ? new Date(e.target.value) : undefined;
        if (date) {
            setEndDate(date);
            if (startDate && date < startDate) setStartDate(date);
        }
    };

    const formatDateForInput = (date: Date | undefined) => {
        if (!date) return '';
        return date.toISOString().split('T')[0];
    };

    const botEfficiency = useMemo(() => {
        if (!stats || stats.totalMessages === 0) return 0;
        return Math.round((stats.botMessages / stats.totalMessages) * 100);
    }, [stats]);

    if (loading && !stats) {
        return (
            <DashboardWrapper>
                <Flex justifyContent="center" alignItems="center" height="100vh" direction="column" gap={4}>
                    <Loader>Loading Analytics...</Loader>
                    <Typography variant="omega" style={{ color: THEME.textSecondary }}>
                        Gathering insights from your data
                    </Typography>
                </Flex>
            </DashboardWrapper>
        );
    }

    return (
        <DashboardWrapper>
            {/* Header */}
            <Header>
                <Flex justifyContent="space-between" alignItems="center">
                    <Box>
                        <Typography variant="beta" fontWeight="bold" style={{ color: THEME.textPrimary }}>
                            Analytics Overview
                        </Typography>
                    </Box>
                    <Button
                        variant="secondary"
                        startIcon={<ArrowClockwise />}
                        onClick={() => fetchData(true)}
                        loading={refetching}
                        style={{
                            background: THEME.primary,
                            color: THEME.textPrimary,
                            borderColor: THEME.primary,
                        }}
                    >
                        Refresh Data
                    </Button>
                </Flex>
            </Header>

            <Layouts.Content>
                <Box padding={8}>
                    {/* Filters */}
                    <FilterCard>
                        <CardBody padding={6}>
                            <Grid.Root gap={4}>
                                <Grid.Item col={3} s={6} xs={12}>
                                    <Box>
                                        <Typography variant="pi" fontWeight="semiBold" style={{ color: THEME.textPrimary, marginBottom: '8px', display: 'block' }}>
                                            Platform
                                        </Typography>
                                        <CustomSelect
                                            value={selectedPlatform || ''}
                                            onChange={(e: any) => setSelectedPlatform(e.target.value)}
                                        >
                                            <option value="">All Platforms</option>
                                            {platforms.map((p) => (
                                                <option key={p.id} value={p.id?.toString() || ""}>
                                                    {p.name}
                                                </option>
                                            ))}
                                        </CustomSelect>
                                    </Box>
                                </Grid.Item>
                                <Grid.Item col={3} s={6} xs={12}>
                                    <Box>
                                        <Typography variant="pi" fontWeight="semiBold" style={{ color: THEME.textPrimary, marginBottom: '8px', display: 'block' }}>
                                            Start Date
                                        </Typography>
                                        <CustomInput
                                            type="date"
                                            value={formatDateForInput(startDate)}
                                            onChange={handleStartDateChange}
                                        />
                                    </Box>
                                </Grid.Item>
                                <Grid.Item col={3} s={6} xs={12}>
                                    <Box>
                                        <Typography variant="pi" fontWeight="semiBold" style={{ color: THEME.textPrimary, marginBottom: '8px', display: 'block' }}>
                                            End Date
                                        </Typography>
                                        <CustomInput
                                            type="date"
                                            value={formatDateForInput(endDate)}
                                            onChange={handleEndDateChange}
                                        />
                                    </Box>
                                </Grid.Item>
                                <Grid.Item col={3} s={6} xs={12}>
                                    <Flex alignItems="flex-end" height="100%">
                                        <Button
                                            onClick={() => fetchData()}
                                            loading={loading || refetching}
                                            fullWidth
                                            style={{
                                                height: '40px',
                                                background: THEME.secondary,
                                                color: THEME.textPrimary,
                                                border: 'none',
                                            }}
                                        >
                                            Apply Filters
                                        </Button>
                                    </Flex>
                                </Grid.Item>
                            </Grid.Root>
                        </CardBody>
                    </FilterCard>

                    {loading ? (
                        <Flex justifyContent="center" alignItems="center" height="400px" direction="column" gap={4}>
                            <Loader>Processing Data...</Loader>
                            <Typography variant="omega" style={{ color: THEME.textSecondary }}>
                                Please wait while we analyze your metrics
                            </Typography>
                        </Flex>
                    ) : stats ? (
                        <>
                            {/* Main Metrics */}
                            <Grid.Root gap={5} style={{ marginBottom: '32px' }}>
                                <Grid.Item col={3} s={6} xs={12}>
                                    <MetricCard $accentColor={THEME.info}>
                                        <CardBody padding={4} style={{
                                            height: '100%',
                                            minHeight: '110px',
                                            width: '100%',
                                            display: 'flex',
                                            flexDirection: 'column',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            textAlign: 'center'
                                        }}>
                                            <Box style={{ textAlign: 'center' }}>
                                                <Typography
                                                    variant="sigma"
                                                    style={{
                                                        color: THEME.textSecondary,
                                                        textTransform: 'uppercase',
                                                        marginBottom: '12px',
                                                        display: 'block',
                                                        letterSpacing: '0.5px'
                                                    }}
                                                >
                                                    Total Messages
                                                </Typography>
                                                <Typography
                                                    variant="alpha"
                                                    fontWeight="bold"
                                                    style={{ color: THEME.textPrimary }}
                                                >
                                                    {stats.totalMessages.toLocaleString()}
                                                </Typography>
                                            </Box>
                                        </CardBody>
                                    </MetricCard>
                                </Grid.Item>

                                <Grid.Item col={3} s={6} xs={12}>
                                    <MetricCard $accentColor={THEME.purple}>
                                        <CardBody padding={4} style={{
                                            height: '100%',
                                            minHeight: '110px',
                                            width: '100%',
                                            display: 'flex',
                                            flexDirection: 'column',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            textAlign: 'center'
                                        }}>
                                            <Box style={{ textAlign: 'center' }}>
                                                <Typography
                                                    variant="sigma"
                                                    style={{
                                                        color: THEME.textSecondary,
                                                        textTransform: 'uppercase',
                                                        marginBottom: '12px',
                                                        display: 'block',
                                                        letterSpacing: '0.5px'
                                                    }}
                                                >
                                                    Active Customers
                                                </Typography>
                                                <Typography
                                                    variant="alpha"
                                                    fontWeight="bold"
                                                    style={{ color: THEME.textPrimary }}
                                                >
                                                    {stats.totalCustomersActive.toLocaleString()}
                                                </Typography>
                                            </Box>
                                        </CardBody>
                                    </MetricCard>
                                </Grid.Item>

                                <Grid.Item col={3} s={6} xs={12}>
                                    <MetricCard $accentColor={THEME.success}>
                                        <CardBody padding={4} style={{
                                            height: '100%',
                                            minHeight: '110px',
                                            width: '100%',
                                            display: 'flex',
                                            flexDirection: 'column',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            textAlign: 'center'
                                        }}>
                                            <Box style={{ textAlign: 'center' }}>
                                                <Typography
                                                    variant="sigma"
                                                    style={{
                                                        color: THEME.textSecondary,
                                                        textTransform: 'uppercase',
                                                        marginBottom: '12px',
                                                        display: 'block',
                                                        letterSpacing: '0.5px'
                                                    }}
                                                >
                                                    Active Conversations
                                                </Typography>
                                                <Typography
                                                    variant="alpha"
                                                    fontWeight="bold"
                                                    style={{ color: THEME.textPrimary }}
                                                >
                                                    {stats.totalConversationsActive.toLocaleString()}
                                                </Typography>
                                            </Box>
                                        </CardBody>
                                    </MetricCard>
                                </Grid.Item>

                                <Grid.Item col={3} s={6} xs={12}>
                                    <MetricCard $accentColor={THEME.primary}>
                                        <CardBody padding={4} style={{
                                            height: '100%',
                                            minHeight: '110px',
                                            width: '100%',
                                            display: 'flex',
                                            flexDirection: 'column',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            textAlign: 'center'
                                        }}>
                                            <Flex
                                                justifyContent="space-between"
                                                alignItems="center"
                                                direction={isMobile ? "column" : "row"}
                                                style={{ gap: isMobile ? '12px' : '13px' }}
                                            >
                                                <Box style={{ flex: 1, textAlign: isMobile ? 'center' : 'left' }}>
                                                    <Typography
                                                        variant="sigma"
                                                        style={{
                                                            color: THEME.textSecondary,
                                                            textTransform: 'uppercase',
                                                            marginBottom: '12px',
                                                            display: 'block',
                                                            letterSpacing: '0.5px'
                                                        }}
                                                    >
                                                        Total bot message
                                                    </Typography>
                                                    <Typography
                                                        variant="alpha"
                                                        fontWeight="bold"
                                                        style={{
                                                            color: THEME.textPrimary,
                                                            paddingLeft: isMobile ? '0' : '32px'
                                                        }}
                                                    >
                                                        {stats.botMessages.toLocaleString()}
                                                    </Typography>
                                                </Box>
                                                {!isMobile && (
                                                    <CircularProgress $percentage={botEfficiency} $color={THEME.primary}>
                                                        <ProgressText style={{ paddingLeft: '3px' }}>{botEfficiency}%</ProgressText>
                                                    </CircularProgress>
                                                )}
                                            </Flex>
                                        </CardBody>
                                    </MetricCard>
                                </Grid.Item>
                            </Grid.Root>

                            {/* Charts & System Sections */}
                            <Grid.Root gap={5} style={{ marginBottom: '24px' }}>
                                {/* Daily Volume Chart */}
                                <Grid.Item col={9} s={12}>
                                    <StyledCard style={{ height: '100%' }}>
                                        <CardBody padding={6}>
                                            <Box style={{ marginBottom: '32px' }}>
                                                <Typography variant="delta" fontWeight="bold" style={{ color: THEME.textPrimary, marginBottom: '12px', display: 'block' }}>
                                                    Daily Message Volume
                                                </Typography>
                                            </Box>
                                            <VolumeChart data={volume} />
                                        </CardBody>
                                    </StyledCard>
                                </Grid.Item>

                                <Grid.Item col={3} s={12}>
                                    <StyledCard style={{ height: '100%' }}>
                                        <CardBody padding={6}>
                                            <Flex direction="column" alignItems="stretch" gap={6}>
                                                <Box>
                                                    <Typography variant="delta" fontWeight="bold" style={{ color: THEME.textPrimary, display: 'block' }}>
                                                        System Overview
                                                    </Typography>
                                                </Box>

                                                <Box style={{ width: '100%' }}>
                                                    <Flex direction="column" gap={3}>
                                                        <SystemMetric
                                                            icon={<Message width="20" height="20" color={THEME.primary} />}
                                                            label="Total Conversations"
                                                            value={`${stats.totalConversations.toLocaleString()}`}
                                                            variant="info"
                                                        />
                                                        <SystemMetric
                                                            icon={<User width="20" height="20" color={THEME.primary} />}
                                                            label="Active Admins"
                                                            value={`${stats.adminPerformance.length}`}
                                                            variant="success"
                                                        />
                                                    </Flex>
                                                </Box>
                                            </Flex>
                                        </CardBody>
                                    </StyledCard>
                                </Grid.Item>
                            </Grid.Root>

                            {/* Bottom Sections (Admin Performance & Hourly Activity) */}
                            <Flex gap={5} style={{ width: '100%', alignItems: 'stretch' }} wrap="wrap">
                                <Box style={{ flex: 1, minWidth: '300px' }}>
                                    <StyledCard style={{ height: '100%' }}>
                                        <CardBody padding={6}>
                                            <Flex direction="column" alignItems="stretch" gap={6} style={{ width: '100%' }}>
                                                <Box>
                                                    <Typography variant="delta" fontWeight="bold" style={{ color: THEME.textPrimary }}>
                                                        Admin Performance
                                                    </Typography>
                                                </Box>

                                                {stats.adminPerformance && stats.adminPerformance.length > 0 ? (
                                                    <Box style={{ width: '100%' }}>
                                                        {stats.adminPerformance.slice(0, 5).map((admin, index) => (
                                                            <PerformanceRow key={admin.sender_id} $index={index}>
                                                                <Flex justifyContent="space-between" alignItems="center">
                                                                    <Flex alignItems="center" gap={4} style={{ flex: 1 }}>
                                                                        <Box
                                                                            style={{
                                                                                width: '48px',
                                                                                height: '48px',
                                                                                borderRadius: '12px',
                                                                                background: index === 0
                                                                                    ? `linear-gradient(135deg, ${THEME.primary} 0%, ${THEME.secondary} 100%)`
                                                                                    : THEME.border,
                                                                                display: 'flex',
                                                                                alignItems: 'center',
                                                                                justifyContent: 'center',
                                                                                fontWeight: 'bold',
                                                                                fontSize: '18px',
                                                                                color: index === 0 ? THEME.white : THEME.textPrimary,
                                                                            }}
                                                                        >
                                                                            #{index + 1}
                                                                        </Box>
                                                                        <Box style={{ flex: 1 }}>
                                                                            <Typography fontWeight="semiBold" style={{ color: THEME.textPrimary, marginBottom: '4px' }}>
                                                                                {admin.name}
                                                                            </Typography>
                                                                            <Typography variant="pi" style={{ color: THEME.textSecondary, paddingLeft: '6px', paddingRight: '16px' }}>
                                                                                ID: {admin.sender_id}
                                                                            </Typography>
                                                                        </Box>
                                                                    </Flex>

                                                                    <Flex alignItems="center" gap={4} style={{ minWidth: '150px' }}>
                                                                        <Box style={{ flex: 1, background: THEME.border, height: '10px', borderRadius: '6px', overflow: 'hidden' }}>
                                                                            <ProgressBar
                                                                                $percentage={Math.max(5, (admin.count / stats.adminPerformance[0].count) * 100)}
                                                                                $color={THEME.info}
                                                                            />
                                                                        </Box>
                                                                        <Typography
                                                                            fontWeight="bold"
                                                                            style={{
                                                                                color: THEME.textPrimary,
                                                                                minWidth: '50px',
                                                                                textAlign: 'right',
                                                                                fontSize: '16px'
                                                                            }}
                                                                        >
                                                                            {admin.count.toLocaleString()}
                                                                        </Typography>
                                                                    </Flex>
                                                                </Flex>
                                                            </PerformanceRow>
                                                        ))}
                                                    </Box>
                                                ) : (
                                                    <CustomEmptyStateWrapper style={{ width: '100%' }}>
                                                        <Message width="48px" height="48px" color={THEME.textSecondary} style={{ marginBottom: '16px', opacity: 0.5 }} />
                                                        <Typography variant="delta" fontWeight="semiBold" style={{ color: THEME.textSecondary }}>
                                                            No admin activity found
                                                        </Typography>
                                                    </CustomEmptyStateWrapper>
                                                )}
                                            </Flex>
                                        </CardBody>
                                    </StyledCard>
                                </Box>

                                <Box style={{ flex: 1, minWidth: '300px' }}>
                                    <StyledCard style={{ height: '100%' }}>
                                        <CardBody padding={6}>
                                            <Flex direction="column" alignItems="stretch" gap={6} style={{ width: '100%' }}>
                                                <Box>
                                                    <Typography variant="delta" fontWeight="bold" style={{ color: THEME.textPrimary, display: 'block' }}>
                                                        Hourly Activity (Today UTC+7)
                                                    </Typography>
                                                    <Typography variant="pi" style={{ color: THEME.textSecondary, display: 'block', marginBottom: '16px' }}>
                                                        Activity trend from 00:00 until now
                                                    </Typography>
                                                    <ActivityTrendChart data={stats.activityTrend} />
                                                </Box>
                                            </Flex>
                                        </CardBody>
                                    </StyledCard>
                                </Box>
                            </Flex>
                        </>
                    ) : (
                        <CustomEmptyStateWrapper style={{ width: '100%' }}>
                            <ChartPie width="120px" height="120px" color={THEME.textSecondary} style={{ marginBottom: '24px', opacity: 0.3 }} />
                            <Typography variant="alpha" fontWeight="bold" style={{ color: THEME.textPrimary, marginBottom: '8px' }}>
                                No Data Available
                            </Typography>
                            <Typography variant="delta" style={{ color: THEME.textSecondary }}>
                                We couldn't find any statistics for the selected filters.
                            </Typography>
                        </CustomEmptyStateWrapper>
                    )}
                </Box>
            </Layouts.Content>
        </DashboardWrapper>
    );
};

/* ===== SUB-COMPONENTS ===== */
const SystemMetric = ({ icon, label, value, subtitle, variant }: any) => {
    const iconBg = variant === 'success' ? 'rgba(102,203,159,0.12)'
        : variant === 'info' ? 'rgba(91,141,239,0.08)'
            : 'rgba(247,147,111,0.08)';

    return (
        <Flex
            justifyContent="space-between"
            alignItems="center"
            padding={3}
            style={{
                background: THEME.white,
                borderRadius: '12px',
                border: `1px solid ${THEME.border}`,
                width: '100%',
                boxSizing: 'border-box',
            }}
        >
            <Flex alignItems="center" gap={3} style={{ flex: 1 }}>
                <IconBox $bgColor={iconBg} style={{ width: 48, height: 48, borderRadius: 10 }}>
                    {icon}
                </IconBox>

                <Box>
                    <Typography
                        variant="pi"
                        fontWeight="semiBold"
                        style={{ color: THEME.textPrimary, marginBottom: '4px', display: 'block' }}
                    >
                        {label}
                    </Typography>
                    {subtitle && (
                        <Typography variant="pi" style={{ color: THEME.textSecondary, fontSize: 12 }}>
                            {subtitle}
                        </Typography>
                    )}
                </Box>
            </Flex>

            <StatBadge $variant={variant}>
                {value}
            </StatBadge>
        </Flex>
    );
};

const VolumeChart = ({ data }: { data: DailyVolume[] }) => {
    const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

    if (!data.length) {
        return (
            <Flex justifyContent="center" alignItems="center" style={{ height: '300px' }}>
                <Typography style={{ color: THEME.textSecondary }}>No volume data available</Typography>
            </Flex>
        );
    }

    const maxVal = Math.max(...data.map(d => d.count), 1);
    const padding = { top: 20, right: 20, bottom: 20, left: 20 };
    const chartWidth = 800;
    const chartHeight = 280;
    const innerWidth = chartWidth - padding.left - padding.right;
    const innerHeight = chartHeight - padding.top - padding.bottom;

    // Generate path data for line
    const points = data.map((d, i) => {
        const x = padding.left + (i / Math.max(data.length - 1, 1)) * innerWidth;
        const y = padding.top + innerHeight - (d.count / maxVal) * innerHeight;
        return { x, y, count: d.count, date: d.date };
    });

    const linePath = points.map((p, i) =>
        `${i === 0 ? 'M' : 'L'} ${p.x},${p.y}`
    ).join(' ');

    const areaPath = `M ${padding.left},${padding.top + innerHeight} ${linePath} L ${points[points.length - 1].x},${padding.top + innerHeight} Z`;

    return (
        <Box>
            {/* Chart Container */}
            <Box style={{ height: '280px', position: 'relative', marginBottom: '20px' }}>
                <LineChartSVG viewBox={`0 0 ${chartWidth} ${chartHeight}`} preserveAspectRatio="xMidYMid meet">
                    <defs>
                        <linearGradient id="areaGradient" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor={THEME.primary} stopOpacity="0.2" />
                            <stop offset="100%" stopColor={THEME.primary} stopOpacity="0.02" />
                        </linearGradient>
                    </defs>

                    {/* Grid lines */}
                    {[0, 0.25, 0.5, 0.75, 1].map((ratio, i) => {
                        const y = padding.top + innerHeight * (1 - ratio);
                        return (
                            <line
                                key={i}
                                x1={padding.left}
                                y1={y}
                                x2={chartWidth - padding.right}
                                y2={y}
                                stroke={THEME.border}
                                strokeWidth="1"
                                strokeDasharray="4 4"
                                opacity="0.5"
                            />
                        );
                    })}

                    {/* Area under line */}
                    <ChartArea d={areaPath} />

                    {/* Line */}
                    <ChartPath d={linePath} />

                    {/* Data points */}
                    {points.map((p, i) => (
                        <g key={i}>
                            <ChartDot
                                cx={p.x}
                                cy={p.y}
                                r={hoveredIndex === i ? 6 : 4}
                                onMouseEnter={() => setHoveredIndex(i)}
                                onMouseLeave={() => setHoveredIndex(null)}
                            />
                            {hoveredIndex === i && (
                                <g>
                                    <rect
                                        x={p.x - 60}
                                        y={p.y - 65}
                                        width="120"
                                        height="50"
                                        fill={THEME.white}
                                        stroke={THEME.primary}
                                        strokeWidth="2"
                                        rx="8"
                                        style={{ filter: 'drop-shadow(0 2px 8px rgba(0,0,0,0.15))' }}
                                    />
                                    <text
                                        x={p.x}
                                        y={p.y - 45}
                                        textAnchor="middle"
                                        fill={THEME.textSecondary}
                                        fontSize="11"
                                        fontWeight="600"
                                    >
                                        {new Date(p.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                                    </text>
                                    <text
                                        x={p.x}
                                        y={p.y - 27}
                                        textAnchor="middle"
                                        fill={THEME.primary}
                                        fontSize="16"
                                        fontWeight="bold"
                                    >
                                        {p.count.toLocaleString()}
                                    </text>
                                </g>
                            )}
                        </g>
                    ))}
                </LineChartSVG>
            </Box>

            {/* X-axis labels with proper spacing */}
            <Divider style={{ marginBottom: '16px', background: THEME.border }} />

            <Flex justifyContent="space-between" style={{ padding: '0 12px' }}>
                {data.map((d, i) => {
                    if (data.length > 15 && i % Math.ceil(data.length / 10) !== 0 && i !== data.length - 1) {
                        return null;
                    }
                    return (
                        <Typography
                            key={i}
                            variant="pi"
                            style={{
                                color: THEME.textSecondary,
                                fontSize: '11px',
                                fontWeight: '500'
                            }}
                        >
                            {new Date(d.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                        </Typography>
                    );
                })}
            </Flex>
        </Box>
    );
};


const ActivityTrendChart = ({ data }: { data: ActivityTrend[] }) => {
    const [hovered, setHovered] = useState<any>(null);

    if (!data || !data.length) return <Typography variant="pi" style={{ color: THEME.textSecondary }}>No data</Typography>;

    const maxVal = Math.max(...data.map(d => d.count), 5);
    const padding = { top: 15, right: 35, bottom: 25, left: 35 };
    const chartWidth = 600;
    const chartHeight = 220;
    const innerWidth = chartWidth - padding.left - padding.right;
    const innerHeight = chartHeight - padding.top - padding.bottom;

    const points = data.map((d, i) => {
        const x = padding.left + (i / 23) * innerWidth;
        const y = padding.top + innerHeight - (d.count / maxVal) * innerHeight;
        return { x, y, count: d.count, hour: d.hour, label: d.label };
    });

    const linePath = points.map((p, i) =>
        `${i === 0 ? 'M' : 'L'} ${p.x},${p.y}`
    ).join(' ');

    const areaPath = `M ${padding.left},${padding.top + innerHeight} ${linePath} L ${points[points.length - 1].x},${padding.top + innerHeight} Z`;

    return (
        <Box style={{ width: '100%' }}>
            <Box style={{ height: '220px', position: 'relative', width: '100%' }}>
                <svg viewBox={`0 0 ${chartWidth} ${chartHeight}`} preserveAspectRatio="none" style={{ width: '100%', height: '100%' }}>
                    <defs>
                        <linearGradient id="trendGradient" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor={THEME.primary} stopOpacity="0.15" />
                            <stop offset="100%" stopColor={THEME.primary} stopOpacity="0.01" />
                        </linearGradient>
                    </defs>

                    {/* Grid lines */}
                    {[0, 0.5, 1].map((ratio, i) => {
                        const y = padding.top + innerHeight * (1 - ratio);
                        return (
                            <line key={i} x1={padding.left} y1={y} x2={chartWidth - padding.right} y2={y}
                                stroke={THEME.border} strokeWidth="1" strokeDasharray="3 3" opacity="0.4" />
                        );
                    })}

                    {/* Area & Line */}
                    <path d={areaPath} fill="url(#trendGradient)" style={{ transition: 'all 0.5s' }} />
                    <path d={linePath} fill="none" stroke={THEME.primary} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ transition: 'all 0.5s' }} />

                    {/* Interactive Hotspots */}
                    {points.map((p, i) => (
                        <g key={i}>
                            <rect
                                x={p.x - (innerWidth / 46)}
                                y={padding.top}
                                width={innerWidth / 23}
                                height={innerHeight}
                                fill="transparent"
                                onMouseEnter={() => setHovered(p)}
                                onMouseLeave={() => setHovered(null)}
                                style={{ cursor: 'pointer' }}
                            />
                            {hovered?.hour === p.hour && (
                                <g pointerEvents="none">
                                    <line x1={p.x} y1={padding.top} x2={p.x} y2={padding.top + innerHeight} stroke={THEME.primary} strokeWidth="1" strokeDasharray="4 2" />
                                    <circle cx={p.x} cy={p.y} r="5" fill={THEME.primary} />
                                    <circle cx={p.x} cy={p.y} r="8" fill={THEME.primary} fillOpacity="0.2" />
                                </g>
                            )}
                        </g>
                    ))}

                    {/* Peak Dot (if not hovered) */}
                    {!hovered && points.map((p, i) => (
                        p.count === Math.max(...data.map(d => d.count)) && p.count > 0 && (
                            <circle key={i} cx={p.x} cy={p.y} r="4" fill={THEME.white} stroke={THEME.primary} strokeWidth="2" pointerEvents="none" />
                        )
                    ))}
                </svg>

                {/* Tooltip Overlay */}
                {hovered && (
                    <Box style={{
                        position: 'absolute',
                        top: hovered.y - 45,
                        left: `${(hovered.x / chartWidth) * 100}%`,
                        transform: 'translateX(-50%)',
                        background: 'rgba(0, 0, 0, 0.85)',
                        color: THEME.white,
                        padding: '6px 10px',
                        borderRadius: '6px',
                        fontSize: '11px',
                        pointerEvents: 'none',
                        zIndex: 10,
                        boxShadow: '0 4px 12px rgba(0,0,0,0.2)',
                        textAlign: 'center',
                        whiteSpace: 'nowrap'
                    }}>
                        <div style={{ fontWeight: 'bold' }}>{hovered.label || `${hovered.hour}:00`}</div>
                        <div>{hovered.count} messages</div>
                    </Box>
                )}
            </Box>

            <Flex justifyContent="space-between" marginTop={2} style={{ borderTop: `1px solid ${THEME.border}`, paddingTop: '10px', paddingLeft: '35px', paddingRight: '35px' }}>
                {data.filter((_, i) => i % 5 === 0 || i === 23).map((d, i) => (
                    <Typography key={i} variant="pi" style={{ fontSize: 10, color: THEME.textSecondary, fontWeight: d.hour % 12 === 0 ? 'bold' : 'normal' }}>
                        {d.label || `${d.hour}:00`}
                    </Typography>
                ))}
            </Flex>
        </Box>
    );
};

export default StatisticsDashboard;