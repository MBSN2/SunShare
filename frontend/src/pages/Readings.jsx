import { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Grid,
  MenuItem,
  Paper,
  Stack,
  Tab,
  Tabs,
  TextField,
  Typography,
} from '@mui/material';
import { getApiErrorMessage } from '../api/client';
import { installationsApi } from '../api/installations';
import { readingsApi } from '../api/readings';
import { useAuth } from '../auth/AuthContext';
import DataTable from '../components/DataTable';
import StatusChip from '../components/StatusChip';
import { palette } from '../theme';
import { getTodayLocalIso } from '../utils/dates';

const SAMPLE_CSV = `period_start,period_end,generation_kwh,consumption_kwh,correction_reason
2026-01-01,2026-01-31,480.5,310.2,
2026-02-01,2026-02-28,512.0,295.8,
`;

export default function Readings() {
  const { user } = useAuth();
  const todayIso = getTodayLocalIso();
  const [tab, setTab] = useState(0);
  const [installations, setInstallations] = useState([]);
  const [selectedInstId, setSelectedInstId] = useState('');

  const [manualForm, setManualForm] = useState({
    periodStart: '',
    periodEnd: '',
    generationKwh: '',
    consumptionKwh: '',
    supersedesReadingId: null,
    correctionReason: '',
  });
  const [meterImage, setMeterImage] = useState(null);
  const [billFile, setBillFile] = useState(null);
  const [manualSubmitting, setManualSubmitting] = useState(false);

  const [csvFile, setCsvFile] = useState(null);
  const [csvPreview, setCsvPreview] = useState([]);
  const [csvResult, setCsvResult] = useState(null);
  const [csvSubmitting, setCsvSubmitting] = useState(false);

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
    const today = getTodayLocalIso();
    if (!selectedInstId) {
      setFeedback({ type: 'error', message: 'Please register or select an installation first.' });
      return;
    }
    if (manualForm.periodStart > today || manualForm.periodEnd > today) {
      setFeedback({
        type: 'error',
        message: `Reading period dates cannot be in the future (must be on or before ${today}).`,
      });
      return;
    }
    if (manualForm.periodEnd < manualForm.periodStart) {
      setFeedback({ type: 'error', message: 'Period End must be on or after Period Start.' });
      return;
    }
    if (!meterImage) {
      setFeedback({ type: 'error', message: 'Please upload a JPG, JPEG, or PNG photograph of your meter or inverter.' });
      return;
    }
    if (!billFile) {
      setFeedback({
        type: 'error',
        message: 'Please upload an electricity bill image or PDF (JPG, JPEG, PNG, or PDF) along with the meter photo.',
      });
      return;
    }
    setManualSubmitting(true);
    setFeedback({ type: '', message: '' });
    try {
      const created = await readingsApi.submit(
        selectedInstId,
        {
          periodStart: manualForm.periodStart,
          periodEnd: manualForm.periodEnd,
          generationKwh: Number(manualForm.generationKwh),
          consumptionKwh: Number(manualForm.consumptionKwh),
          supersedesReadingId: manualForm.supersedesReadingId,
          correctionReason: manualForm.correctionReason.trim() || null,
        },
        meterImage,
        billFile
      );
      const hasAnomaly = created.anomalyDetected || Boolean(created.qualityFlag);
      const hasMismatch = created.verificationStatus === 'MISMATCH';
      const warningList =
        created.verificationWarnings?.length > 0
          ? created.verificationWarnings
          : created.anomalyReasons || [];
      const reasonText =
        warningList.length > 0 ? warningList.join(' | ') : created.qualityNote;
      setFeedback({
        type: hasAnomaly || hasMismatch ? 'warning' : 'success',
        message: reasonText
          ? `Reading #${created.id} submitted as PENDING (${created.verificationStatus || 'OCR_PENDING'}): ${reasonText}`
          : `Reading #${created.id} submitted as PENDING with photograph (${created.verificationStatus || 'VERIFIED'}) for coordinator review.`,
      });
      setManualForm({
        periodStart: '',
        periodEnd: '',
        generationKwh: '',
        consumptionKwh: '',
        supersedesReadingId: null,
        correctionReason: '',
      });
      setMeterImage(null);
      setBillFile(null);
      const refreshedInsts = await installationsApi.list({ mine: user?.role !== 'COORDINATOR' });
      setInstallations(refreshedInsts);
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
    { key: 'id', label: 'ID', render: (r) => `#${r.id}` },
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
      label: 'Anomaly / Quality',
      render: (r) =>
        r.anomalyDetected || r.qualityFlag ? (
          <Stack spacing={0.5}>
            <StatusChip value={r.qualityFlag || 'ANOMALY'} variant="outlined" />
            {r.anomalyReasons?.length > 0 && (
              <Typography variant="caption" color="text.secondary">
                {r.anomalyReasons[0]}
              </Typography>
            )}
          </Stack>
        ) : (
          <Typography variant="caption" color="text.secondary">
            Clean
          </Typography>
        ),
    },
    {
      key: 'verificationStatus',
      label: 'Verification',
      render: (r) => (
        <Stack spacing={0.5}>
          {r.verificationStatus ? (
            <StatusChip value={r.verificationStatus} variant="outlined" />
          ) : (
            <Typography variant="caption" color="text.secondary">
              —
            </Typography>
          )}
          {r.verificationWarnings?.length > 0 && (
            <Typography variant="caption" color="text.secondary">
              {r.verificationWarnings[0]}
            </Typography>
          )}
        </Stack>
      ),
    },
    {
      key: 'hasImage',
      label: 'Photo',
      render: (r) => (
        <Typography variant="caption" color={r.hasImage ? 'success.main' : 'text.secondary'}>
          {r.hasImage ? 'Uploaded' : '—'}
        </Typography>
      ),
    },
    {
      key: 'actions',
      label: 'Actions',
      align: 'right',
      render: (r) =>
        r.status === 'APPROVED' ? (
          <Button size="small" onClick={() => startCorrection(r)}>
            Submit Correction
          </Button>
        ) : (
          <Typography variant="caption" color="text.secondary">
            {r.reviewComment || '—'}
          </Typography>
        ),
    },
  ];

  return (
    <Stack spacing={3}>
      <Box>
        <Typography variant="h4">Energy Readings & CSV Import</Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
          Submit monthly or date-range generation and consumption readings. Submissions enter PENDING status until reviewed.
        </Typography>
      </Box>

      {feedback.message && <Alert severity={feedback.type || 'info'}>{feedback.message}</Alert>}

      <Paper sx={{ overflow: 'hidden' }}>
        <Tabs
          value={tab}
          onChange={(_, v) => setTab(v)}
          sx={{ borderBottom: `1px solid ${palette.border}`, px: 2 }}
        >
          <Tab label="Manual Reading Entry" />
          <Tab label="CSV Bulk Import" />
        </Tabs>

        <Box sx={{ p: 3 }}>
          <TextField
            select
            label="Target Installation / Meter"
            value={selectedInstId}
            onChange={(e) => setSelectedInstId(e.target.value)}
            size="small"
            fullWidth
            sx={{ mb: 2.5, maxWidth: 460 }}
            helperText={
              installations.length === 0 ? 'Register an installation first under Installations.' : ''
            }
          >
            {installations.map((inst) => (
              <MenuItem key={inst.id} value={String(inst.id)}>
                #{inst.id} — {inst.type} • {inst.area}
                {inst.capacityKw != null ? ` (${inst.capacityKw} kW)` : ''}
              </MenuItem>
            ))}
          </TextField>

          {tab === 0 ? (
            <Box component="form" onSubmit={handleManualSubmit}>
              <Grid container spacing={2}>
                <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                  <TextField
                    label="Period Start"
                    type="date"
                    value={manualForm.periodStart}
                    onChange={(e) => setManualForm((p) => ({ ...p, periodStart: e.target.value }))}
                    slotProps={{
                      inputLabel: { shrink: true },
                      htmlInput: {
                        max: manualForm.periodEnd && manualForm.periodEnd < todayIso ? manualForm.periodEnd : todayIso,
                      },
                    }}
                    size="small"
                    required
                    fullWidth
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                  <TextField
                    label="Period End"
                    type="date"
                    value={manualForm.periodEnd}
                    onChange={(e) => setManualForm((p) => ({ ...p, periodEnd: e.target.value }))}
                    slotProps={{
                      inputLabel: { shrink: true },
                      htmlInput: {
                        min: manualForm.periodStart || undefined,
                        max: todayIso,
                      },
                    }}
                    size="small"
                    required
                    fullWidth
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                  <TextField
                    label="Generation (kWh)"
                    type="number"
                    inputProps={{ step: '0.001', min: '0' }}
                    value={manualForm.generationKwh}
                    onChange={(e) => setManualForm((p) => ({ ...p, generationKwh: e.target.value }))}
                    size="small"
                    required
                    fullWidth
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                  <TextField
                    label="Consumption (kWh)"
                    type="number"
                    inputProps={{ step: '0.001', min: '0' }}
                    value={manualForm.consumptionKwh}
                    onChange={(e) => setManualForm((p) => ({ ...p, consumptionKwh: e.target.value }))}
                    size="small"
                    required
                    fullWidth
                  />
                </Grid>
                <Grid size={{ xs: 12 }}>
                  <TextField
                    label={
                      manualForm.supersedesReadingId
                        ? `Correction Reason (superseding #${manualForm.supersedesReadingId})`
                        : 'Optional Note / Correction Reason'
                    }
                    value={manualForm.correctionReason}
                    onChange={(e) => setManualForm((p) => ({ ...p, correctionReason: e.target.value }))}
                    size="small"
                    fullWidth
                    required={Boolean(manualForm.supersedesReadingId)}
                  />
                </Grid>
                <Grid size={{ xs: 12 }}>
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                    <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'center', flexWrap: 'wrap' }}>
                      <Button variant="outlined" component="label" size="small">
                        Upload Meter / Inverter Photo (JPG/PNG) *
                        <input
                          type="file"
                          accept="image/jpeg,image/png,.jpg,.jpeg,.png"
                          hidden
                          onChange={(e) => {
                            const file = e.target.files?.[0] || null;
                            setMeterImage(file);
                            e.target.value = '';
                          }}
                        />
                      </Button>
                      <Typography variant="body2" color={meterImage ? 'text.primary' : 'text.secondary'}>
                        {meterImage ? `Selected: ${meterImage.name}` : 'Required photograph (max 5 MB)'}
                      </Typography>
                    </Box>

                    <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'center', flexWrap: 'wrap' }}>
                      <Button variant="outlined" component="label" size="small">
                        Upload Electricity Bill Image / PDF (JPG/PNG/PDF) *
                        <input
                          type="file"
                          accept="application/pdf,image/jpeg,image/png,.pdf,.jpg,.jpeg,.png"
                          hidden
                          onChange={(e) => {
                            const file = e.target.files?.[0] || null;
                            setBillFile(file);
                            e.target.value = '';
                          }}
                        />
                      </Button>
                      <Typography variant="body2" color={billFile ? 'text.primary' : 'text.secondary'}>
                        {billFile
                          ? `Selected: ${billFile.name}`
                          : 'Required electricity bill image or PDF (max 10 MB)'}
                      </Typography>
                    </Box>
                  </Box>
                </Grid>
                <Grid size={{ xs: 12 }}>
                  <Stack direction="row" spacing={1.5}>
                    <Button
                      type="submit"
                      variant="contained"
                      disabled={manualSubmitting || installations.length === 0 || !meterImage || !billFile}
                    >
                      {manualSubmitting
                        ? 'Submitting...'
                        : manualForm.supersedesReadingId
                          ? 'Submit Correction'
                          : 'Submit Reading'}
                    </Button>
                    {manualForm.supersedesReadingId && (
                      <Button
                        variant="outlined"
                        color="inherit"
                        onClick={() =>
                          setManualForm({
                            periodStart: '',
                            periodEnd: '',
                            generationKwh: '',
                            consumptionKwh: '',
                            supersedesReadingId: null,
                            correctionReason: '',
                          })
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
                <Stack direction="row" spacing={1.5} alignItems="center" flexWrap="wrap">
                  <Button variant="outlined" component="label" size="small">
                    Choose CSV File
                    <input type="file" accept=".csv,text/csv" hidden onChange={handleFileChange} />
                  </Button>
                  <Button variant="text" size="small" onClick={downloadTemplate}>
                    Download Sample CSV Template
                  </Button>
                  {csvFile && (
                    <Typography variant="body2" color="text.secondary">
                      Selected: <strong>{csvFile.name}</strong>
                    </Typography>
                  )}
                </Stack>

                {csvPreview.length > 0 && (
                  <Paper sx={{ p: 2, backgroundColor: palette.surfaceAlt, overflowX: 'auto' }}>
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
                                  borderBottom: `1px solid ${palette.border}`,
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
            <MenuItem value="APPROVED">Approved</MenuItem>
            <MenuItem value="REJECTED">Rejected</MenuItem>
            <MenuItem value="SUPERSEDED">Superseded</MenuItem>
          </TextField>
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
    </Stack>
  );
}
