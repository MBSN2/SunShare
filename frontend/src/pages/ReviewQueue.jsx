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
import { fetchReadings, reviewReading } from '../api/readings';
import { useAuth } from '../auth/useAuth';
import DataTable from '../components/DataTable';
import StatusChip from '../components/StatusChip';
import { palette } from '../theme';

export default function ReviewQueue() {
  const { user } = useAuth();
  const [statusFilter, setStatusFilter] = useState('PENDING');
  const [rows, setRows] = useState([]);
  const [selected, setSelected] = useState(null);
  const [decision, setDecision] = useState('APPROVED');
  const [comment, setComment] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadQueue = useCallback(() => {
    fetchReadings({ status: statusFilter }).then(({ data }) => setRows(data || []));
  }, [statusFilter]);

  useEffect(() => {
    loadQueue();
  }, [loadQueue]);

  const openReviewModal = (reading, nextDecision) => {
    setSelected(reading);
    setDecision(nextDecision);
    setComment('');
    setError('');
  };

  const handleConfirmReview = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await reviewReading(selected.id, { decision, comment }, user);
      setNotice(`Reading #${selected.id} marked as ${decision}. Community totals updated accordingly.`);
      setSelected(null);
      loadQueue();
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Review update failed');
    }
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
              {r.area} · {r.source}
            </Typography>
          </Box>
        ),
      },
      { key: 'period', label: 'Period', render: (r) => `${r.periodStart} → ${r.periodEnd}` },
      { key: 'generationKwh', label: 'Gen (kWh)', align: 'right', render: (r) => r.generationKwh.toFixed(1) },
      { key: 'consumptionKwh', label: 'Cons (kWh)', align: 'right', render: (r) => r.consumptionKwh.toFixed(1) },
      {
        key: 'quality',
        label: 'Data-Quality Flag',
        render: (r) => (
          <Stack spacing={0.5} alignItems="flex-start">
            <StatusChip value={r.qualityFlag || 'NONE'} />
            {r.qualityNote && (
              <Typography variant="caption" color="text.secondary" sx={{ maxWidth: 260 }}>
                {r.qualityNote}
              </Typography>
            )}
          </Stack>
        ),
      },
      { key: 'status', label: 'Status', render: (r) => <StatusChip value={r.status} /> },
      {
        key: 'actions',
        label: 'Coordinator Decision',
        align: 'right',
        render: (r) =>
          r.status === 'PENDING' ? (
            <Stack direction="row" spacing={1} justifyContent="flex-end">
              <Button size="small" variant="contained" onClick={() => openReviewModal(r, 'APPROVED')}>
                Approve
              </Button>
              <Button
                size="small"
                variant="outlined"
                color="error"
                onClick={() => openReviewModal(r, 'REJECTED')}
              >
                Reject
              </Button>
            </Stack>
          ) : (
            <Typography variant="caption" color="text.secondary">
              {r.review?.comment || 'Reviewed'}
            </Typography>
          ),
      },
    ],
    [],
  );

  return (
    <Stack spacing={3}>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 2 }}>
        <Box>
          <Typography variant="h4">Coordinator Review Queue</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            Verify member submissions and resolve plausibility alerts. Only approved readings feed official totals.
          </Typography>
        </Box>
        <TextField
          select
          label="Queue Filter"
          size="small"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          sx={{ minWidth: 190 }}
        >
          <MenuItem value="PENDING">Pending Review</MenuItem>
          <MenuItem value="APPROVED">Approved</MenuItem>
          <MenuItem value="REJECTED">Rejected</MenuItem>
          <MenuItem value="ALL">All Submissions</MenuItem>
        </TextField>
      </Box>

      {notice && (
        <Alert severity="success" onClose={() => setNotice('')}>
          {notice}
        </Alert>
      )}

      <Paper>
        <DataTable columns={columns} rows={rows} emptyMessage="No readings in this review state." />
      </Paper>

      <Dialog open={Boolean(selected)} onClose={() => setSelected(null)} maxWidth="sm" fullWidth>
        {selected && (
          <Box component="form" onSubmit={handleConfirmReview}>
            <DialogTitle>
              {decision === 'APPROVED' ? 'Approve' : 'Reject'} Reading #{selected.id}
            </DialogTitle>
            <DialogContent>
              <Stack spacing={2} sx={{ mt: 1 }}>
                {error && <Alert severity="error">{error}</Alert>}
                <Paper sx={{ p: 1.5, backgroundColor: palette.surfaceAlt }}>
                  <Typography variant="body2" fontWeight={600}>
                    {selected.installationLabel} · {selected.periodStart} to {selected.periodEnd}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Generation: {selected.generationKwh} kWh · Consumption: {selected.consumptionKwh} kWh
                  </Typography>
                  {selected.qualityNote && (
                    <Alert severity="warning" sx={{ mt: 1 }}>
                      {selected.qualityNote}
                    </Alert>
                  )}
                </Paper>
                <TextField
                  label={decision === 'REJECTED' ? 'Rejection Reason (Required)' : 'Coordinator Note (Optional)'}
                  multiline
                  minRows={2}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  required={decision === 'REJECTED'}
                  fullWidth
                  size="small"
                />
              </Stack>
            </DialogContent>
            <DialogActions sx={{ px: 3, pb: 2.5 }}>
              <Button onClick={() => setSelected(null)} color="inherit">
                Cancel
              </Button>
              <Button
                type="submit"
                variant="contained"
                color={decision === 'REJECTED' ? 'error' : 'primary'}
              >
                Confirm {decision === 'APPROVED' ? 'Approval' : 'Rejection'}
              </Button>
            </DialogActions>
          </Box>
        )}
      </Dialog>
    </Stack>
  );
}
