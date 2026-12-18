<<<<<<< HEAD
import { useCallback, useEffect, useState } from 'react';
=======
>>>>>>> e5f0113f83cb7e0136cc46bd59bcbb640e79f9e7
import {
  Alert,
  Box,
  Button,
<<<<<<< HEAD
=======
  Checkbox,
  FormControlLabel,
>>>>>>> e5f0113f83cb7e0136cc46bd59bcbb640e79f9e7
  Grid,
  MenuItem,
  Paper,
  Stack,
  Tab,
  Tabs,
  TextField,
  Typography,
} from '@mui/material';
<<<<<<< HEAD
import { getApiErrorMessage } from '../api/client';
import { installationsApi } from '../api/installations';
import { readingsApi } from '../api/readings';
import { useAuth } from '../auth/AuthContext';
import DataTable from '../components/DataTable';
import StatusChip from '../components/StatusChip';

const SAMPLE_CSV = `period_start,period_end,generation_kwh,consumption_kwh,correction_reason
2026-01-01,2026-01-31,480.5,310.2,
2026-02-01,2026-02-28,512.0,295.8,
`;

export default function Readings() {
  const { user } = useAuth();
  const [tab, setTab] = useState(0);
  const [installations, setInstallations] = useState([]);
  const [selectedInstId, setSelectedInstId] = useState('');

  // Manual form
  const [manualForm, setManualForm] = useState({
    periodStart: '',
    periodEnd: '',
    generationKwh: '',
    consumptionKwh: '',
    supersedesReadingId: null,
    correctionReason: '',
  });
  const [manualSubmitting, setManualSubmitting] = useState(false);

  // CSV upload
  const [csvFile, setCsvFile] = useState(null);
  const [csvPreview, setCsvPreview] = useState([]);
  const [csvResult, setCsvResult] = useState(null);
  const [csvSubmitting, setCsvSubmitting] = useState(false);

  // Readings list
  const [readings, setReadings] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);
  const [totalElements, setTotalElements] = useState(0);
  const [loadingList, setLoadingList] = useState(true);

  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const loadMyReadings = useCallback(async () => {
    setLoadingList(true);
    try {
      const params = { mine: true, page, size };
      if (statusFilter) params.status = statusFilter;
      const res = await readingsApi.list(params);
      setReadings(res.content || []);
      setTotalElements(res.totalElements || 0);
    } catch (err) {
      setFeedback({ type: 'error', message: getApiErrorMessage(err, 'Failed to load readings') });
    } finally {
      setLoadingList(false);
    }
  }, [statusFilter, page, size]);

  useEffect(() => {
    let active = true;
    installationsApi
      .list({ mine: user?.role !== 'COORDINATOR' })
      .then((list) => {
        if (!active) return;
        setInstallations(list);
        if (list.length > 0) {
          setSelectedInstId((prev) => prev || String(list[0].id));
        }
      })
      .catch((err) => {
        if (active) {
          setFeedback({ type: 'error', message: getApiErrorMessage(err, 'Failed to load installations') });
        }
      });
    return () => {
      active = false;
    };
  }, [user?.role]);

  useEffect(() => {
    let active = true;
    const params = { mine: true, page, size };
    if (statusFilter) params.status = statusFilter;
    readingsApi
      .list(params)
      .then((res) => {
        if (active) {
          setReadings(res.content || []);
          setTotalElements(res.totalElements || 0);
        }
      })
      .catch((err) => {
        if (active) {
          setFeedback({ type: 'error', message: getApiErrorMessage(err, 'Failed to load readings') });
        }
      })
      .finally(() => {
        if (active) setLoadingList(false);
      });
    return () => {
      active = false;
    };
  }, [statusFilter, page, size]);

  const handleManualSubmit = async (e) => {
    e.preventDefault();
    if (!selectedInstId) {
      setFeedback({ type: 'error', message: 'Please register or select an installation first.' });
      return;
    }
    setManualSubmitting(true);
    setFeedback({ type: '', message: '' });
    try {
      const created = await readingsApi.submit(selectedInstId, {
        periodStart: manualForm.periodStart,
        periodEnd: manualForm.periodEnd,
        generationKwh: Number(manualForm.generationKwh),
        consumptionKwh: Number(manualForm.consumptionKwh),
        supersedesReadingId: manualForm.supersedesReadingId,
        correctionReason: manualForm.correctionReason.trim() || null,
      });
      setFeedback({
        type: created.qualityFlag ? 'warning' : 'success',
        message: created.qualityFlag
          ? `Reading #${created.id} submitted as PENDING with quality flag ${created.qualityFlag}: ${created.qualityNote}`
          : `Reading #${created.id} submitted as PENDING for coordinator review.`,
      });
      setManualForm({
        periodStart: '',
        periodEnd: '',
        generationKwh: '',
        consumptionKwh: '',
        supersedesReadingId: null,
        correctionReason: '',
      });
      await loadMyReadings();
    } catch (err) {
      setFeedback({ type: 'error', message: getApiErrorMessage(err, 'Unable to submit reading') });
    } finally {
      setManualSubmitting(false);
    }
  };

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0] || null;
    setCsvFile(file);
    setCsvResult(null);
    if (!file) {
      setCsvPreview([]);
      return;
    }
    const text = await file.text();
    const lines = text
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean)
      .slice(0, 6);
    setCsvPreview(lines.map((l) => l.split(',').map((cell) => cell.trim())));
  };

  const handleCsvUpload = async (e) => {
    e.preventDefault();
    if (!selectedInstId || !csvFile) {
      setFeedback({ type: 'error', message: 'Select an installation and a CSV file first.' });
      return;
    }
    setCsvSubmitting(true);
    setFeedback({ type: '', message: '' });
    try {
      const result = await readingsApi.importCsv(selectedInstId, csvFile);
      setCsvResult(result);
      setFeedback({
        type: result.failedCount > 0 ? 'warning' : 'success',
        message: `Imported ${result.importedCount} of ${result.totalRows} row(s) (${result.failedCount} failed).`,
      });
      await loadMyReadings();
    } catch (err) {
      setFeedback({ type: 'error', message: getApiErrorMessage(err, 'CSV import failed') });
    } finally {
      setCsvSubmitting(false);
    }
  };

  const downloadTemplate = () => {
    const blob = new Blob([SAMPLE_CSV], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'sunshare-readings-template.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  const startCorrection = (row) => {
    setTab(0);
    setSelectedInstId(String(row.installationId));
    setManualForm({
      periodStart: row.periodStart,
      periodEnd: row.periodEnd,
      generationKwh: String(row.generationKwh),
      consumptionKwh: String(row.consumptionKwh),
      supersedesReadingId: row.id,
      correctionReason: '',
    });
    setFeedback({
      type: 'info',
      message: `Preparing correction to supersede approved reading #${row.id} (${row.periodStart}). Enter updated values and a correction reason.`,
    });
  };

  const columns = [
    { key: 'id', label: 'ID' },
    {
      key: 'installation',
      label: 'Installation',
      render: (r) => `#${r.installationId} (${r.installationArea})`,
    },
    {
      key: 'period',
      label: 'Period',
      render: (r) => `${r.periodStart} → ${r.periodEnd}`,
    },
    {
      key: 'generationKwh',
      label: 'Gen (kWh)',
      align: 'right',
      render: (r) => Number(r.generationKwh).toFixed(2),
    },
    {
      key: 'consumptionKwh',
      label: 'Cons (kWh)',
      align: 'right',
      render: (r) => Number(r.consumptionKwh).toFixed(2),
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
        r.qualityFlag ? <StatusChip value={r.qualityFlag} variant="outlined" /> : 'Clean',
    },
    {
      key: 'actions',
      label: 'Actions',
      align: 'right',
      render: (r) =>
        r.status === 'APPROVED' ? (
          <Button size="small" onClick={() => startCorrection(r)}>
            Correct
          </Button>
        ) : (
          <Typography variant="caption" color="text.secondary">
            {r.reviewComment || '—'}
          </Typography>
        ),
    },
  ];
=======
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
>>>>>>> e5f0113f83cb7e0136cc46bd59bcbb640e79f9e7

  return (
    <Stack spacing={3}>
      <Box>
        <Typography variant="h4">Energy Readings & CSV Import</Typography>
<<<<<<< HEAD
        <Typography variant="body2" color="text.secondary">
          Submit monthly generation and consumption readings or import a batch CSV for verification.
        </Typography>
      </Box>

      {feedback.message && <Alert severity={feedback.type || 'info'}>{feedback.message}</Alert>}

      <Paper variant="outlined" sx={{ borderRadius: 2.5, overflow: 'hidden' }}>
        <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ borderBottom: 1, borderColor: 'divider', px: 2 }}>
          <Tab label="Manual Reading Entry" />
          <Tab label="CSV Batch Import" />
        </Tabs>

        <Box sx={{ p: 3 }}>
          <TextField
            select
            label="Target Installation"
            value={selectedInstId}
            onChange={(e) => setSelectedInstId(e.target.value)}
            fullWidth
            sx={{ mb: 2.5 }}
            helperText={
              installations.length === 0
                ? 'You have no registered installations yet. Register one under Installations.'
                : ''
            }
          >
            {installations.map((inst) => (
              <MenuItem key={inst.id} value={String(inst.id)}>
                #{inst.id} — {inst.type} ({inst.area}
                {inst.capacityKw != null ? `, ${inst.capacityKw} kW` : ''})
              </MenuItem>
            ))}
          </TextField>

          {tab === 0 ? (
            <Box component="form" onSubmit={handleManualSubmit}>
              <Grid container spacing={2}>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    label="Period Start"
                    type="date"
                    value={manualForm.periodStart}
                    onChange={(e) => setManualForm((p) => ({ ...p, periodStart: e.target.value }))}
                    InputLabelProps={{ shrink: true }}
                    required
                    fullWidth
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    label="Period End"
                    type="date"
                    value={manualForm.periodEnd}
                    onChange={(e) => setManualForm((p) => ({ ...p, periodEnd: e.target.value }))}
                    InputLabelProps={{ shrink: true }}
                    required
                    fullWidth
=======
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
>>>>>>> e5f0113f83cb7e0136cc46bd59bcbb640e79f9e7
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    label="Generation (kWh)"
                    type="number"
<<<<<<< HEAD
                    inputProps={{ step: '0.001', min: '0' }}
                    value={manualForm.generationKwh}
                    onChange={(e) => setManualForm((p) => ({ ...p, generationKwh: e.target.value }))}
                    required
                    fullWidth
=======
                    inputProps={{ step: '0.1', min: '0' }}
                    value={form.generationKwh}
                    onChange={(e) => setForm({ ...form, generationKwh: e.target.value })}
                    size="small"
                    fullWidth
                    required
>>>>>>> e5f0113f83cb7e0136cc46bd59bcbb640e79f9e7
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    label="Consumption (kWh)"
                    type="number"
<<<<<<< HEAD
                    inputProps={{ step: '0.001', min: '0' }}
                    value={manualForm.consumptionKwh}
                    onChange={(e) => setManualForm((p) => ({ ...p, consumptionKwh: e.target.value }))}
                    required
                    fullWidth
                  />
                </Grid>
                <Grid size={{ xs: 12 }}>
                  <TextField
                    label="Correction Reason (required only if replacing an existing approved reading)"
                    value={manualForm.correctionReason}
                    onChange={(e) => setManualForm((p) => ({ ...p, correctionReason: e.target.value }))}
                    required={Boolean(manualForm.supersedesReadingId)}
                    fullWidth
                  />
                </Grid>
                <Grid size={{ xs: 12 }}>
                  <Stack direction="row" spacing={1.5}>
                    <Button
                      type="submit"
                      variant="contained"
                      disabled={manualSubmitting || installations.length === 0}
                    >
                      {manualSubmitting ? 'Submitting...' : 'Submit for Review'}
                    </Button>
                    {manualForm.supersedesReadingId && (
                      <Button
                        type="button"
                        variant="text"
                        onClick={() =>
                          setManualForm((p) => ({
                            ...p,
                            supersedesReadingId: null,
                            correctionReason: '',
                          }))
                        }
                      >
                        Cancel Correction
                      </Button>
                    )}
                  </Stack>
                </Grid>
              </Grid>
            </Box>
          ) : (
            <Box component="form" onSubmit={handleCsvUpload}>
              <Stack spacing={2}>
                <Typography variant="body2" color="text.secondary">
                  Required CSV headers: <code>period_start, period_end, generation_kwh, consumption_kwh</code>{' '}
                  (optional: <code>correction_reason</code>).
                </Typography>
                <Stack direction="row" spacing={2} flexWrap="wrap" alignItems="center">
                  <Button variant="outlined" component="label">
                    Choose CSV File
                    <input type="file" accept=".csv,text/csv" hidden onChange={handleFileChange} />
                  </Button>
                  <Button variant="text" onClick={downloadTemplate}>
                    Download Sample CSV
                  </Button>
                  {csvFile && (
                    <Typography variant="body2" fontWeight={600}>
                      Selected: {csvFile.name}
                    </Typography>
                  )}
                </Stack>

                {csvPreview.length > 0 && (
                  <Paper variant="outlined" sx={{ p: 2, bgcolor: 'background.default', overflowX: 'auto' }}>
                    <Typography variant="caption" fontWeight={700} color="text.secondary">
                      CSV PREVIEW (FIRST {csvPreview.length} LINES)
                    </Typography>
                    <Box component="table" sx={{ width: '100%', mt: 1, fontSize: 13, borderCollapse: 'collapse' }}>
                      <tbody>
                        {csvPreview.map((row, idx) => (
                          <tr key={idx}>
                            {row.map((cell, cIdx) => (
                              <td
                                key={cIdx}
                                style={{
                                  padding: '4px 8px',
                                  borderBottom: '1px solid #e5e7eb',
                                  fontWeight: idx === 0 ? 700 : 400,
                                }}
                              >
                                {cell}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </Box>
                  </Paper>
                )}

                <Button
                  type="submit"
                  variant="contained"
                  disabled={csvSubmitting || !csvFile || installations.length === 0}
                  sx={{ alignSelf: 'flex-start' }}
                >
                  {csvSubmitting ? 'Importing...' : 'Import CSV Readings'}
                </Button>

                {csvResult?.errors?.length > 0 && (
                  <Alert severity="warning">
                    <Typography variant="subtitle2" fontWeight={700}>
                      Row Validation Errors
                    </Typography>
                    {csvResult.errors.map((err, i) => (
                      <Typography key={i} variant="body2">
                        Row {err.rowNumber} ({err.periodStart}): {err.message}
                      </Typography>
                    ))}
                  </Alert>
                )}
              </Stack>
            </Box>
          )}
        </Box>
      </Paper>

      <Stack spacing={1.5}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 2 }}>
          <Typography variant="h6">Submitted Readings</Typography>
          <TextField
            select
            label="Filter status"
            size="small"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(0);
            }}
            sx={{ minWidth: 180 }}
          >
            <MenuItem value="">All statuses</MenuItem>
            <MenuItem value="PENDING">Pending</MenuItem>
=======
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
>>>>>>> e5f0113f83cb7e0136cc46bd59bcbb640e79f9e7
            <MenuItem value="APPROVED">Approved</MenuItem>
            <MenuItem value="REJECTED">Rejected</MenuItem>
            <MenuItem value="SUPERSEDED">Superseded</MenuItem>
          </TextField>
<<<<<<< HEAD
        </Box>

        <DataTable
          columns={columns}
          rows={readings}
          loading={loadingList}
          emptyMessage="You have not submitted any readings yet."
          pagination={{
            page,
            size,
            totalElements,
            onPageChange: setPage,
            onSizeChange: (nextSize) => {
              setSize(nextSize);
              setPage(0);
            },
          }}
        />
      </Stack>
=======
        </Stack>

        <DataTable columns={columns} rows={readings} />
      </Paper>
>>>>>>> e5f0113f83cb7e0136cc46bd59bcbb640e79f9e7
    </Stack>
  );
}
