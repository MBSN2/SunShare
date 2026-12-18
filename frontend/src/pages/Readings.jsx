import {
  Alert,
  Box,
  Button,
  Checkbox,
  FormControlLabel,
  Grid,
  MenuItem,
  Paper,
  Stack,
  Tab,
  Tabs,
  TextField,
  Typography,
} from '@mui/material';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import { fetchInstallations } from '../api/installations';
import { fetchReadings, submitReading } from '../api/readings';
import { useAuth } from '../auth/useAuth';
import DataTable from '../components/DataTable';
import StatusChip from '../components/StatusChip';
import { palette } from '../theme';

const SAMPLE_CSV = `installation_id,period_start,period_end,generation_kwh,consumption_kwh
101,2026-12-01,2026-12-31,540.2,390.5
101,2026-12-01,2026-12-31,540.2,390.5
102,2026-12-01,2026-12-31,-45.0,410.0
104,2026-12-01,2026-12-31,340.0,260.4`;

function parseCsvPreview(rawText, installations, existingReadings) {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return [];

  const headers = lines[0].split(',').map((h) => h.trim().toLowerCase());
  const idx = {
    installationId: headers.indexOf('installation_id'),
    periodStart: headers.indexOf('period_start'),
    periodEnd: headers.indexOf('period_end'),
    generationKwh: headers.indexOf('generation_kwh'),
    consumptionKwh: headers.indexOf('consumption_kwh'),
  };

  const seenInFile = new Set();

  return lines.slice(1).map((line, i) => {
    const cells = line.split(',').map((c) => c.trim());
    const installationId = Number(cells[idx.installationId]);
    const periodStart = cells[idx.periodStart] || '';
    const periodEnd = cells[idx.periodEnd] || '';
    const generationKwh = Number(cells[idx.generationKwh]);
    const consumptionKwh = Number(cells[idx.consumptionKwh]);

    const errors = [];
    const inst = installations.find((item) => item.id === installationId);
    if (!inst) errors.push(`Unknown installation #${cells[idx.installationId] || '?'}`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(periodStart) || !/^\d{4}-\d{2}-\d{2}$/.test(periodEnd)) {
      errors.push('Invalid YYYY-MM-DD period');
    } else if (periodEnd < periodStart) {
      errors.push('period_end < period_start');
    }
    if (Number.isNaN(generationKwh) || generationKwh < 0 || Number.isNaN(consumptionKwh) || consumptionKwh < 0) {
      errors.push('Negative or non-numeric kWh');
    }

    const fileKey = `${installationId}:${periodStart}`;
    if (seenInFile.has(fileKey)) {
      errors.push('Duplicate row inside CSV');
    }
    seenInFile.add(fileKey);

    const activeConflict = existingReadings.find(
      (r) =>
        r.installationId === installationId &&
        (r.status === 'PENDING' || r.status === 'APPROVED') &&
        r.periodStart <= periodEnd &&
        r.periodEnd >= periodStart,
    );
    if (activeConflict) {
      errors.push(`Conflicts with ${activeConflict.status} reading #${activeConflict.id}`);
    }

    return {
      rowNum: i + 1,
      installationId,
      installationLabel: inst?.label || `Unknown #${cells[idx.installationId] || '?'}`,
      periodStart,
      periodEnd,
      generationKwh,
      consumptionKwh,
      valid: errors.length === 0,
      errors,
    };
  });
}

