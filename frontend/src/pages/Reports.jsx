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
          </Button>
        </Stack>
      </Box>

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
          </Paper>
        </Grid>
      </Grid>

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
          <DialogTitle>Add Documented Emission Factor</DialogTitle>
          <DialogContent>
            <Stack spacing={2} sx={{ mt: 1 }}>
              <TextField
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
              />
              <TextField
                label="Documented Source Citation"
                value={factorForm.source}
                onChange={(e) => setFactorForm({ ...factorForm, source: e.target.value })}
                size="small"
                required
              />
              <TextField
                label="Effective From"
                type="date"
                value={factorForm.effectiveFrom}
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
            </Button>
          </DialogActions>
        </Box>
      </Dialog>
    </Stack>
  );
}
