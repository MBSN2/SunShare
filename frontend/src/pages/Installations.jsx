import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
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
          />
          <TextField
            select
            label="Type"
            size="small"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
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
              <TextField
                select
                label="Installation Type"
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value })}
                size="small"
              >
                <MenuItem value="SOLAR">Solar Array (Prosumer)</MenuItem>
                <MenuItem value="CONSUMPTION_METER">Consumption Meter</MenuItem>
              </TextField>
              {form.type === 'SOLAR' && (
                <TextField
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
              />
              <TextField
                label="Commissioned Date"
                type="date"
                value={form.commissionedOn}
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
            </Button>
          </DialogActions>
        </Box>
      </Dialog>
    </Stack>
  );
}
