import { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Grid,
  MenuItem,
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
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
import { reportsApi } from '../api/reports';
import DataTable from '../components/DataTable';
import { palette } from '../theme';
import { getTodayLocalIso } from '../utils/dates';

const fmt = (val, dec = 1) =>
  Number(val || 0).toLocaleString(undefined, {
    minimumFractionDigits: dec,
    maximumFractionDigits: dec,
  });

export default function Reports() {
  const todayIso = getTodayLocalIso();
  const [period, setPeriod] = useState('monthly');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [report, setReport] = useState(null);
  const [factors, setFactors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const [factorDialogOpen, setFactorDialogOpen] = useState(false);
  const [factorForm, setFactorForm] = useState({
    region: '',
    factorKgPerKwh: '',
    source: '',
    effectiveFrom: '',
  });
  const [savingFactor, setSavingFactor] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const params = { period };
      if (from) params.from = from;
      if (to) params.to = to;
      const [reportData, factorList] = await Promise.all([
        reportsApi.getEnergyReport(params),
        reportsApi.listEmissionFactors(),
      ]);
      setReport(reportData);
      setFactors(factorList);
    } catch (err) {
      setFeedback({ type: 'error', message: getApiErrorMessage(err, 'Failed to load energy report') });
    } finally {
      setLoading(false);
    }
  }, [period, from, to]);

  useEffect(() => {
    let active = true;
    const params = { period };
    if (from) params.from = from;
    if (to) params.to = to;
    Promise.all([reportsApi.getEnergyReport(params), reportsApi.listEmissionFactors()])
      .then(([reportData, factorList]) => {
        if (active) {
          setReport(reportData);
          setFactors(factorList);
        }
      })
      .catch((err) => {
        if (active) {
          setFeedback({ type: 'error', message: getApiErrorMessage(err, 'Failed to load energy report') });
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [period, from, to]);

  const handleExportCsv = async () => {
    try {
      const params = { period };
      if (from) params.from = from;
      if (to) params.to = to;
      const blob = await reportsApi.exportEnergyReportCsv(params);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `sunshare-energy-report-${period}.csv`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setFeedback({ type: 'error', message: getApiErrorMessage(err, 'Failed to export CSV report') });
    }
  };

  const handleCreateFactor = async (e) => {
    e.preventDefault();
    setSavingFactor(true);
    setFeedback({ type: '', message: '' });
    try {
      await reportsApi.createEmissionFactor({
        region: factorForm.region.trim(),
        factorKgPerKwh: Number(factorForm.factorKgPerKwh),
        source: factorForm.source.trim(),
        effectiveFrom: factorForm.effectiveFrom,
      });
      setFactorDialogOpen(false);
      setFactorForm({ region: '', factorKgPerKwh: '', source: '', effectiveFrom: '' });
      setFeedback({ type: 'success', message: 'Emission factor saved and applied to energy reports.' });
      await loadAll();
    } catch (err) {
      setFeedback({ type: 'error', message: getApiErrorMessage(err, 'Unable to save emission factor') });
    } finally {
      setSavingFactor(false);
    }
  };

  const handleDeleteFactor = async (id) => {
    try {
      await reportsApi.deleteEmissionFactor(id);
      setFeedback({ type: 'success', message: 'Emission factor removed.' });
      await loadAll();
    } catch (err) {
      setFeedback({ type: 'error', message: getApiErrorMessage(err, 'Unable to delete emission factor') });
    }
  };

  const reportColumns = [
    { key: 'periodLabel', label: 'Period' },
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
      key: 'selfConsumptionKwh',
      label: 'Self-Consumption (kWh)',
      align: 'right',
      render: (r) => fmt(r.selfConsumptionKwh, 2),
    },
    {
      key: 'participation',
      label: 'Participation',
      align: 'right',
      render: (r) => `${r.participatingInstallations}/${r.totalInstallations} (${fmt(r.completenessPct, 1)}%)`,
    },
    { key: 'activeProsumers', label: 'Active Prosumers', align: 'right' },
    ...(report?.emissionsConfigured
      ? [
          {
            key: 'avoidedEmissionsKg',
            label: 'Avoided Emissions (kg CO2e)',
            align: 'right',
            render: (r) => (r.avoidedEmissionsKg != null ? fmt(r.avoidedEmissionsKg, 2) : '—'),
          },
        ]
      : []),
  ];

  const factorColumns = [
    { key: 'region', label: 'Region / Area' },
    {
      key: 'factorKgPerKwh',
      label: 'Factor (kg CO2e/kWh)',
      align: 'right',
      render: (r) => Number(r.factorKgPerKwh).toFixed(5),
    },
    { key: 'source', label: 'Documented Source' },
    { key: 'effectiveFrom', label: 'Effective From' },
    {
      key: 'actions',
      label: 'Actions',
      align: 'right',
      render: (r) => (
        <Button size="small" color="error" onClick={() => handleDeleteFactor(r.id)}>
          Remove
        </Button>
      ),
    },
  ];

  const chartData = (report?.periods || []).map((r) => ({
    period: r.periodLabel,
    Generation: Number(r.generationKwh),
    Consumption: Number(r.consumptionKwh),
    SelfConsumption: Number(r.selfConsumptionKwh),
  }));

  return (
    <Stack spacing={3}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 2 }}>
        <Box>
          <Typography variant="h4">Energy & Sustainability Reports</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            Approved community energy generation, participation completeness, and documented emissions impact.
          </Typography>
        </Box>
        <Stack direction="row" spacing={1}>
          <Button variant="outlined" size="small" onClick={() => setFactorDialogOpen(true)}>
            Add Emission Factor
          </Button>
          <Button variant="contained" size="small" onClick={handleExportCsv} disabled={!report?.periods?.length}>
            Export CSV
          </Button>
        </Stack>
      </Box>

      {feedback.message && <Alert severity={feedback.type || 'info'}>{feedback.message}</Alert>}

      <Paper sx={{ p: 2 }}>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems={{ sm: 'center' }}>
          <TextField
            select
            label="Aggregation Period"
            size="small"
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
            sx={{ minWidth: 180 }}
          >
            <MenuItem value="monthly">Monthly</MenuItem>
            <MenuItem value="quarterly">Quarterly</MenuItem>
            <MenuItem value="yearly">Yearly</MenuItem>
          </TextField>
          <TextField
            label="From date"
            type="date"
            size="small"
            value={from}
            onChange={(e) => {
              const val = e.target.value;
              if (val && val > todayIso) {
                setFeedback({ type: 'error', message: `From date cannot be in the future (max ${todayIso}).` });
                return;
              }
              setFeedback({ type: '', message: '' });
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
                setFeedback({ type: 'error', message: `To date cannot be in the future (max ${todayIso}).` });
                return;
              }
              setFeedback({ type: '', message: '' });
              setTo(val);
            }}
            slotProps={{
              inputLabel: { shrink: true },
              htmlInput: { min: from || undefined, max: todayIso },
            }}
          />
          {(from || to) && (
            <Button
              size="small"
              color="inherit"
              onClick={() => {
                setFrom('');
                setTo('');
              }}
            >
              Reset Dates
            </Button>
          )}
        </Stack>
      </Paper>

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Paper sx={{ p: 2.5 }}>
            <Typography variant="caption" color="text.secondary" fontWeight={600}>
              TOTAL GENERATION
            </Typography>
            <Typography variant="h5" className="tabular-nums" sx={{ mt: 0.5, color: palette.moss }}>
              {fmt(report?.totalGenerationKwh)} kWh
            </Typography>
          </Paper>
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Paper sx={{ p: 2.5 }}>
            <Typography variant="caption" color="text.secondary" fontWeight={600}>
              TOTAL CONSUMPTION
            </Typography>
            <Typography variant="h5" className="tabular-nums" sx={{ mt: 0.5, color: palette.slateBlue }}>
              {fmt(report?.totalConsumptionKwh)} kWh
            </Typography>
          </Paper>
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Paper sx={{ p: 2.5 }}>
            <Typography variant="caption" color="text.secondary" fontWeight={600}>
              READING COMPLETENESS
            </Typography>
            <Typography variant="h5" className="tabular-nums" sx={{ mt: 0.5 }}>
              {fmt(report?.overallCompletenessPct)}%
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {report?.totalRegisteredInstallations || 0} registered installations
            </Typography>
          </Paper>
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Paper sx={{ p: 2.5 }}>
            <Typography variant="caption" color="text.secondary" fontWeight={600}>
              AVOIDED EMISSIONS
            </Typography>
            <Typography variant="h5" className="tabular-nums" sx={{ mt: 0.5, color: palette.ochre }}>
              {report?.emissionsConfigured ? `${fmt(report.totalAvoidedEmissionsKg, 2)} kg` : 'Omitted'}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {report?.emissionsConfigured
                ? `${report.appliedFactors?.length || 0} documented factor(s) applied`
                : 'No factor configured'}
            </Typography>
          </Paper>
        </Grid>
      </Grid>

      {report && !report.emissionsConfigured && (
        <Alert
          severity="info"
          sx={{
            backgroundColor: palette.surfaceAlt,
            color: palette.inkMuted,
            border: `1px solid ${palette.border}`,
          }}
        >
          No documented regional emission factors are configured for the reported periods, so avoided emissions
          are omitted rather than estimated. Add an emission factor below (specify a matching area or{' '}
          <code>ALL</code>) to include CO2e savings.
        </Alert>
      )}

      {chartData.length > 0 && (
        <Paper sx={{ p: 3 }}>
          <Typography variant="h6" gutterBottom>
            Period Energy Summary
          </Typography>
          <Box sx={{ width: '100%', height: 280, mt: 2 }}>
            <ResponsiveContainer>
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke={palette.border} vertical={false} />
                <XAxis dataKey="period" stroke={palette.inkMuted} fontSize={12} />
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
        </Paper>
      )}

      <Box>
        <Typography variant="h6" gutterBottom>
          Period Breakdown
        </Typography>
        <DataTable
          columns={reportColumns}
          rows={report?.periods || []}
          rowKey={(r) => r.periodLabel}
          loading={loading}
          emptyMessage="No approved readings found for the selected report period."
        />
      </Box>

      <Box>
        <Typography variant="h6" gutterBottom>
          Configured Emission Factors
        </Typography>
        <DataTable
          columns={factorColumns}
          rows={factors}
          loading={loading}
          emptyMessage="No emission factors configured yet."
        />
      </Box>

      <Dialog open={factorDialogOpen} onClose={() => setFactorDialogOpen(false)} maxWidth="sm" fullWidth>
        <Box component="form" onSubmit={handleCreateFactor}>
          <DialogTitle>Add Documented Emission Factor</DialogTitle>
          <DialogContent>
            <Stack spacing={2} sx={{ mt: 1 }}>
              <TextField
                label="Region / Area (or ALL for community fallback)"
                value={factorForm.region}
                onChange={(e) => setFactorForm((p) => ({ ...p, region: e.target.value }))}
                placeholder="e.g. NorthGrid or ALL"
                size="small"
                required
                fullWidth
              />
              <TextField
                label="Factor (kg CO2e per kWh)"
                type="number"
                inputProps={{ step: '0.00001', min: '0' }}
                value={factorForm.factorKgPerKwh}
                onChange={(e) => setFactorForm((p) => ({ ...p, factorKgPerKwh: e.target.value }))}
                placeholder="e.g. 0.42500"
                size="small"
                required
                fullWidth
              />
              <TextField
                label="Documented Source Citation"
                value={factorForm.source}
                onChange={(e) => setFactorForm((p) => ({ ...p, source: e.target.value }))}
                placeholder="e.g. EPA eGRID 2025 Subregion Factor"
                size="small"
                required
                fullWidth
              />
              <TextField
                label="Effective From"
                type="date"
                value={factorForm.effectiveFrom}
                onChange={(e) => setFactorForm((p) => ({ ...p, effectiveFrom: e.target.value }))}
                slotProps={{ inputLabel: { shrink: true } }}
                size="small"
                required
                fullWidth
              />
            </Stack>
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2.5 }}>
            <Button onClick={() => setFactorDialogOpen(false)} color="inherit">
              Cancel
            </Button>
            <Button type="submit" variant="contained" disabled={savingFactor}>
              {savingFactor ? 'Saving...' : 'Save Factor'}
            </Button>
          </DialogActions>
        </Box>
      </Dialog>
    </Stack>
  );
}
