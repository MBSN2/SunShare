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
<<<<<<< HEAD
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
    { key: 'id', label: 'ID' },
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
          <Typography variant="h4">Installations</Typography>
          <Typography variant="body2" color="text.secondary">
            Solar PV arrays and neighborhood consumption meters participating in SunShare.
          </Typography>
        </Box>
        {canRegister && (
          <Button variant="contained" onClick={openCreate}>
            Register Installation
          </Button>
        )}
      </Box>

      <Paper variant="outlined" sx={{ p: 2, borderRadius: 2.5 }}>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems={{ sm: 'center' }}>
          <TextField
            label="Filter by area"
            size="small"
            value={areaFilter}
            onChange={(e) => setAreaFilter(e.target.value)}
=======
  MenuItem,
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { createInstallation, fetchInstallations } from '../api/installations';
import { useAuth } from '../auth/useAuth';
import DataTable from '../components/DataTable';
import StatusChip from '../components/StatusChip';

export default function Installations() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [rows, setRows] = useState([]);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [openModal, setOpenModal] = useState(false);
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    label: '',
    type: user?.role === 'MEMBER' ? 'CONSUMPTION_METER' : 'SOLAR',
    capacityKw: '5.0',
    commissionedOn: new Date().toISOString().slice(0, 10),
    area: '',
  });

  const load = useCallback(() => {
    fetchInstallations({ search, type: typeFilter }).then(({ data }) => setRows(data || []));
  }, [search, typeFilter]);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setError('');
    if (form.type === 'SOLAR' && (!form.capacityKw || Number(form.capacityKw) <= 0)) {
      setError('Solar capacity (kW) must be greater than zero.');
      return;
    }
    try {
      await createInstallation(form, user);
      setOpenModal(false);
      setForm({ ...form, label: '', area: '' });
      load();
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Could not register installation');
    }
  };

  const columns = useMemo(
    () => [
      { key: 'id', label: 'ID', render: (r) => `#${r.id}` },
      {
        key: 'label',
        label: 'Installation / Meter',
        render: (r) => (
          <Box>
            <Typography variant="body2" fontWeight={600}>
              {r.label}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              Owner: {r.ownerName}
            </Typography>
          </Box>
        ),
      },
      { key: 'type', label: 'Type', render: (r) => <StatusChip value={r.type} /> },
      {
        key: 'capacityKw',
        label: 'Capacity',
        align: 'right',
        render: (r) => (r.capacityKw ? `${Number(r.capacityKw).toFixed(2)} kW` : '—'),
      },
      { key: 'area', label: 'Location Area' },
      { key: 'commissionedOn', label: 'Commissioned', render: (r) => r.commissionedOn || '—' },
    ],
    [],
  );

  return (
    <Stack spacing={3}>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 2, alignItems: 'center' }}>
        <Box>
          <Typography variant="h4">Installations & Meters</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            Select any installation to inspect its verified generation history and period ledger.
          </Typography>
        </Box>
        <Button variant="contained" onClick={() => setOpenModal(true)}>
          Register Installation
        </Button>
      </Box>

      <Paper sx={{ p: 2 }}>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
          <TextField
            label="Search by name, area, or owner"
            size="small"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            sx={{ flexGrow: 1 }}
>>>>>>> e5f0113f83cb7e0136cc46bd59bcbb640e79f9e7
          />
          <TextField
            select
            label="Type"
            size="small"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
<<<<<<< HEAD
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
=======
            sx={{ minWidth: 200 }}
          >
            <MenuItem value="ALL">All Types</MenuItem>
            <MenuItem value="SOLAR">Solar Array</MenuItem>
            <MenuItem value="CONSUMPTION_METER">Consumption Meter</MenuItem>
          </TextField>
        </Stack>
      </Paper>

      <Paper>
        <DataTable
          columns={columns}
          rows={rows}
          onRowClick={(row) => navigate(`/installations/${row.id}`)}
        />
      </Paper>

      <Dialog open={openModal} onClose={() => setOpenModal(false)} maxWidth="sm" fullWidth>
        <Box component="form" onSubmit={handleCreate}>
          <DialogTitle>Register Renewable Installation or Meter</DialogTitle>
          <DialogContent>
            <Stack spacing={2} sx={{ mt: 1 }}>
              {error && <Alert severity="error">{error}</Alert>}
              <TextField
                label="Display Name / Label"
                placeholder="e.g. Maple Block Rooftop Array"
                value={form.label}
                onChange={(e) => setForm({ ...form, label: e.target.value })}
                size="small"
                required
              />
>>>>>>> e5f0113f83cb7e0136cc46bd59bcbb640e79f9e7
              <TextField
                select
                label="Installation Type"
                value={form.type}
<<<<<<< HEAD
                onChange={(e) => setForm((prev) => ({ ...prev, type: e.target.value }))}
                fullWidth
              >
                <MenuItem value="SOLAR">Solar PV</MenuItem>
=======
                onChange={(e) => setForm({ ...form, type: e.target.value })}
                size="small"
              >
                <MenuItem value="SOLAR">Solar Array (Prosumer)</MenuItem>
>>>>>>> e5f0113f83cb7e0136cc46bd59bcbb640e79f9e7
                <MenuItem value="CONSUMPTION_METER">Consumption Meter</MenuItem>
              </TextField>
              {form.type === 'SOLAR' && (
                <TextField
<<<<<<< HEAD
                  label="Nameplate Capacity (kW)"
                  type="number"
                  inputProps={{ step: '0.01', min: '0.01' }}
                  value={form.capacityKw}
                  onChange={(e) => setForm((prev) => ({ ...prev, capacityKw: e.target.value }))}
                  required
                  fullWidth
                />
              )}
              <TextField
                label="Neighborhood Area / Zone"
                value={form.area}
                onChange={(e) => setForm((prev) => ({ ...prev, area: e.target.value }))}
                placeholder="e.g. NorthGrid, Oakwood"
                required
                fullWidth
=======
                  label="Rated Capacity (kW)"
                  type="number"
                  inputProps={{ step: '0.1', min: '0.1' }}
                  value={form.capacityKw}
                  onChange={(e) => setForm({ ...form, capacityKw: e.target.value })}
                  size="small"
                  required
                />
              )}
              <TextField
                label="Location Area / Ward"
                placeholder="e.g. Greenfield Ward"
                value={form.area}
                onChange={(e) => setForm({ ...form, area: e.target.value })}
                size="small"
                required
>>>>>>> e5f0113f83cb7e0136cc46bd59bcbb640e79f9e7
              />
              <TextField
                label="Commissioned Date"
                type="date"
                value={form.commissionedOn}
<<<<<<< HEAD
                onChange={(e) => setForm((prev) => ({ ...prev, commissionedOn: e.target.value }))}
                InputLabelProps={{ shrink: true }}
                fullWidth
              />
            </Stack>
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2 }}>
            <Button onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button type="submit" variant="contained" disabled={saving}>
              {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Register'}
=======
                onChange={(e) => setForm({ ...form, commissionedOn: e.target.value })}
                slotProps={{ inputLabel: { shrink: true } }}
                size="small"
              />
            </Stack>
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2.5 }}>
            <Button onClick={() => setOpenModal(false)} color="inherit">
              Cancel
            </Button>
            <Button type="submit" variant="contained">
              Save Installation
>>>>>>> e5f0113f83cb7e0136cc46bd59bcbb640e79f9e7
            </Button>
          </DialogActions>
        </Box>
      </Dialog>
    </Stack>
  );
}
