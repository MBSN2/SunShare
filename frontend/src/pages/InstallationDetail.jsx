import {
  Alert,
  Box,
  Button,
  Grid,
  Paper,
  Stack,
  Typography,
} from '@mui/material';
import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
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

  if (error) {
    return (
      <Stack spacing={2}>
        <Alert severity="error">{error}</Alert>
        <Button component={Link} to="/installations" variant="outlined" sx={{ alignSelf: 'flex-start' }}>
          Back to Installations
        </Button>
      </Stack>
    );
  }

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
        </Button>
      </Box>

      <Grid container spacing={2}>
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
            </Typography>
          </Paper>
        </Grid>
      </Grid>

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
    </Stack>
  );
}
