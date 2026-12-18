import { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControlLabel,
  MenuItem,
  Paper,
  Stack,
  Switch,
  TextField,
  Typography,
} from '@mui/material';
import { Link as RouterLink } from 'react-router';
import { getApiErrorMessage } from '../api/client';
import { installationsApi } from '../api/installations';
import { useAuth } from '../auth/AuthContext';
import DataTable from '../components/DataTable';
import StatusChip from '../components/StatusChip';
import { palette } from '../theme';

const EMPTY_FORM = {
  type: 'SOLAR',
  capacityKw: '',
  commissionedOn: '',
  area: '',
  serviceConnectionNumber: '',
  meterNumber: '',
};

export default function Installations() {
  const { user, hasRole } = useAuth();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [mineOnly, setMineOnly] = useState(false);
  const [areaFilter, setAreaFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [billFile, setBillFile] = useState(null);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const [billDialogInst, setBillDialogInst] = useState(null);
  const [billHistory, setBillHistory] = useState([]);
  const [billsLoading, setBillsLoading] = useState(false);
  const [billError, setBillError] = useState('');
  const [replacementBillFile, setReplacementBillFile] = useState(null);
  const [uploadingBill, setUploadingBill] = useState(false);

  const loadInstallations = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (mineOnly) params.mine = true;
      if (areaFilter.trim()) params.area = areaFilter.trim();
      if (typeFilter) params.type = typeFilter;
      const res = await installationsApi.list(params);
      setRows(res);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load installations'));
    } finally {
      setLoading(false);
    }
  }, [mineOnly, areaFilter, typeFilter]);

  useEffect(() => {
    let active = true;
    const params = {};
    if (mineOnly) params.mine = true;
    if (areaFilter.trim()) params.area = areaFilter.trim();
    if (typeFilter) params.type = typeFilter;
    installationsApi
      .list(params)
      .then((res) => {
        if (active) {
          setRows(res);
          setError('');
        }
      })
      .catch((err) => {
        if (active) setError(getApiErrorMessage(err, 'Failed to load installations'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [mineOnly, areaFilter, typeFilter]);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setBillFile(null);
    setFormError('');
    setDialogOpen(true);
  };

  const openEdit = (row) => {
    setEditingId(row.id);
    setForm({
      type: row.type,
      capacityKw: row.capacityKw != null ? String(row.capacityKw) : '',
      commissionedOn: row.commissionedOn || '',
      area: row.area,
      serviceConnectionNumber: row.serviceConnectionNumber || '',
      meterNumber: row.meterNumber || '',
    });
    setBillFile(null);
    setFormError('');
    setDialogOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setFormError('');
    if (!editingId && !billFile) {
      setFormError('Please upload your latest electricity bill (PDF, JPG, JPEG, or PNG).');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        type: form.type,
        capacityKw: form.type === 'SOLAR' && form.capacityKw ? Number(form.capacityKw) : null,
        commissionedOn: form.commissionedOn || null,
        area: form.area.trim(),
        serviceConnectionNumber: form.serviceConnectionNumber.trim() || null,
        meterNumber: form.meterNumber.trim() || null,
      };
      if (editingId) {
        await installationsApi.update(editingId, payload);
      } else {
        await installationsApi.create(payload, billFile);
      }
      setDialogOpen(false);
      await loadInstallations();
    } catch (err) {
      setFormError(getApiErrorMessage(err, 'Unable to save installation'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (row) => {
    setError('');
    try {
      await installationsApi.remove(row.id);
      await loadInstallations();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to delete installation'));
    }
  };

  const openBillDialog = async (row) => {
    setBillDialogInst(row);
    setReplacementBillFile(null);
    setBillError('');
    setBillsLoading(true);
    try {
      const list = await installationsApi.listBills(row.id);
      setBillHistory(list);
    } catch (err) {
      setBillError(getApiErrorMessage(err, 'Failed to load electricity bills'));
    } finally {
      setBillsLoading(false);
    }
  };

  const handleReplaceBill = async (e) => {
    e.preventDefault();
    if (!billDialogInst || !replacementBillFile) {
      setBillError('Select a PDF, JPG, JPEG, or PNG electricity bill file first.');
      return;
    }
    setUploadingBill(true);
    setBillError('');
    try {
      await installationsApi.uploadBill(billDialogInst.id, replacementBillFile);
      setReplacementBillFile(null);
      const list = await installationsApi.listBills(billDialogInst.id);
      setBillHistory(list);
      await loadInstallations();
    } catch (err) {
      setBillError(getApiErrorMessage(err, 'Failed to upload electricity bill'));
    } finally {
      setUploadingBill(false);
    }
  };

  const handleOpenBillFile = async (installationId, billId) => {
    setBillError('');
    try {
      const { blobUrl } = await installationsApi.fetchBillBlob(installationId, billId);
      window.open(blobUrl, '_blank', 'noopener,noreferrer');
      setTimeout(() => URL.revokeObjectURL(blobUrl), 60000);
    } catch (err) {
      setBillError(getApiErrorMessage(err, 'Unable to open electricity bill file'));
    }
  };

  const canRegister = hasRole('PROSUMER', 'COORDINATOR');

  const columns = [
    { key: 'id', label: 'ID', render: (r) => `#${r.id}` },
    {
      key: 'type',
      label: 'Type',
      render: (r) => <StatusChip value={r.type} />,
    },
    { key: 'area', label: 'Area / Zone' },
    {
      key: 'capacityKw',
      label: 'Capacity (kW)',
      align: 'right',
      render: (r) => (r.capacityKw != null ? `${Number(r.capacityKw).toFixed(2)} kW` : '—'),
    },
    {
      key: 'meterNumber',
      label: 'Meter / SC No.',
      render: (r) =>
        r.meterNumber || r.serviceConnectionNumber
          ? `${r.meterNumber || '—'} / ${r.serviceConnectionNumber || '—'}`
          : '—',
    },
    {
      key: 'hasActiveBill',
      label: 'Electricity Bill',
      render: (r) => (
        <Typography variant="caption" color={r.hasActiveBill ? 'success.main' : 'text.secondary'}>
          {r.hasActiveBill ? 'Uploaded' : 'None'}
        </Typography>
      ),
    },
    { key: 'ownerName', label: 'Owner' },
    {
      key: 'actions',
      label: 'Actions',
      align: 'right',
      render: (r) => {
        const canModify = user?.role === 'COORDINATOR' || r.ownerId === user?.id;
        return (
          <Stack direction="row" spacing={1} justifyContent="flex-end">
            <Button component={RouterLink} to={`/installations/${r.id}`} size="small">
              Insights
            </Button>
            {canModify && (
              <>
                <Button size="small" onClick={() => openBillDialog(r)}>
                  Bills
                </Button>
                <Button size="small" onClick={() => openEdit(r)}>
                  Edit
                </Button>
                <Button size="small" color="error" onClick={() => handleDelete(r)}>
                  Delete
                </Button>
              </>
            )}
          </Stack>
        );
      },
    },
  ];

  return (
    <Stack spacing={3}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 2 }}>
        <Box>
          <Typography variant="h4">Installations & Meters</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            Solar PV arrays, consumption meters, and linked electricity bills participating in SunShare.
          </Typography>
        </Box>
        {canRegister && (
          <Button variant="contained" onClick={openCreate}>
            Register Installation
          </Button>
        )}
      </Box>

      <Paper sx={{ p: 2 }}>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems={{ sm: 'center' }}>
          <TextField
            label="Filter by area"
            size="small"
            value={areaFilter}
            onChange={(e) => setAreaFilter(e.target.value)}
          />
          <TextField
            select
            label="Type"
            size="small"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            sx={{ minWidth: 180 }}
          >
            <MenuItem value="">All types</MenuItem>
            <MenuItem value="SOLAR">Solar PV</MenuItem>
            <MenuItem value="CONSUMPTION_METER">Consumption Meter</MenuItem>
          </TextField>
          {canRegister && (
            <FormControlLabel
              control={
                <Switch checked={mineOnly} onChange={(e) => setMineOnly(e.target.checked)} />
              }
              label="My installations only"
            />
          )}
        </Stack>
      </Paper>

      {error && <Alert severity="error">{error}</Alert>}

      <DataTable
        columns={columns}
        rows={rows}
        loading={loading}
        emptyMessage="No installations match the current filters."
      />

      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="sm" fullWidth>
        <Box component="form" onSubmit={handleSave}>
          <DialogTitle>{editingId ? 'Edit Installation' : 'Register Installation'}</DialogTitle>
          <DialogContent>
            <Stack spacing={2} sx={{ mt: 1 }}>
              {formError && <Alert severity="error">{formError}</Alert>}
              <TextField
                select
                label="Installation Type"
                value={form.type}
                onChange={(e) => setForm((prev) => ({ ...prev, type: e.target.value }))}
                size="small"
                fullWidth
              >
                <MenuItem value="SOLAR">Solar PV</MenuItem>
                <MenuItem value="CONSUMPTION_METER">Consumption Meter</MenuItem>
              </TextField>
              {form.type === 'SOLAR' && (
                <TextField
                  label="Nameplate Capacity (kW)"
                  type="number"
                  inputProps={{ step: '0.01', min: '0.01' }}
                  value={form.capacityKw}
                  onChange={(e) => setForm((prev) => ({ ...prev, capacityKw: e.target.value }))}
                  size="small"
                  required
                  fullWidth
                />
              )}
              <TextField
                label="Neighborhood Area / Zone"
                value={form.area}
                onChange={(e) => setForm((prev) => ({ ...prev, area: e.target.value }))}
                placeholder="e.g. NorthGrid, Oakwood"
                size="small"
                required
                fullWidth
              />
              <TextField
                label="Commissioned Date"
                type="date"
                value={form.commissionedOn}
                onChange={(e) => setForm((prev) => ({ ...prev, commissionedOn: e.target.value }))}
                slotProps={{ inputLabel: { shrink: true } }}
                size="small"
                fullWidth
              />
              <TextField
                label="Service Connection / Consumer Number"
                value={form.serviceConnectionNumber}
                onChange={(e) => setForm((prev) => ({ ...prev, serviceConnectionNumber: e.target.value }))}
                placeholder="Optional (used to verify against electricity bill)"
                size="small"
                fullWidth
              />
              <TextField
                label="Registered Meter Number"
                value={form.meterNumber}
                onChange={(e) => setForm((prev) => ({ ...prev, meterNumber: e.target.value }))}
                placeholder="Optional (used to match meter photo and bill)"
                size="small"
                fullWidth
              />
              {!editingId && (
                <Stack direction="row" spacing={1.5} alignItems="center" flexWrap="wrap">
                  <Button variant="outlined" component="label" size="small">
                    Upload Electricity Bill (PDF / JPG / PNG)
                    <input
                      type="file"
                      accept="application/pdf,image/jpeg,image/png,.pdf,.jpg,.jpeg,.png"
                      hidden
                      onChange={(e) => setBillFile(e.target.files?.[0] || null)}
                    />
                  </Button>
                  <Typography variant="body2" color={billFile ? 'text.primary' : 'text.secondary'}>
                    {billFile ? `Selected: ${billFile.name}` : 'Required latest electricity bill'}
                  </Typography>
                </Stack>
              )}
            </Stack>
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2.5 }}>
            <Button onClick={() => setDialogOpen(false)} color="inherit">
              Cancel
            </Button>
            <Button type="submit" variant="contained" disabled={saving || (!editingId && !billFile)}>
              {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Register'}
            </Button>
          </DialogActions>
        </Box>
      </Dialog>

      <Dialog open={Boolean(billDialogInst)} onClose={() => setBillDialogInst(null)} maxWidth="md" fullWidth>
        <DialogTitle>
          Electricity Bills — Installation #{billDialogInst?.id} ({billDialogInst?.area})
        </DialogTitle>
        <DialogContent>
          <Stack spacing={2.5} sx={{ mt: 1 }}>
            {billError && <Alert severity="error">{billError}</Alert>}

            <Box component="form" onSubmit={handleReplaceBill}>
              <Stack direction="row" spacing={1.5} alignItems="center" flexWrap="wrap">
                <Button variant="outlined" component="label" size="small">
                  Choose Replacement Bill (PDF / JPG / PNG)
                  <input
                    type="file"
                    accept="application/pdf,image/jpeg,image/png,.pdf,.jpg,.jpeg,.png"
                    hidden
                    onChange={(e) => setReplacementBillFile(e.target.files?.[0] || null)}
                  />
                </Button>
                <Typography variant="body2" color="text.secondary">
                  {replacementBillFile ? replacementBillFile.name : 'No file selected'}
                </Typography>
                <Button
                  type="submit"
                  variant="contained"
                  size="small"
                  disabled={uploadingBill || !replacementBillFile}
                >
                  {uploadingBill ? 'Uploading...' : 'Upload / Update Bill'}
                </Button>
              </Stack>
            </Box>

            <Divider />

            {billsLoading ? (
              <Typography variant="body2" color="text.secondary">
                Loading bill history...
              </Typography>
            ) : billHistory.length === 0 ? (
              <Typography variant="body2" color="text.secondary">
                No electricity bills uploaded for this installation yet.
              </Typography>
            ) : (
              <Stack spacing={1.5}>
                {billHistory.map((bill) => (
                  <Paper key={bill.id} sx={{ p: 2, backgroundColor: palette.surfaceAlt }}>
                    <Stack direction="row" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={1}>
                      <Stack direction="row" spacing={1} alignItems="center">
                        <Typography variant="subtitle2">
                          #{bill.id} — {bill.originalFilename}
                        </Typography>
                        <StatusChip value={bill.active ? 'APPROVED' : 'SUPERSEDED'} />
                        <StatusChip value={bill.ocrStatus} variant="outlined" />
                      </Stack>
                      <Button
                        size="small"
                        variant="outlined"
                        onClick={() => handleOpenBillFile(billDialogInst.id, bill.id)}
                      >
                        View File
                      </Button>
                    </Stack>
                    <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 0.5 }}>
                      Uploaded: {new Date(bill.uploadedAt).toLocaleString()}
                      {bill.supersededAt ? ` · Superseded: ${new Date(bill.supersededAt).toLocaleString()}` : ''}
                    </Typography>
                    <Typography variant="body2" sx={{ mt: 1 }}>
                      <strong>Consumer:</strong> {bill.extractedConsumerName || 'Unavailable'} ·{' '}
                      <strong>SC No:</strong> {bill.extractedConsumerNumber || 'Unavailable'} ·{' '}
                      <strong>Meter No:</strong> {bill.extractedMeterNumber || 'Unavailable'} ·{' '}
                      <strong>Period:</strong> {bill.extractedBillingPeriod || 'Unavailable'}
                    </Typography>
                    {(bill.extractedUnitsConsumed != null || bill.extractedImportUnits != null || bill.extractedExportUnits != null) && (
                      <Typography variant="body2">
                        <strong>Units Consumed:</strong> {bill.extractedUnitsConsumed ?? '—'} ·{' '}
                        <strong>Import:</strong> {bill.extractedImportUnits ?? '—'} ·{' '}
                        <strong>Export:</strong> {bill.extractedExportUnits ?? '—'}
                      </Typography>
                    )}
                    {bill.ocrRawNotes && (
                      <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 0.5 }}>
                        OCR Note: {bill.ocrRawNotes}
                      </Typography>
                    )}
                  </Paper>
                ))}
              </Stack>
            )}
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setBillDialogInst(null)} color="inherit">
            Close
          </Button>
        </DialogActions>
      </Dialog>
    </Stack>
  );
}
