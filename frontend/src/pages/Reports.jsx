<<<<<<< HEAD
import { useCallback, useEffect, useState } from 'react';
=======
>>>>>>> e5f0113f83cb7e0136cc46bd59bcbb640e79f9e7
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
<<<<<<< HEAD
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

const fmt = (val, dec = 1) =>
  Number(val || 0).toLocaleString(undefined, {
    minimumFractionDigits: dec,
    maximumFractionDigits: dec,
  });

export default function Reports() {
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
          <Typography variant="body2" color="text.secondary">
            Approved community energy generation, participation completeness, and documented emissions impact.
          </Typography>
        </Box>
        <Stack direction="row" spacing={1}>
          <Button variant="outlined" onClick={() => setFactorDialogOpen(true)}>
            Add Emission Factor
          </Button>
          <Button variant="contained" onClick={handleExportCsv} disabled={!report?.periods?.length}>
            Export CSV
=======
import { useCallback, useEffect, useMemo, useState } from 'react';
import { createEmissionFactor, fetchEmissionFactors, fetchEnergyReport } from '../api/reports';
import { useAuth } from '../auth/useAuth';
import DataTable from '../components/DataTable';
import StatusChip from '../components/StatusChip';
import { palette } from '../theme';

export default function Reports() {
  const { user } = useAuth();
  const [factors, setFactors] = useState([]);
  const [region, setRegion] = useState('Regional Grid (Default)');
  const [report, setReport] = useState(null);
  const [openFactorModal, setOpenFactorModal] = useState(false);

  const [factorForm, setFactorForm] = useState({
    region: '',
    factorKgPerKwh: '0.700',
    source: '',
    effectiveFrom: new Date().toISOString().slice(0, 10),
  });

  const loadData = useCallback(() => {
    return Promise.all([
      fetchEmissionFactors(),
      fetchEnergyReport({ region }),
    ]).then(([{ data: factorList }, { data: reportData }]) => {
      setFactors(factorList || []);
      setReport(reportData);
    });
  }, [region]);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetchEmissionFactors(),
      fetchEnergyReport({ region }),
    ]).then(([{ data: factorList }, { data: reportData }]) => {
      if (!active) return;
      setFactors(factorList || []);
      setReport(reportData);
    });
    return () => {
      active = false;
    };
  }, [region]);

  const uniqueRegions = useMemo(
    () => Array.from(new Set(factors.map((f) => f.region))),
    [factors],
  );

  const handleAddFactor = async (e) => {
    e.preventDefault();
    await createEmissionFactor(factorForm);
    setRegion(factorForm.region.trim());
    setOpenFactorModal(false);
    setFactorForm({ region: '', factorKgPerKwh: '0.700', source: '', effectiveFrom: new Date().toISOString().slice(0, 10) });
    loadData();
  };

  const handleExportCsv = () => {
    if (!report?.rows?.length) return;
    const header = 'period,generation_kwh,consumption_kwh,self_consumption_kwh,participating_installations,completeness_pct,avoided_co2_kg';
    const lines = report.rows.map(
      (r) =>
        `${r.period},${r.generationKwh},${r.consumptionKwh},${r.selfConsumptionKwh},${r.participatingInstallations},${r.completenessPct},${r.avoidedCo2Kg ?? ''}`,
    );
    const blob = new Blob([[header, ...lines].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sunshare-energy-report-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const activeFactor = report?.factor;
  const totalAvoidedKg = (report?.rows || []).reduce((s, r) => s + (r.avoidedCo2Kg || 0), 0);
  const statusCounts = report?.statusCounts || { APPROVED: 0, PENDING: 0, REJECTED: 0 };

  return (
    <Stack spacing={3}>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 2 }}>
        <Box>
          <Typography variant="h4">Energy Reports & Data-Quality Alerts</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            SDG 7 & SDG 13 ledger summary with transparent emissions-factor disclosure.
          </Typography>
        </Box>
        <Stack direction="row" spacing={1}>
          {user?.role === 'COORDINATOR' && (
            <Button variant="outlined" onClick={() => setOpenFactorModal(true)}>
              Configure Emission Factor
            </Button>
          )}
          <Button variant="contained" onClick={handleExportCsv} disabled={!report?.rows?.length}>
            Export CSV Report
>>>>>>> e5f0113f83cb7e0136cc46bd59bcbb640e79f9e7
          </Button>
        </Stack>
      </Box>

<<<<<<< HEAD
      {feedback.message && <Alert severity={feedback.type || 'info'}>{feedback.message}</Alert>}

      <Paper variant="outlined" sx={{ p: 2, borderRadius: 2.5 }}>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems={{ sm: 'center' }}>
          <TextField
            select
            label="Aggregation"
            size="small"
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
            sx={{ minWidth: 150 }}
          >
            <MenuItem value="monthly">Monthly</MenuItem>
            <MenuItem value="yearly">Yearly</MenuItem>
          </TextField>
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
          <Button
            variant="text"
            size="small"
            onClick={() => {
              setFrom('');
              setTo('');
            }}
          >
            Clear Dates
          </Button>
        </Stack>
      </Paper>

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Paper variant="outlined" sx={{ p: 2.5, borderRadius: 2.5 }}>
            <Typography variant="caption" color="text.secondary" fontWeight={700}>
              TOTAL GENERATION
            </Typography>
            <Typography variant="h5" color="primary.main" sx={{ mt: 0.5 }}>
              {fmt(report?.totalGenerationKwh)} kWh
            </Typography>
          </Paper>
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Paper variant="outlined" sx={{ p: 2.5, borderRadius: 2.5 }}>
            <Typography variant="caption" color="text.secondary" fontWeight={700}>
              TOTAL CONSUMPTION
            </Typography>
            <Typography variant="h5" color="secondary.main" sx={{ mt: 0.5 }}>
              {fmt(report?.totalConsumptionKwh)} kWh
            </Typography>
          </Paper>
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Paper variant="outlined" sx={{ p: 2.5, borderRadius: 2.5 }}>
            <Typography variant="caption" color="text.secondary" fontWeight={700}>
              AVG COMPLETENESS
            </Typography>
            <Typography variant="h5" sx={{ mt: 0.5 }}>
              {fmt(report?.overallCompletenessPct)}%
            </Typography>
            <Typography variant="caption" color="text.secondary">
              Across {report?.totalRegisteredInstallations || 0} registered installations
            </Typography>
          </Paper>
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Paper variant="outlined" sx={{ p: 2.5, borderRadius: 2.5 }}>
            <Typography variant="caption" color="text.secondary" fontWeight={700}>
              AVOIDED EMISSIONS
            </Typography>
            <Typography variant="h5" color="success.main" sx={{ mt: 0.5 }}>
              {report?.emissionsConfigured ? `${fmt(report.totalAvoidedEmissionsKg, 2)} kg` : 'Omitted'}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {report?.emissionsConfigured
                ? `${report.appliedFactors?.length || 0} documented factor(s) applied`
                : 'No factor configured'}
            </Typography>
=======
      {/* SDG Record Counts & Emissions Factor Disclosure */}
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, md: 5 }}>
          <Paper sx={{ p: 2.5, height: '100%' }}>
            <Typography variant="caption" color="text.secondary" fontWeight={600}>
              RECORDED PLATFORM EVENTS (SDG MEASUREMENT RULE)
            </Typography>
            <Stack direction="row" spacing={3} sx={{ mt: 1.5 }}>
              <Box>
                <Typography variant="h5" className="tabular-nums" sx={{ color: palette.moss }}>
                  {statusCounts.APPROVED}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Approved
                </Typography>
              </Box>
              <Box>
                <Typography variant="h5" className="tabular-nums" sx={{ color: palette.ochre }}>
                  {statusCounts.PENDING}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Pending
                </Typography>
              </Box>
              <Box>
                <Typography variant="h5" className="tabular-nums" sx={{ color: palette.clay }}>
                  {statusCounts.REJECTED}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Rejected
                </Typography>
              </Box>
            </Stack>
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1.5 }}>
              Counts reflect recorded submissions only; societal outcomes are not claimed from app activity alone.
            </Typography>
          </Paper>
        </Grid>

        <Grid size={{ xs: 12, md: 7 }}>
          <Paper sx={{ p: 2.5, height: '100%' }}>
            <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" spacing={2}>
              <Box>
                <Typography variant="caption" color="text.secondary" fontWeight={600}>
                  CONFIGURED EMISSIONS ESTIMATE
                </Typography>
                <Typography variant="h4" className="tabular-nums" sx={{ mt: 0.75, color: palette.moss }}>
                  {activeFactor ? `${totalAvoidedKg.toFixed(1)} kg CO₂e` : 'Not configured'}
                </Typography>
              </Box>
              <TextField
                select
                label="Emission Factor Region"
                size="small"
                value={region}
                onChange={(e) => setRegion(e.target.value)}
                sx={{ minWidth: 220 }}
              >
                {uniqueRegions.map((reg) => (
                  <MenuItem key={reg} value={reg}>
                    {reg}
                  </MenuItem>
                ))}
              </TextField>
            </Stack>

            {activeFactor ? (
              <Box sx={{ mt: 1.5, p: 1.5, borderRadius: 1.5, backgroundColor: palette.surfaceAlt }}>
                <Typography variant="caption" sx={{ display: 'block' }}>
                  <strong>Factor:</strong> {activeFactor.factorKgPerKwh} kg CO₂e / kWh ·{' '}
                  <strong>Effective:</strong> {activeFactor.effectiveFrom}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  <strong>Source:</strong> {activeFactor.source}. Caveat: estimate uses a static regional grid average applied to approved generation periods and does not account for marginal hourly grid dispatch.
                </Typography>
              </Box>
            ) : (
              <Alert severity="warning" sx={{ mt: 1.5 }}>
                Avoided emissions are hidden until a documented emission factor is configured for this region.
              </Alert>
            )}