export default function Readings() {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const preselectedId = searchParams.get('installationId') || '';

  const [tab, setTab] = useState(0);
  const [installations, setInstallations] = useState([]);
  const [readings, setReadings] = useState([]);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [search, setSearch] = useState('');

  const [form, setForm] = useState({
    installationId: preselectedId,
    periodStart: '2026-12-01',
    periodEnd: '2026-12-31',
    generationKwh: '',
    consumptionKwh: '',
    isCorrection: false,
    correctionReason: '',
  });
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  const [csvText, setCsvText] = useState('');
  const [csvSummary, setCsvSummary] = useState('');

  const loadAll = useCallback(() => {
    return Promise.all([
      fetchInstallations(),
      fetchReadings({ status: statusFilter, search }),
    ]).then(([{ data: insts }, { data: rds }]) => {
      setInstallations(insts || []);
      setReadings(rds || []);
      setForm((prev) => ({
        ...prev,
        installationId: prev.installationId || (insts?.[0]?.id ? String(insts[0].id) : ''),
      }));
    });
  }, [statusFilter, search]);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetchInstallations(),
      fetchReadings({ status: statusFilter, search }),
    ]).then(([{ data: insts }, { data: rds }]) => {
      if (!active) return;
      setInstallations(insts || []);
      setReadings(rds || []);
      setForm((prev) => ({
        ...prev,
        installationId: prev.installationId || (insts?.[0]?.id ? String(insts[0].id) : ''),
      }));
    });
    return () => {
      active = false;
    };
  }, [statusFilter, search]);

  const handleManualSubmit = async (e) => {
    e.preventDefault();
    setFeedback({ type: '', text: '' });
    try {
      const { data } = await submitReading(
        form.installationId,
        {
          periodStart: form.periodStart,
          periodEnd: form.periodEnd,
          generationKwh: form.generationKwh,
          consumptionKwh: form.consumptionKwh,
          isCorrection: form.isCorrection,
          correctionReason: form.correctionReason,
          source: 'MANUAL',
        },
        user,
      );
      setFeedback({
        type: data.qualityFlag && data.qualityFlag !== 'NONE' ? 'warning' : 'success',
        text:
          data.qualityFlag && data.qualityFlag !== 'NONE'
            ? `Reading #${data.id} queued as PENDING with data-quality alert (${data.qualityFlag}): ${data.qualityNote}`
            : `Reading #${data.id} submitted and queued as PENDING for coordinator verification.`,
      });
      setForm((prev) => ({ ...prev, generationKwh: '', consumptionKwh: '', isCorrection: false, correctionReason: '' }));
      loadAll();
    } catch (err) {
      setFeedback({ type: 'error', text: err.response?.data?.message || err.message || 'Submission failed' });
    }
  };

  const csvPreview = useMemo(
    () => parseCsvPreview(csvText, installations, readings),
    [csvText, installations, readings],
  );

  const handleCsvFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setCsvText(text);
    setCsvSummary('');
  };

  const handleImportValidRows = async () => {
    const validRows = csvPreview.filter((r) => r.valid);
    let imported = 0;
    for (const row of validRows) {
      try {
        await submitReading(
          row.installationId,
          {
            periodStart: row.periodStart,
            periodEnd: row.periodEnd,
            generationKwh: row.generationKwh,
            consumptionKwh: row.consumptionKwh,
            source: 'CSV',
          },
          user,
        );
        imported += 1;
      } catch {
        // Row-level errors are already flagged in preview
      }
    }
    setCsvSummary(`Imported ${imported} valid row(s) as PENDING; skipped ${csvPreview.length - imported} invalid/duplicate row(s).`);
    loadAll();
  };

  const columns = useMemo(
    () => [
      { key: 'id', label: 'ID', render: (r) => `#${r.id}` },
      {
        key: 'installationLabel',
        label: 'Installation',
        render: (r) => (
          <Box>
            <Typography variant="body2" fontWeight={600}>
              {r.installationLabel}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {r.area}
            </Typography>
          </Box>
        ),
      },
      { key: 'period', label: 'Period', render: (r) => `${r.periodStart} → ${r.periodEnd}` },
      { key: 'generationKwh', label: 'Generation', align: 'right', render: (r) => `${r.generationKwh.toFixed(1)} kWh` },
      { key: 'consumptionKwh', label: 'Consumption', align: 'right', render: (r) => `${r.consumptionKwh.toFixed(1)} kWh` },
      { key: 'source', label: 'Source' },
      { key: 'status', label: 'Status', render: (r) => <StatusChip value={r.status} /> },
      { key: 'qualityFlag', label: 'Data Quality', render: (r) => <StatusChip value={r.qualityFlag || 'NONE'} /> },
    ],
    [],
  );

  return (
    <Stack spacing={3}>
      <Box>
        <Typography variant="h4">Energy Readings & CSV Import</Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
          Submit period readings manually or validate inverter CSV exports before queuing for coordinator approval.
        </Typography>
      </Box>

      <Paper sx={{ p: 3 }}>
        <Tabs value={tab} onChange={(_, next) => setTab(next)} sx={{ borderBottom: `1px solid ${palette.border}`, mb: 3 }}>
          <Tab label="Manual Period Entry" />
          <Tab label="CSV Import & Validation Preview" />
        </Tabs>

        {tab === 0 ? (
          <Box component="form" onSubmit={handleManualSubmit}>
            <Stack spacing={2.5}>
              {feedback.text && <Alert severity={feedback.type}>{feedback.text}</Alert>}

              <Grid container spacing={2}>
                <Grid size={{ xs: 12, md: 6 }}>
                  <TextField
                    select
                    label="Installation / Meter"
                    value={form.installationId}
                    onChange={(e) => setForm({ ...form, installationId: e.target.value })}
                    size="small"
                    fullWidth
                    required
                  >
                    {installations.map((inst) => (
                      <MenuItem key={inst.id} value={String(inst.id)}>
                        {inst.label} ({inst.area})
                      </MenuItem>
                    ))}
                  </TextField>
                </Grid>
                <Grid size={{ xs: 6, md: 3 }}>
                  <TextField
                    label="Period Start"
                    type="date"
                    value={form.periodStart}
                    onChange={(e) => setForm({ ...form, periodStart: e.target.value })}
                    slotProps={{ inputLabel: { shrink: true } }}
                    size="small"
                    fullWidth
                    required
                  />
                </Grid>
                <Grid size={{ xs: 6, md: 3 }}>
                  <TextField
                    label="Period End"
                    type="date"
                    value={form.periodEnd}
                    onChange={(e) => setForm({ ...form, periodEnd: e.target.value })}
                    slotProps={{ inputLabel: { shrink: true } }}
                    size="small"
                    fullWidth
                    required
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    label="Generation (kWh)"
                    type="number"
                    inputProps={{ step: '0.1', min: '0' }}
                    value={form.generationKwh}
                    onChange={(e) => setForm({ ...form, generationKwh: e.target.value })}
                    size="small"
                    fullWidth
                    required
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    label="Consumption (kWh)"
                    type="number"
                    inputProps={{ step: '0.1', min: '0' }}
                    value={form.consumptionKwh}
                    onChange={(e) => setForm({ ...form, consumptionKwh: e.target.value })}
                    size="small"
                    fullWidth
                    required
                  />
                </Grid>
              </Grid>

              <Box>
                <FormControlLabel
                  control={
                    <Checkbox
                      checked={form.isCorrection}
                      onChange={(e) => setForm({ ...form, isCorrection: e.target.checked })}
                      size="small"
                    />
                  }
                  label="Submit as a correction to supersede an existing approved period"
                />
                {form.isCorrection && (
                  <TextField
                    label="Correction Reason"
                    placeholder="Explain why the prior period value is being corrected"
                    value={form.correctionReason}
                    onChange={(e) => setForm({ ...form, correctionReason: e.target.value })}
                    size="small"
                    fullWidth
                    required
                    sx={{ mt: 1 }}
                  />
                )}
              </Box>

              <Box>
                <Button type="submit" variant="contained">
                  Submit Reading for Review
                </Button>
              </Box>
            </Stack>
          </Box>
        ) : (
          <Stack spacing={2.5}>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} alignItems={{ sm: 'center' }}>
              <Button variant="outlined" component="label" size="small">
                Upload CSV File
                <input type="file" accept=".csv,text/csv" hidden onChange={handleCsvFile} />
              </Button>
              <Button
                variant="outlined"
                color="secondary"
                size="small"
                onClick={() => {
                  setCsvText(SAMPLE_CSV);
                  setCsvSummary('');
                }}
              >
                Load Sample CSV (with duplicate & negative value)
              </Button>
            </Stack>

            <TextField
              label="CSV Content (installation_id, period_start, period_end, generation_kwh, consumption_kwh)"
              multiline
              minRows={4}
              value={csvText}
              onChange={(e) => setCsvText(e.target.value)}
              fullWidth
              slotProps={{ input: { sx: { fontFamily: 'monospace', fontSize: '0.82rem' } } }}
            />

            {csvSummary && <Alert severity="success">{csvSummary}</Alert>}

            {csvPreview.length > 0 && (
              <Box>
                <Typography variant="subtitle2" sx={{ mb: 1 }}>
                  Validation Preview ({csvPreview.filter((r) => r.valid).length} valid / {csvPreview.filter((r) => !r.valid).length} rejected)
                </Typography>
                <DataTable
                  rowKey={(r) => r.rowNum}
                  rows={csvPreview}
                  columns={[
                    { key: 'rowNum', label: 'Row', render: (r) => `#${r.rowNum}` },
                    { key: 'installationLabel', label: 'Installation' },
                    { key: 'period', label: 'Period', render: (r) => `${r.periodStart} → ${r.periodEnd}` },
                    {
                      key: 'values',
                      label: 'Gen / Cons (kWh)',
                      render: (r) => `${Number.isNaN(r.generationKwh) ? '?' : r.generationKwh} / ${Number.isNaN(r.consumptionKwh) ? '?' : r.consumptionKwh}`,
                    },
                    {
                      key: 'valid',
                      label: 'Validation',
                      render: (r) =>
                        r.valid ? (
                          <StatusChip value="APPROVED" />
                        ) : (
                          <Typography variant="caption" color="error">
                            {r.errors.join(' · ')}
                          </Typography>
                        ),
                    },
                  ]}
                />
                <Button
                  variant="contained"
                  sx={{ mt: 2 }}
                  disabled={csvPreview.filter((r) => r.valid).length === 0}
                  onClick={handleImportValidRows}
                >
                  Import {csvPreview.filter((r) => r.valid).length} Valid Row(s)
                </Button>
              </Box>
            )}
          </Stack>
        )}
      </Paper>

      <Paper sx={{ p: 2 }}>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ mb: 2 }}>
          <TextField
            label="Search readings"
            size="small"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            sx={{ flexGrow: 1 }}
          />
          <TextField
            select
            label="Status"
            size="small"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            sx={{ minWidth: 180 }}
          >
            <MenuItem value="ALL">All Statuses</MenuItem>
            <MenuItem value="PENDING">Pending Review</MenuItem>
            <MenuItem value="APPROVED">Approved</MenuItem>
            <MenuItem value="REJECTED">Rejected</MenuItem>
            <MenuItem value="SUPERSEDED">Superseded</MenuItem>
          </TextField>
        </Stack>

        <DataTable columns={columns} rows={readings} />
      </Paper>
    </Stack>
  );
}
