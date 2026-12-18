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
import DataTable from '../components/DataTable';

function KpiCard({ title, value, subtitle, accent = 'primary.main' }) {
  return (
    <Paper variant="outlined" sx={{ p: 2.5, borderRadius: 2.5, height: '100%' }}>
      <Typography variant="caption" color="text.secondary" fontWeight={700} textTransform="uppercase">
        {title}
      </Typography>
      <Typography variant="h4" sx={{ mt: 1, mb: 0.5, color: accent }}>
        {value}
      </Typography>
      {subtitle && (
        <Typography variant="body2" color="text.secondary">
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
          alignItems: 'center',
          gap: 2,
        }}
      >
        <Box>
          <Typography variant="h4">Community Energy Dashboard</Typography>
          <Typography variant="body2" color="text.secondary">
            Welcome, {user?.name}. All figures reflect verified, coordinator-approved readings only.
          </Typography>
        </Box>
        <Stack direction="row" spacing={1}>
          {hasRole('PROSUMER', 'COORDINATOR') && (
            <Button component={RouterLink} to="/readings" variant="contained">
              Submit Reading
            </Button>
          )}
          {hasRole('COORDINATOR') && (
            <Button component={RouterLink} to="/review-queue" variant="outlined" color="secondary">
              Review Queue
            </Button>
          )}
        </Stack>
      </Box>

      <Paper
        component="form"
        onSubmit={handleFilterSubmit}
        variant="outlined"
        sx={{ p: 2, borderRadius: 2.5 }}
      >
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems={{ sm: 'center' }}>
          <TextField
            label="From date"
            type="date"
            size="small"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            InputLabelProps={{ shrink: true }}
          />
          <TextField
            label="To date"
            type="date"
            size="small"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            InputLabelProps={{ shrink: true }}
          />
          <Button type="submit" variant="contained" size="small">
            Apply Filter
          </Button>
          <Button type="button" variant="text" size="small" onClick={handleReset}>
            Reset
          </Button>
        </Stack>
      </Paper>

      {error && <Alert severity="error">{error}</Alert>}

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <KpiCard
            title="Approved Generation"
            value={`${formatNumber(data?.totalGenerationKwh)} kWh`}
            subtitle={`${data?.approvedReadingsCount || 0} verified reading(s)`}
            accent="primary.main"
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <KpiCard
            title="Total Consumption"
            value={`${formatNumber(data?.totalConsumptionKwh)} kWh`}
            subtitle={`Net surplus: ${formatNumber(data?.netSurplusKwh)} kWh`}
            accent="secondary.main"
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <KpiCard
            title="Self-Consumption"
            value={`${formatNumber(data?.selfConsumptionRatePct, 1)}%`}
            subtitle={`${formatNumber(data?.totalSelfConsumptionKwh)} kWh matched locally`}
            accent="success.main"
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <KpiCard
            title="Active Grid Capacity"
            value={`${formatNumber(data?.totalRegisteredCapacityKw, 1)} kW`}
            subtitle={`${data?.activeInstallationsCount || 0}/${data?.totalRegisteredInstallations || 0} installations reporting (${data?.activeProsumersCount || 0} prosumers)`}
          />
        </Grid>
      </Grid>

      <Paper variant="outlined" sx={{ p: 3, borderRadius: 2.5 }}>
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
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Area
                  type="monotone"
                  dataKey="Generation"
                  stroke="#0f766e"
                  fill="#99f6e4"
                  name="Generation (kWh)"
                />
                <Area
                  type="monotone"
                  dataKey="Consumption"
                  stroke="#d97706"
                  fill="#fde68a"
                  name="Consumption (kWh)"
                />
                <Area
                  type="monotone"
                  dataKey="SelfConsumption"
                  stroke="#15803d"
                  fill="#bbf7d0"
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
