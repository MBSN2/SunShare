import { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Grid,
  Paper,
  Stack,
  Tab,
  Tabs,
  Typography,
} from '@mui/material';
import { useNavigate } from 'react-router';
import { getApiErrorMessage } from '../api/client';
import { prosumerApplicationsApi } from '../api/prosumerApplications';
import { palette } from '../theme';
import DataTable from './DataTable';
import StatusChip from './StatusChip';

const STATUS_FILTERS = ['ALL', 'PENDING', 'APPROVED', 'REJECTED'];

function SummaryCard({ title, value, accent }) {
  return (
    <Paper sx={{ p: 2.25, height: '100%' }}>
      <Typography variant="caption" sx={{ color: palette.inkMuted, fontWeight: 700, letterSpacing: '0.04em' }}>
        {title.toUpperCase()}
      </Typography>
      <Typography variant="h4" className="tabular-nums" sx={{ mt: 0.75, color: accent }}>
        {value}
      </Typography>
    </Paper>
  );
}

export default function ProsumerVerificationSection() {
  const navigate = useNavigate();
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [summary, setSummary] = useState({
    totalApplications: 0,
    pendingApplications: 0,
    approvedApplications: 0,
    rejectedApplications: 0,
  });
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = useCallback(async (selectedStatus) => {
    setLoading(true);
    setError('');
    try {
      const params = selectedStatus && selectedStatus !== 'ALL' ? { status: selectedStatus } : {};
      const [summaryRes, listRes] = await Promise.all([
        prosumerApplicationsApi.summary(),
        prosumerApplicationsApi.list(params),
      ]);
      setSummary(summaryRes);
      setApplications(listRes);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load prosumer verification applications'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const params = statusFilter && statusFilter !== 'ALL' ? { status: statusFilter } : {};
    Promise.all([
      prosumerApplicationsApi.summary(),
      prosumerApplicationsApi.list(params),
    ])
      .then(([summaryRes, listRes]) => {
        if (active) {
          setSummary(summaryRes);
          setApplications(listRes);
          setError('');
        }
      })
      .catch((err) => {
        if (active) {
          setError(getApiErrorMessage(err, 'Failed to load prosumer verification applications'));
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [statusFilter]);

  const columns = [
    { key: 'id', label: 'Application ID', render: (r) => `#${r.id}` },
    { key: 'memberName', label: 'Member Name' },
    { key: 'memberId', label: 'Member ID', render: (r) => `#${r.memberId}` },
    {
      key: 'solarCapacity',
      label: 'Solar Capacity',
      align: 'right',
      render: (r) => `${Number(r.solarCapacity || 0).toFixed(2)} kW`,
    },
    { key: 'installationAddress', label: 'Installation Address' },
    { key: 'serviceNumber', label: 'Service Number' },
    {
      key: 'submittedAt',
      label: 'Application Date',
      render: (r) => (r.submittedAt ? new Date(r.submittedAt).toLocaleDateString() : '—'),
    },
    { key: 'status', label: 'Status', render: (r) => <StatusChip value={r.status} /> },
    {
      key: 'actions',
      label: 'Action',
      align: 'right',
      render: (r) => (
        <Button
          size="small"
          variant={r.status === 'PENDING' ? 'contained' : 'outlined'}
          onClick={() => navigate(`/prosumer-applications/${r.id}`)}
        >
          Review Application
        </Button>
      ),
    },
  ];

  return (
    <Stack spacing={2.5}>
      <Box
        sx={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 1.5,
        }}
      >
        <Box>
          <Typography variant="h5">Prosumer Verification</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25 }}>
            Verify member identity, solar capacity, and service numbers before elevating accounts to Prosumer.
          </Typography>
        </Box>
        <Button variant="outlined" size="small" onClick={() => loadData(statusFilter)} disabled={loading}>
          Refresh
        </Button>
      </Box>

      {error && <Alert severity="error">{error}</Alert>}

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <SummaryCard title="Total Applications" value={summary.totalApplications} accent={palette.ink} />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <SummaryCard title="Pending Applications" value={summary.pendingApplications} accent={palette.ochre} />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <SummaryCard title="Approved Applications" value={summary.approvedApplications} accent={palette.moss} />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <SummaryCard title="Rejected Applications" value={summary.rejectedApplications} accent={palette.clay} />
        </Grid>
      </Grid>

      <Paper sx={{ px: 2 }}>
        <Tabs
          value={statusFilter}
          onChange={(_, val) => setStatusFilter(val)}
          variant="scrollable"
          scrollButtons="auto"
        >
          {STATUS_FILTERS.map((s) => (
            <Tab key={s} value={s} label={s === 'ALL' ? 'All Applications' : s} />
          ))}
        </Tabs>
      </Paper>

      <DataTable
        columns={columns}
        rows={applications}
        loading={loading}
        emptyMessage="No prosumer verification applications match the selected status."
      />
    </Stack>
  );
}
