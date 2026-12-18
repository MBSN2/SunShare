import {
  Alert,
  Box,
  Button,
  Grid,
  MenuItem,
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { useEffect, useState } from 'react';
import { Link } from 'react-router';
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
    </Paper>
  );
}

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
            </Button>
          )}
        </Stack>
      </Box>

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
            type="date"
            size="small"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            slotProps={{ inputLabel: { shrink: true } }}
          />
          <TextField
            label="To Date"
            type="date"
            size="small"
            value={to}
            onChange={(e) => setTo(e.target.value)}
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
          />
        </Grid>
      </Grid>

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
    </Stack>
  );
}
