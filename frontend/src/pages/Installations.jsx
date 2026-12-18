import { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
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

const EMPTY_FORM = {
  type: 'SOLAR',
  capacityKw: '',
  commissionedOn: '',
  area: '',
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
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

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
    });
    setFormError('');
    setDialogOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setFormError('');
    setSaving(true);
    try {
      const payload = {
        type: form.type,
        capacityKw: form.type === 'SOLAR' && form.capacityKw ? Number(form.capacityKw) : null,
        commissionedOn: form.commissionedOn || null,
        area: form.area.trim(),
      };
      if (editingId) {
        await installationsApi.update(editingId, payload);
      } else {
        await installationsApi.create(payload);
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
      key: 'commissionedOn',
      label: 'Commissioned',
      render: (r) => r.commissionedOn || '—',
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
            Solar PV arrays and neighborhood consumption meters participating in SunShare.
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
            </Stack>
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2.5 }}>
            <Button onClick={() => setDialogOpen(false)} color="inherit">
              Cancel
            </Button>
            <Button type="submit" variant="contained" disabled={saving}>
              {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Register'}
            </Button>
          </DialogActions>
        </Box>
      </Dialog>
    </Stack>
  );
}
