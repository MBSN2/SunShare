import { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  MenuItem,
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { getApiErrorMessage } from '../api/client';
import { usersApi } from '../api/users';
import { useAuth } from '../auth/AuthContext';
import DataTable from '../components/DataTable';
import StatusChip from '../components/StatusChip';

export default function Users() {
  const { user: currentUser } = useAuth();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [roleFilter, setRoleFilter] = useState('');
  const [search, setSearch] = useState('');
  const [updatingId, setUpdatingId] = useState(null);
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (roleFilter) params.role = roleFilter;
      if (search.trim()) params.search = search.trim();
      const data = await usersApi.list(params);
      setRows(data);
    } catch (err) {
      setFeedback({ type: 'error', message: getApiErrorMessage(err, 'Failed to load members') });
    } finally {
      setLoading(false);
    }
  }, [roleFilter, search]);

  useEffect(() => {
    let active = true;
    const params = {};
    if (roleFilter) params.role = roleFilter;
    if (search.trim()) params.search = search.trim();
    usersApi
      .list(params)
      .then((data) => {
        if (active) setRows(data);
      })
      .catch((err) => {
        if (active) {
          setFeedback({ type: 'error', message: getApiErrorMessage(err, 'Failed to load members') });
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [roleFilter, search]);

  const handleRoleChange = async (targetUser, nextRole) => {
    setUpdatingId(targetUser.id);
    setFeedback({ type: '', message: '' });
    try {
      await usersApi.updateRole(targetUser.id, nextRole);
      setFeedback({
        type: 'success',
        message: `${targetUser.name} (${targetUser.email}) is now ${nextRole}.`,
      });
      await loadUsers();
    } catch (err) {
      setFeedback({ type: 'error', message: getApiErrorMessage(err, 'Failed to update user role') });
    } finally {
      setUpdatingId(null);
    }
  };

  const columns = [
    { key: 'id', label: 'ID', render: (r) => `#${r.id}` },
    { key: 'name', label: 'Name' },
    { key: 'email', label: 'Email' },
    { key: 'role', label: 'Role', render: (r) => <StatusChip value={r.role} /> },
    {
      key: 'createdAt',
      label: 'Joined',
      render: (r) => (r.createdAt ? new Date(r.createdAt).toLocaleDateString() : '—'),
    },
    {
      key: 'actions',
      label: 'Role Privileges',
      align: 'right',
      render: (r) => {
        if (r.role === 'COORDINATOR' || r.id === currentUser?.id) {
          return (
            <Typography variant="caption" color="text.secondary">
              Coordinator
            </Typography>
          );
        }
        return r.role === 'MEMBER' ? (
          <Button
            size="small"
            variant="contained"
            disabled={updatingId === r.id}
            onClick={() => handleRoleChange(r, 'PROSUMER')}
          >
            Elevate to Prosumer
          </Button>
        ) : (
          <Button
            size="small"
            variant="outlined"
            color="inherit"
            disabled={updatingId === r.id}
            onClick={() => handleRoleChange(r, 'MEMBER')}
          >
            Set as Member
          </Button>
        );
      },
    },
  ];

  return (
    <Stack spacing={3}>
      <Box>
        <Typography variant="h4">Members & Role Privileges</Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
          New registrants join as Members. Elevate verified solar owners to Prosumer so they can register installations and submit readings.
        </Typography>
      </Box>

      {feedback.message && <Alert severity={feedback.type || 'info'}>{feedback.message}</Alert>}

      <Paper sx={{ p: 2 }}>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
          <TextField
            label="Search by name or email"
            size="small"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            sx={{ flexGrow: 1 }}
          />
          <TextField
            select
            label="Role"
            size="small"
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            sx={{ minWidth: 190 }}
          >
            <MenuItem value="">All roles</MenuItem>
            <MenuItem value="MEMBER">Member</MenuItem>
            <MenuItem value="PROSUMER">Prosumer</MenuItem>
            <MenuItem value="COORDINATOR">Coordinator</MenuItem>
          </TextField>
        </Stack>
      </Paper>

      <DataTable
        columns={columns}
        rows={rows}
        loading={loading}
        emptyMessage="No cooperative accounts match these filters."
      />
    </Stack>
  );
}
