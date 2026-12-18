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
import { palette } from '../theme';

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
      label: 'Review / Note',
      render: (r) => r.reviewComment || r.correctionReason || '—',
    },
  ];

  return (
    <Stack spacing={3}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 2 }}>
        <Box>
          <Stack direction="row" spacing={1.5} alignItems="center">
            <Typography variant="h4">Installation #{inst?.id}</Typography>
            <StatusChip value={inst?.type} size="medium" />
          </Stack>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            Area: {inst?.area} · Owner: {inst?.ownerName}
            {inst?.capacityKw != null ? ` · Capacity: ${Number(inst.capacityKw).toFixed(2)} kW` : ''}
            {inst?.commissionedOn ? ` · Commissioned: ${inst.commissionedOn}` : ''}
            {inst?.serviceConnectionNumber ? ` · SC No: ${inst.serviceConnectionNumber}` : ''}
            {inst?.meterNumber ? ` · Meter: ${inst.meterNumber}` : ''}
          </Typography>
        </Box>
        <Button component={RouterLink} to="/installations" variant="outlined" size="small">
          Back to Installations
        </Button>
      </Box>

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Paper sx={{ p: 2.5 }}>
            <Typography variant="caption" color="text.secondary" fontWeight={600}>
              APPROVED GENERATION
            </Typography>
            <Typography variant="h5" className="tabular-nums" sx={{ mt: 0.5, color: palette.moss }}>
              {fmt(insights?.totalGenerationKwh)} kWh
            </Typography>
          </Paper>
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Paper sx={{ p: 2.5 }}>
            <Typography variant="caption" color="text.secondary" fontWeight={600}>
              CONSUMPTION
            </Typography>
            <Typography variant="h5" className="tabular-nums" sx={{ mt: 0.5, color: palette.slateBlue }}>
              {fmt(insights?.totalConsumptionKwh)} kWh
            </Typography>
          </Paper>
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Paper sx={{ p: 2.5 }}>
            <Typography variant="caption" color="text.secondary" fontWeight={600}>
              SELF-CONSUMPTION RATE
            </Typography>
            <Typography variant="h5" className="tabular-nums" sx={{ mt: 0.5, color: palette.ochre }}>
              {fmt(insights?.selfConsumptionRatePct)}%
            </Typography>
          </Paper>
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Paper sx={{ p: 2.5 }}>
            <Typography variant="caption" color="text.secondary" fontWeight={600}>
              DATA COMPLETENESS
            </Typography>
            <Typography variant="h5" className="tabular-nums" sx={{ mt: 0.5 }}>
              {fmt(insights?.completenessPct)}%
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {insights?.approvedReadingsCount || 0} approved · {insights?.flaggedReadingsCount || 0} flagged
            </Typography>
          </Paper>
        </Grid>
      </Grid>

      {insights?.missingPeriods?.length > 0 && (
        <Paper sx={{ p: 2.5 }}>
          <Typography variant="subtitle2" gutterBottom>
            Missing Monthly Periods Detected
          </Typography>
          <Stack direction="row" flexWrap="wrap" gap={1}>
            {insights.missingPeriods.map((m) => (
              <Chip
                key={m}
                label={m}
                size="small"
                sx={{
                  backgroundColor: palette.ochreSoft,
                  color: '#7D552E',
                  border: '1px solid #E4D2BA',
                }}
              />
            ))}
          </Stack>
        </Paper>
      )}

      <Paper sx={{ p: 3 }}>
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
                <CartesianGrid strokeDasharray="3 3" stroke={palette.border} vertical={false} />
                <XAxis dataKey="month" stroke={palette.inkMuted} fontSize={12} />
                <YAxis stroke={palette.inkMuted} fontSize={12} unit=" kWh" width={74} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: palette.surface,
                    border: `1px solid ${palette.border}`,
                    borderRadius: 8,
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '0.82rem' }} />
                <Bar dataKey="Generation" fill={palette.moss} name="Generation (kWh)" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Consumption" fill={palette.slateBlue} name="Consumption (kWh)" radius={[4, 4, 0, 0]} />
                <Bar dataKey="SelfConsumption" fill={palette.ochre} name="Self-Consumption (kWh)" radius={[4, 4, 0, 0]} />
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
