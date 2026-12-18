<<<<<<< HEAD
import { useCallback, useEffect, useState } from 'react';
=======
>>>>>>> e5f0113f83cb7e0136cc46bd59bcbb640e79f9e7
import {
  Alert,
  Box,
  Button,
  Grid,
<<<<<<< HEAD
=======
  MenuItem,
>>>>>>> e5f0113f83cb7e0136cc46bd59bcbb640e79f9e7
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
<<<<<<< HEAD
import { Link as RouterLink } from 'react-router';
import {
  Area,
  AreaChart,
=======
import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import {
  Bar,
  BarChart,
>>>>>>> e5f0113f83cb7e0136cc46bd59bcbb640e79f9e7
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
<<<<<<< HEAD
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
=======
import { fetchCommunityInsights } from '../api/insights';
import { fetchInstallations } from '../api/installations';
import { useAuth } from '../auth/useAuth';
import { palette } from '../theme';

function StatCard({ label, value, hint, accent = palette.moss }) {
  return (
    <Paper sx={{ p: 2.5, height: '100%' }}>
      <Typography variant="caption" sx={{ color: palette.inkMuted, fontWeight: 600, letterSpacing: '0.04em' }}>
        {label.toUpperCase()}
      </Typography>
      <Typography variant="h4" className="tabular-nums" sx={{ mt: 0.75, mb: 0.5, color: accent }}>
        {value}
      </Typography>
      <Typography variant="caption" color="text.secondary">
        {hint}
      </Typography>
>>>>>>> e5f0113f83cb7e0136cc46bd59bcbb640e79f9e7
    </Paper>
  );
}

<<<<<<< HEAD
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
=======
export default function Dashboard() {
  const { user } = useAuth();
  const [area, setArea] = useState('ALL');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [insights, setInsights] = useState(null);
  const [areas, setAreas] = useState([]);

  useEffect(() => {
    fetchInstallations().then(({ data }) => {
      const uniqueAreas = Array.from(new Set((data || []).map((i) => i.area))).sort();
      setAreas(uniqueAreas);
    });
  }, []);

  useEffect(() => {
    fetchCommunityInsights({ area, from, to }).then(({ data }) => setInsights(data));
  }, [area, from, to]);

  const totals = insights?.totals || {
    generationKwh: 0,
    consumptionKwh: 0,
    estimatedSelfConsumptionKwh: 0,
    selfConsumptionPct: 0,
    participatingInstallations: 0,
    totalInstallations: 0,
  };
  const statusCounts = insights?.statusCounts || { APPROVED: 0, PENDING: 0, REJECTED: 0 };
>>>>>>> e5f0113f83cb7e0136cc46bd59bcbb640e79f9e7

  return (
    <Stack spacing={3}>
      <Box
        sx={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
<<<<<<< HEAD
          alignItems: 'center',
=======
          alignItems: 'flex-end',
>>>>>>> e5f0113f83cb7e0136cc46bd59bcbb640e79f9e7
          gap: 2,
        }}
      >
        <Box>
<<<<<<< HEAD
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
=======
          <Typography variant="h4">Community Energy Insights</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            Welcome, {user?.name}. Aggregated totals below include <strong>approved readings only</strong>.
          </Typography>
        </Box>
        <Stack direction="row" spacing={1}>
          <Button component={Link} to="/readings" variant="contained" size="small">
            Submit Reading
          </Button>
          {user?.role === 'COORDINATOR' && (
            <Button component={Link} to="/review-queue" variant="outlined" size="small">
              Review Queue ({statusCounts.PENDING})
>>>>>>> e5f0113f83cb7e0136cc46bd59bcbb640e79f9e7
            </Button>
          )}
        </Stack>
      </Box>

<<<<<<< HEAD
      <Paper
        component="form"
        onSubmit={handleFilterSubmit}
        variant="outlined"
        sx={{ p: 2, borderRadius: 2.5 }}
      >
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems={{ sm: 'center' }}>
          <TextField
            label="From date"
=======
      {/* Filter Bar */}
      <Paper sx={{ p: 2 }}>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems={{ sm: 'center' }}>
          <TextField
            select
            label="Ward / Area"
            size="small"
            value={area}
            onChange={(e) => setArea(e.target.value)}
            sx={{ minWidth: 200 }}
          >
            <MenuItem value="ALL">All Cooperative Areas</MenuItem>
            {areas.map((a) => (
              <MenuItem key={a} value={a}>
                {a}
              </MenuItem>
            ))}
          </TextField>

          <TextField
            label="From Date"
>>>>>>> e5f0113f83cb7e0136cc46bd59bcbb640e79f9e7
            type="date"
            size="small"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
<<<<<<< HEAD
            InputLabelProps={{ shrink: true }}
          />
          <TextField
            label="To date"
=======
            slotProps={{ inputLabel: { shrink: true } }}
          />
          <TextField
            label="To Date"
>>>>>>> e5f0113f83cb7e0136cc46bd59bcbb640e79f9e7
            type="date"
            size="small"
            value={to}
            onChange={(e) => setTo(e.target.value)}
<<<<<<< HEAD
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
=======
            slotProps={{ inputLabel: { shrink: true } }}
          />

          {(area !== 'ALL' || from || to) && (
            <Button
              size="small"
              color="inherit"
              onClick={() => {
                setArea('ALL');
                setFrom('');
                setTo('');
              }}
            >
              Clear filters
            </Button>
          )}
        </Stack>
      </Paper>

      {/* Summary KPIs */}
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <StatCard
            label="Approved Generation"
            value={`${totals.generationKwh.toLocaleString()} kWh`}
            hint={`${statusCounts.APPROVED} approved ledger entries`}
            accent={palette.moss}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <StatCard
            label="Recorded Consumption"
            value={`${totals.consumptionKwh.toLocaleString()} kWh`}
            hint="Sum of approved period meters"
            accent={palette.slateBlue}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <StatCard
            label="Est. Self-Consumption"
            value={`${totals.selfConsumptionPct}%`}
            hint={`${totals.estimatedSelfConsumptionKwh.toLocaleString()} kWh matched locally`}
            accent={palette.ochre}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <StatCard
            label="Active Installations"
            value={`${totals.participatingInstallations} / ${totals.totalInstallations}`}
            hint={`${statusCounts.PENDING} pending · ${statusCounts.REJECTED} rejected excluded`}
            accent={palette.ink}
>>>>>>> e5f0113f83cb7e0136cc46bd59bcbb640e79f9e7
          />
        </Grid>
      </Grid>

<<<<<<< HEAD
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
=======
      {/* Trend Chart */}
      <Paper sx={{ p: 3 }}>
        <Box sx={{ mb: 2 }}>
          <Typography variant="h6">Monthly Generation vs. Consumption</Typography>
          <Typography variant="body2" color="text.secondary">
            Approved clean-energy output compared against member demand and estimated local overlap
          </Typography>
        </Box>

        <Box sx={{ width: '100%', height: 320 }}>
          {insights?.series?.length ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={insights.series} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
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
                <Bar dataKey="generationKwh" name="Generation (kWh)" fill={palette.moss} radius={[4, 4, 0, 0]} />
                <Bar dataKey="consumptionKwh" name="Consumption (kWh)" fill={palette.slateBlue} radius={[4, 4, 0, 0]} />
                <Bar dataKey="selfConsumptionKwh" name="Est. Self-Consumed (kWh)" fill={palette.ochre} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <Box sx={{ height: '100%', display: 'grid', placeItems: 'center' }}>
              <Typography variant="body2" color="text.secondary">
                No approved readings fall within the selected date or ward filters.
              </Typography>
            </Box>
          )}
        </Box>
      </Paper>

      <Alert
        severity="info"
        sx={{
          backgroundColor: palette.surfaceAlt,
          color: palette.inkMuted,
          border: `1px solid ${palette.border}`,
          '& .MuiAlert-icon': { color: palette.slateBlue },
        }}
      >
        Pending ({statusCounts.PENDING}) and rejected ({statusCounts.REJECTED}) submissions are excluded from official cooperative totals until verified by a coordinator. Estimated self-consumption is informational only and does not constitute settled energy billing.
      </Alert>
>>>>>>> e5f0113f83cb7e0136cc46bd59bcbb640e79f9e7
    </Stack>
  );
}
