import { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Grid,
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { Link as RouterLink } from 'react-router';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { getApiErrorMessage } from '../api/client';
import { insightsApi } from '../api/insights';
import { useAuth } from '../auth/AuthContext';
import BecomeProsumerSection from '../components/BecomeProsumerSection';
import DataTable from '../components/DataTable';
import ProsumerVerificationSection from '../components/ProsumerVerificationSection';
import { palette } from '../theme';
import { getTodayLocalIso } from '../utils/dates';

function KpiCard({ title, value, subtitle, accent = palette.moss }) {
  return (
    <Paper sx={{ p: 2.5, height: '100%' }}>
      <Typography variant="caption" sx={{ color: palette.inkMuted, fontWeight: 600, letterSpacing: '0.04em' }}>
        {title.toUpperCase()}
      </Typography>
      <Typography variant="h4" className="tabular-nums" sx={{ mt: 0.75, mb: 0.5, color: accent }}>
        {value}
      </Typography>
      {subtitle && (
        <Typography variant="caption" color="text.secondary">
          {subtitle}
        </Typography>
      )}
    </Paper>
  );
}

const formatNumber = (val, decimals = 1) =>
  Number(val || 0).toLocaleString(undefined, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });

export default function Dashboard() {
  const { user, hasRole } = useAuth();
  const todayIso = getTodayLocalIso();
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadInsights = useCallback(async (fromDate, toDate) => {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (fromDate) params.from = fromDate;
      if (toDate) params.to = toDate;
      const res = await insightsApi.getCommunity(params);
      setData(res);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load community insights'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    insightsApi
      .getCommunity({})
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active) setError(getApiErrorMessage(err, 'Failed to load community insights'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleFilterSubmit = (e) => {
    e.preventDefault();
    const today = getTodayLocalIso();
    if ((from && from > today) || (to && to > today)) {
      setError(`Date range cannot include future dates (must be on or before ${today}).`);
      return;
    }
    if (from && to && to < from) {
      setError('To date must be on or after From date.');
      return;
    }
    loadInsights(from, to);
  };

  const handleReset = () => {
    setFrom('');
    setTo('');
    loadInsights('', '');
  };

  const areaColumns = [
    { key: 'area', label: 'Neighborhood Area' },
    { key: 'installationCount', label: 'Installations', align: 'right' },
    {
      key: 'totalCapacityKw',
      label: 'Capacity (kW)',
      align: 'right',
      render: (r) => formatNumber(r.totalCapacityKw, 2),
    },
    {
      key: 'generationKwh',
      label: 'Approved Generation (kWh)',
      align: 'right',
      render: (r) => formatNumber(r.generationKwh, 1),
    },
    {
      key: 'consumptionKwh',
      label: 'Approved Consumption (kWh)',
      align: 'right',
      render: (r) => formatNumber(r.consumptionKwh, 1),
    },
    {
      key: 'selfConsumptionKwh',
      label: 'Self-Consumption (kWh)',
      align: 'right',
      render: (r) => formatNumber(r.selfConsumptionKwh, 1),
    },
  ];

  const chartData = (data?.monthlyTrends || []).map((t) => ({
    month: t.month,
    Generation: Number(t.generationKwh),
    Consumption: Number(t.consumptionKwh),
    SelfConsumption: Number(t.selfConsumptionKwh),
  }));

  return (
    <Stack spacing={3}>
      <Box
        sx={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'flex-end',
          gap: 2,
        }}
      >
        <Box>
          <Typography variant="h4">Community Energy Dashboard</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            Welcome, {user?.name}. All figures reflect verified, coordinator-approved readings only.
          </Typography>
        </Box>
        <Stack direction="row" spacing={1}>
          {hasRole('PROSUMER', 'COORDINATOR') && (
            <Button component={RouterLink} to="/readings" variant="contained" size="small">
              Submit Reading
            </Button>
          )}
          {hasRole('COORDINATOR') && (
            <Button component={RouterLink} to="/review-queue" variant="outlined" size="small">
              Review Queue
            </Button>
          )}
        </Stack>
      </Box>

      {(hasRole('MEMBER') || hasRole('PROSUMER')) && <BecomeProsumerSection />}

      {hasRole('COORDINATOR') && <ProsumerVerificationSection />}

      <Paper component="form" onSubmit={handleFilterSubmit} sx={{ p: 2.25 }}>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ alignItems: { sm: 'center' } }}>
          <TextField
            label="From date"
            type="date"
            size="small"
            value={from}
            onChange={(e) => {
              const val = e.target.value;
              if (val && val > todayIso) {
                setError(`Date range cannot include future dates (max ${todayIso}).`);
                return;
              }
              setError('');
              setFrom(val);
            }}
            slotProps={{
              inputLabel: { shrink: true },
              htmlInput: { max: to && to < todayIso ? to : todayIso },
            }}
          />
          <TextField
            label="To date"
            type="date"
            size="small"
            value={to}
            onChange={(e) => {
              const val = e.target.value;
              if (val && val > todayIso) {
                setError(`Date range cannot include future dates (max ${todayIso}).`);
                return;
              }
              setError('');
              setTo(val);
            }}
            slotProps={{
              inputLabel: { shrink: true },
              htmlInput: { min: from || undefined, max: todayIso },
            }}
          />
          <Button type="submit" variant="outlined" size="small" disabled={loading}>
            Apply Range
          </Button>
          {(from || to) && (
            <Button type="button" size="small" color="inherit" onClick={handleReset} disabled={loading}>
              Reset
            </Button>
          )}
        </Stack>
      </Paper>

      {error && <Alert severity="error">{error}</Alert>}

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <KpiCard
            title="Approved Generation"
            value={`${formatNumber(data?.totalGenerationKwh)} kWh`}
            subtitle={`${data?.approvedReadingsCount || 0} approved readings`}
            accent={palette.moss}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <KpiCard
            title="Approved Consumption"
            value={`${formatNumber(data?.totalConsumptionKwh)} kWh`}
            subtitle={`Net surplus: ${formatNumber(data?.netSurplusKwh)} kWh`}
            accent={palette.slateBlue}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <KpiCard
            title="Est. Self-Consumption"
            value={`${formatNumber(data?.selfConsumptionRatePct)}%`}
            subtitle={`${formatNumber(data?.totalSelfConsumptionKwh)} kWh matched locally`}
            accent={palette.ochre}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <KpiCard
            title="Participating Units"
            value={`${data?.activeInstallationsCount || 0} / ${data?.totalRegisteredInstallations || 0}`}
            subtitle={`${formatNumber(data?.totalRegisteredCapacityKw, 2)} kW across ${data?.activeProsumersCount || 0} prosumer(s)`}
            accent={palette.ink}
          />
        </Grid>
      </Grid>

      <Paper sx={{ p: 3 }}>
        <Typography variant="h6" gutterBottom>
          Monthly Generation & Consumption Trends
        </Typography>
        {chartData.length === 0 ? (
          <Typography variant="body2" color="text.secondary" sx={{ py: 6, textAlign: 'center' }}>
            {loading
              ? 'Loading trend data...'
              : 'No approved energy readings in this range yet. Once readings are submitted and approved, trends appear here.'}
          </Typography>
        ) : (
          <Box sx={{ width: '100%', height: 320, mt: 2 }}>
            <ResponsiveContainer>
              <AreaChart data={chartData} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={palette.border} vertical={false} />
                <XAxis dataKey="month" stroke={palette.inkMuted} fontSize={12} />
                <YAxis stroke={palette.inkMuted} fontSize={12} unit=" kWh" width={76} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: palette.surface,
                    border: `1px solid ${palette.border}`,
                    borderRadius: 8,
                    fontSize: '0.84rem',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '0.82rem' }} />
                <Area
                  type="monotone"
                  dataKey="Generation"
                  stroke={palette.moss}
                  fill={palette.mossSoft}
                  strokeWidth={2}
                  name="Generation (kWh)"
                />
                <Area
                  type="monotone"
                  dataKey="Consumption"
                  stroke={palette.slateBlue}
                  fill={palette.slateSoft}
                  strokeWidth={2}
                  name="Consumption (kWh)"
                />
                <Area
                  type="monotone"
                  dataKey="SelfConsumption"
                  stroke={palette.ochre}
                  fill={palette.ochreSoft}
                  strokeWidth={2}
                  name="Self-Consumption (kWh)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </Box>
        )}
      </Paper>

      <Box>
        <Typography variant="h6" gutterBottom>
          Neighborhood Area Breakdown
        </Typography>
        <DataTable
          columns={areaColumns}
          rows={data?.areaBreakdown || []}
          rowKey={(r) => r.area}
          loading={loading}
          emptyMessage="No installations registered yet."
        />
      </Box>
    </Stack>
  );
}
