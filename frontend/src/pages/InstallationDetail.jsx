<<<<<<< HEAD
import { useEffect, useState } from 'react';
=======
>>>>>>> e5f0113f83cb7e0136cc46bd59bcbb640e79f9e7
import {
  Alert,
  Box,
  Button,
<<<<<<< HEAD
  Chip,
  CircularProgress,
=======
>>>>>>> e5f0113f83cb7e0136cc46bd59bcbb640e79f9e7
  Grid,
  Paper,
  Stack,
  Typography,
} from '@mui/material';
<<<<<<< HEAD
import { Link as RouterLink, useParams } from 'react-router';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
=======
import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router';
import {
  Area,
  AreaChart,
  CartesianGrid,
>>>>>>> e5f0113f83cb7e0136cc46bd59bcbb640e79f9e7
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
<<<<<<< HEAD
import { getApiErrorMessage } from '../api/client';
import { insightsApi } from '../api/insights';
import { readingsApi } from '../api/readings';
import DataTable from '../components/DataTable';
import StatusChip from '../components/StatusChip';

const fmt = (val, dec = 1) =>
  Number(val || 0).toLocaleString(undefined, {
    minimumFractionDigits: dec,
    maximumFractionDigits: dec,
  });

export default function InstallationDetail() {
  const { id } = useParams();
  const [insights, setInsights] = useState(null);
  const [readings, setReadings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    Promise.all([insightsApi.getInstallation(id), readingsApi.listByInstallation(id)])
      .then(([insightData, readingData]) => {
        if (active) {
          setInsights(insightData);
          setReadings(readingData);
          setError('');
        }
      })
      .catch((err) => {
        if (active) setError(getApiErrorMessage(err, 'Failed to load installation details'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
        <CircularProgress />
      </Box>
    );
  }
=======
import { fetchInstallationDetail } from '../api/installations';
import DataTable from '../components/DataTable';
import StatusChip from '../components/StatusChip';
import { palette } from '../theme';

export default function InstallationDetail() {
  const { id } = useParams();
  const [detail, setDetail] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchInstallationDetail(id)
      .then(({ data }) => setDetail(data))
      .catch((err) => setError(err.message || 'Installation not found'));
  }, [id]);

  const chartData = useMemo(() => {
    if (!detail?.readings) return [];
    return detail.readings
      .filter((r) => r.status === 'APPROVED')
      .slice()
      .sort((a, b) => a.periodStart.localeCompare(b.periodStart))
      .map((r) => ({
        period: r.periodStart.slice(0, 7),
        generationKwh: r.generationKwh,
        consumptionKwh: r.consumptionKwh,
      }));
  }, [detail]);

  const columns = useMemo(
    () => [
      { key: 'id', label: 'Reading', render: (r) => `#${r.id}` },
      { key: 'period', label: 'Period', render: (r) => `${r.periodStart} → ${r.periodEnd}` },
      { key: 'generationKwh', label: 'Gen (kWh)', align: 'right', render: (r) => r.generationKwh.toFixed(1) },
      { key: 'consumptionKwh', label: 'Cons (kWh)', align: 'right', render: (r) => r.consumptionKwh.toFixed(1) },
      { key: 'source', label: 'Source' },
      { key: 'status', label: 'Status', render: (r) => <StatusChip value={r.status} /> },
      { key: 'quality', label: 'Quality', render: (r) => <StatusChip value={r.qualityFlag || 'NONE'} /> },
      {
        key: 'notes',
        label: 'Review / Correction Note',
        render: (r) => (
          <Typography variant="caption" color="text.secondary">
            {r.correctionReason ? `Correction (#${r.supersedesReadingId}): ${r.correctionReason}. ` : ''}
            {r.review?.comment || r.qualityNote || '—'}
          </Typography>
        ),
      },
    ],
    [],
  );
>>>>>>> e5f0113f83cb7e0136cc46bd59bcbb640e79f9e7

  if (error) {
    return (
      <Stack spacing={2}>
        <Alert severity="error">{error}</Alert>
<<<<<<< HEAD
        <Button component={RouterLink} to="/installations" variant="outlined" sx={{ alignSelf: 'flex-start' }}>
=======
        <Button component={Link} to="/installations" variant="outlined" sx={{ alignSelf: 'flex-start' }}>
>>>>>>> e5f0113f83cb7e0136cc46bd59bcbb640e79f9e7
          Back to Installations
        </Button>
      </Stack>
    );
  }

<<<<<<< HEAD
  const inst = insights?.installation;
  const chartData = (insights?.monthlyTrends || []).map((t) => ({
    month: t.month,
    Generation: Number(t.generationKwh),
    Consumption: Number(t.consumptionKwh),
    SelfConsumption: Number(t.selfConsumptionKwh),
  }));

  const readingColumns = [
    {
      key: 'period',
      label: 'Period',
      render: (r) => `${r.periodStart} → ${r.periodEnd}`,
    },
    {
      key: 'generationKwh',
      label: 'Generation (kWh)',
      align: 'right',
      render: (r) => fmt(r.generationKwh, 2),
    },
    {
      key: 'consumptionKwh',
      label: 'Consumption (kWh)',
      align: 'right',
      render: (r) => fmt(r.consumptionKwh, 2),
    },
    {
      key: 'source',
      label: 'Source',
      render: (r) => <StatusChip value={r.source} variant="outlined" />,
    },
    {
      key: 'status',
      label: 'Status',
      render: (r) => <StatusChip value={r.status} />,
    },
    {
      key: 'qualityFlag',
      label: 'Quality',
      render: (r) =>
        r.qualityFlag ? (
          <StatusChip value={r.qualityFlag} variant="outlined" />
        ) : (
          <Typography variant="caption" color="text.secondary">
            Clean
          </Typography>
        ),
    },
    {
      key: 'reviewComment',
      label: 'Review / Correction Note',
      render: (r) => r.reviewComment || r.correctionReason || '—',
    },
  ];

  return (
    <Stack spacing={3}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 2 }}>
        <Box>
          <Stack direction="row" spacing={1.5} alignItems="center">
            <Typography variant="h4">Installation #{inst?.id}</Typography>
            <StatusChip value={inst?.type} />
          </Stack>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            Area: {inst?.area} • Owner: {inst?.ownerName}
            {inst?.capacityKw != null ? ` • Capacity: ${Number(inst.capacityKw).toFixed(2)} kW` : ''}
            {inst?.commissionedOn ? ` • Commissioned: ${inst.commissionedOn}` : ''}
          </Typography>
        </Box>
        <Button component={RouterLink} to="/installations" variant="outlined">
          Back to Installations
=======
  if (!detail) {
    return <Typography color="text.secondary">Loading installation details...</Typography>;
  }

  const { installation, readings } = detail;

  return (
    <Stack spacing={3}>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 2, alignItems: 'center' }}>
        <Box>
          <Button component={Link} to="/installations" size="small" color="inherit" sx={{ mb: 0.5, px: 0 }}>
            ← All Installations
          </Button>
          <Stack direction="row" spacing={1.5} alignItems="center">
            <Typography variant="h4">{installation.label}</Typography>
            <StatusChip value={installation.type} size="medium" />
          </Stack>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            Area: {installation.area} · Owner: {installation.ownerName}
          </Typography>
        </Box>
        <Button component={Link} to={`/readings?installationId=${installation.id}`} variant="contained">
          Submit Reading for #{installation.id}
>>>>>>> e5f0113f83cb7e0136cc46bd59bcbb640e79f9e7
        </Button>
      </Box>

      <Grid container spacing={2}>
<<<<<<< HEAD
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Paper variant="outlined" sx={{ p: 2.5, borderRadius: 2.5 }}>
            <Typography variant="caption" color="text.secondary" fontWeight={700}>
              APPROVED GENERATION
            </Typography>
            <Typography variant="h5" color="primary.main" sx={{ mt: 0.5 }}>
              {fmt(insights?.totalGenerationKwh)} kWh
            </Typography>
          </Paper>
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Paper variant="outlined" sx={{ p: 2.5, borderRadius: 2.5 }}>
            <Typography variant="caption" color="text.secondary" fontWeight={700}>
              CONSUMPTION
            </Typography>
            <Typography variant="h5" color="secondary.main" sx={{ mt: 0.5 }}>
              {fmt(insights?.totalConsumptionKwh)} kWh
            </Typography>
          </Paper>
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Paper variant="outlined" sx={{ p: 2.5, borderRadius: 2.5 }}>
            <Typography variant="caption" color="text.secondary" fontWeight={700}>
              SELF-CONSUMPTION RATE
            </Typography>
            <Typography variant="h5" color="success.main" sx={{ mt: 0.5 }}>
              {fmt(insights?.selfConsumptionRatePct)}%
            </Typography>
          </Paper>
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Paper variant="outlined" sx={{ p: 2.5, borderRadius: 2.5 }}>
            <Typography variant="caption" color="text.secondary" fontWeight={700}>
              DATA COMPLETENESS
            </Typography>
            <Typography variant="h5" sx={{ mt: 0.5 }}>
              {fmt(insights?.completenessPct)}%
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {insights?.approvedReadingsCount || 0} approved • {insights?.flaggedReadingsCount || 0} flagged
=======
        <Grid size={{ xs: 12, sm: 4 }}>
          <Paper sx={{ p: 2 }}>
            <Typography variant="caption" color="text.secondary">
              RATED CAPACITY
            </Typography>
            <Typography variant="h5" className="tabular-nums" sx={{ mt: 0.5 }}>
              {installation.capacityKw ? `${installation.capacityKw} kW` : 'Metered Load Only'}
            </Typography>
          </Paper>
        </Grid>
        <Grid size={{ xs: 12, sm: 4 }}>
          <Paper sx={{ p: 2 }}>
            <Typography variant="caption" color="text.secondary">
              COMMISSIONED ON
            </Typography>
            <Typography variant="h5" className="tabular-nums" sx={{ mt: 0.5 }}>
              {installation.commissionedOn || 'Not specified'}
            </Typography>
          </Paper>
        </Grid>
        <Grid size={{ xs: 12, sm: 4 }}>
          <Paper sx={{ p: 2 }}>
            <Typography variant="caption" color="text.secondary">
              RECORDED SUBMISSIONS
            </Typography>
            <Typography variant="h5" className="tabular-nums" sx={{ mt: 0.5 }}>
              {readings.length} periods
>>>>>>> e5f0113f83cb7e0136cc46bd59bcbb640e79f9e7
            </Typography>
          </Paper>
        </Grid>
      </Grid>

<<<<<<< HEAD
      {insights?.missingPeriods?.length > 0 && (
        <Paper variant="outlined" sx={{ p: 2.5, borderRadius: 2.5 }}>
          <Typography variant="subtitle2" fontWeight={700} gutterBottom>
            Missing Monthly Periods Detected
          </Typography>
          <Stack direction="row" flexWrap="wrap" gap={1}>
            {insights.missingPeriods.map((m) => (
              <Chip key={m} label={m} color="warning" size="small" variant="outlined" />
            ))}
          </Stack>
        </Paper>
      )}

      <Paper variant="outlined" sx={{ p: 3, borderRadius: 2.5 }}>
        <Typography variant="h6" gutterBottom>
          Monthly Performance (Approved Readings)
        </Typography>
        {chartData.length === 0 ? (
          <Typography variant="body2" color="text.secondary" sx={{ py: 5, textAlign: 'center' }}>
            No approved readings available for this installation yet.
          </Typography>
        ) : (
          <Box sx={{ width: '100%', height: 300, mt: 2 }}>
            <ResponsiveContainer>
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey="Generation" fill="#0f766e" name="Generation (kWh)" />
                <Bar dataKey="Consumption" fill="#d97706" name="Consumption (kWh)" />
                <Bar dataKey="SelfConsumption" fill="#15803d" name="Self-Consumption (kWh)" />
              </BarChart>
            </ResponsiveContainer>
          </Box>
        )}
      </Paper>

      <Box>
        <Typography variant="h6" gutterBottom>
          Reading History
        </Typography>
        <DataTable
          columns={readingColumns}
          rows={readings}
          emptyMessage="No readings recorded for this installation yet."
        />
      </Box>
=======
      <Paper sx={{ p: 3 }}>
        <Typography variant="h6" gutterBottom>
          Approved Output & Consumption Trend
        </Typography>
        <Box sx={{ width: '100%', height: 260 }}>
          {chartData.length ? (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke={palette.border} vertical={false} />
                <XAxis dataKey="period" stroke={palette.inkMuted} fontSize={12} />
                <YAxis stroke={palette.inkMuted} fontSize={12} unit=" kWh" width={72} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: palette.surface,
                    border: `1px solid ${palette.border}`,
                    borderRadius: 8,
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="generationKwh"
                  name="Generation (kWh)"
                  stroke={palette.moss}
                  fill={palette.mossSoft}
                  strokeWidth={2}
                />
                <Area
                  type="monotone"
                  dataKey="consumptionKwh"
                  name="Consumption (kWh)"
                  stroke={palette.slateBlue}
                  fill={palette.slateSoft}
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <Box sx={{ height: '100%', display: 'grid', placeItems: 'center' }}>
              <Typography variant="body2" color="text.secondary">
                No approved readings recorded yet for this installation.
              </Typography>
            </Box>
          )}
        </Box>
      </Paper>

      <Paper>
        <Box sx={{ px: 2.5, py: 2 }}>
          <Typography variant="h6">Reading & Correction Ledger</Typography>
        </Box>
        <DataTable columns={columns} rows={readings} />
      </Paper>
>>>>>>> e5f0113f83cb7e0136cc46bd59bcbb640e79f9e7
    </Stack>
  );
}