>>>>>>> e5f0113f83cb7e0136cc46bd59bcbb640e79f9e7
          </Paper>
        </Grid>
      </Grid>

<<<<<<< HEAD
      {report && !report.emissionsConfigured && (
        <Alert severity="info">
          No documented regional emission factors are configured for the reported periods, so avoided emissions
          are omitted rather than estimated. Add an emission factor below (specify a matching area or{' '}
          <code>ALL</code>) to include CO2e savings.
        </Alert>
      )}

      {chartData.length > 0 && (
        <Paper variant="outlined" sx={{ p: 3, borderRadius: 2.5 }}>
          <Typography variant="h6" gutterBottom>
            Period Energy Summary
          </Typography>
          <Box sx={{ width: '100%', height: 280, mt: 2 }}>
            <ResponsiveContainer>
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="period" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey="Generation" fill="#0f766e" name="Generation (kWh)" />
                <Bar dataKey="Consumption" fill="#d97706" name="Consumption (kWh)" />
                <Bar dataKey="SelfConsumption" fill="#15803d" name="Self-Consumption (kWh)" />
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
=======
      {/* Monthly Aggregate Report Table */}
      <Paper>
        <Box sx={{ px: 2.5, py: 2 }}>
          <Typography variant="h6">Monthly Aggregate Energy Report</Typography>
        </Box>
        <DataTable
          rowKey={(r) => r.period}
          rows={report?.rows || []}
          columns={[
            { key: 'period', label: 'Calculation Period' },
            { key: 'generationKwh', label: 'Renewable Gen', align: 'right', render: (r) => `${r.generationKwh.toFixed(1)} kWh` },
            { key: 'consumptionKwh', label: 'Consumption', align: 'right', render: (r) => `${r.consumptionKwh.toFixed(1)} kWh` },
            { key: 'selfConsumptionKwh', label: 'Est. Self-Cons.', align: 'right', render: (r) => `${r.selfConsumptionKwh.toFixed(1)} kWh` },
            { key: 'participatingInstallations', label: 'Active Units', align: 'right' },
            { key: 'completenessPct', label: 'Completeness', align: 'right', render: (r) => `${r.completenessPct}%` },
            {
              key: 'avoidedCo2Kg',
              label: 'Est. Avoided CO₂e',
              align: 'right',
              render: (r) => (r.avoidedCo2Kg != null ? `${r.avoidedCo2Kg.toFixed(1)} kg` : '—'),
            },
          ]}
        />
      </Paper>

      {/* Data Quality Alerts Table */}
      <Paper>
        <Box sx={{ px: 2.5, py: 2 }}>
          <Typography variant="h6">Data-Quality Alerts</Typography>
          <Typography variant="caption" color="text.secondary">
            Rule-based anomalies flagged across capacity plausibility, rolling averages, and missing periods
          </Typography>
        </Box>
        <DataTable
          rows={report?.flaggedReadings || []}
          emptyMessage="No data-quality anomalies flagged."
          columns={[
            { key: 'id', label: 'Reading', render: (r) => `#${r.id}` },
            { key: 'installationLabel', label: 'Installation' },
            { key: 'period', label: 'Period', render: (r) => `${r.periodStart} → ${r.periodEnd}` },
            { key: 'qualityFlag', label: 'Flag', render: (r) => <StatusChip value={r.qualityFlag} /> },
            { key: 'status', label: 'Review Status', render: (r) => <StatusChip value={r.status} /> },
            { key: 'qualityNote', label: 'Diagnostic Detail' },
          ]}
        />
      </Paper>

      <Dialog open={openFactorModal} onClose={() => setOpenFactorModal(false)} maxWidth="sm" fullWidth>
        <Box component="form" onSubmit={handleAddFactor}>
>>>>>>> e5f0113f83cb7e0136cc46bd59bcbb640e79f9e7
          <DialogTitle>Add Documented Emission Factor</DialogTitle>
          <DialogContent>
            <Stack spacing={2} sx={{ mt: 1 }}>
              <TextField
<<<<<<< HEAD
                label="Region / Area (or ALL for community fallback)"
                value={factorForm.region}
                onChange={(e) => setFactorForm((p) => ({ ...p, region: e.target.value }))}
                placeholder="e.g. NorthGrid or ALL"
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
                required
                fullWidth
=======
                label="Region / Ward"
                value={factorForm.region}
                onChange={(e) => setFactorForm({ ...factorForm, region: e.target.value })}
                size="small"
                required
              />
              <TextField
                label="Factor (kg CO₂e / kWh)"
                type="number"
                inputProps={{ step: '0.001', min: '0' }}
                value={factorForm.factorKgPerKwh}
                onChange={(e) => setFactorForm({ ...factorForm, factorKgPerKwh: e.target.value })}
                size="small"
                required
>>>>>>> e5f0113f83cb7e0136cc46bd59bcbb640e79f9e7
              />
              <TextField
                label="Documented Source Citation"
                value={factorForm.source}
<<<<<<< HEAD
                onChange={(e) => setFactorForm((p) => ({ ...p, source: e.target.value }))}
                placeholder="e.g. EPA eGRID 2025 Subregion Factor"
                required
                fullWidth
=======
                onChange={(e) => setFactorForm({ ...factorForm, source: e.target.value })}
                size="small"
                required
>>>>>>> e5f0113f83cb7e0136cc46bd59bcbb640e79f9e7
              />
              <TextField
                label="Effective From"
                type="date"
                value={factorForm.effectiveFrom}
<<<<<<< HEAD
                onChange={(e) => setFactorForm((p) => ({ ...p, effectiveFrom: e.target.value }))}
                InputLabelProps={{ shrink: true }}
                required
                fullWidth
              />
            </Stack>
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2 }}>
            <Button onClick={() => setFactorDialogOpen(false)}>Cancel</Button>
            <Button type="submit" variant="contained" disabled={savingFactor}>
              {savingFactor ? 'Saving...' : 'Save Factor'}
=======
                onChange={(e) => setFactorForm({ ...factorForm, effectiveFrom: e.target.value })}
                slotProps={{ inputLabel: { shrink: true } }}
                size="small"
                required
              />
            </Stack>
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2.5 }}>
            <Button onClick={() => setOpenFactorModal(false)} color="inherit">
              Cancel
            </Button>
            <Button type="submit" variant="contained">
              Save Factor
>>>>>>> e5f0113f83cb7e0136cc46bd59bcbb640e79f9e7
            </Button>
          </DialogActions>
        </Box>
      </Dialog>
    </Stack>
  );
}
