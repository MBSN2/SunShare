import { useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Grid,
  Paper,
  Stack,
  Typography,
} from '@mui/material';
import { Link as RouterLink, useParams } from 'react-router';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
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

  if (error) {
    return (
      <Stack spacing={2}>
        <Alert severity="error">{error}</Alert>
        <Button component={RouterLink} to="/installations" variant="outlined" sx={{ alignSelf: 'flex-start' }}>
          Back to Installations
        </Button>
      </Stack>
    );
  }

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
        </Button>
      </Box>

      <Grid container spacing={2}>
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
            </Typography>
          </Paper>
        </Grid>
      </Grid>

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
    </Stack>
  );
}
