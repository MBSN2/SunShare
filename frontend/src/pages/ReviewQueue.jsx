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
  Paper,
  Stack,
  Tab,
  Tabs,
  TextField,
  Typography,
} from '@mui/material';
import { getApiErrorMessage } from '../api/client';
import { readingsApi } from '../api/readings';
import DataTable from '../components/DataTable';
import StatusChip from '../components/StatusChip';

const STATUS_TABS = ['PENDING', 'APPROVED', 'REJECTED', 'SUPERSEDED'];

export default function ReviewQueue() {
  const [status, setStatus] = useState('PENDING');
  const [rows, setRows] = useState([]);
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);
  const [totalElements, setTotalElements] = useState(0);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const [selected, setSelected] = useState(null);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadQueue = useCallback(async () => {
    setLoading(true);
    try {
      const res = await readingsApi.list({ status, page, size });
      setRows(res.content || []);
      setTotalElements(res.totalElements || 0);
    } catch (err) {
      setFeedback({ type: 'error', message: getApiErrorMessage(err, 'Failed to load review queue') });
    } finally {
      setLoading(false);
    }
  }, [status, page, size]);

  useEffect(() => {
    let active = true;
    readingsApi
      .list({ status, page, size })
      .then((res) => {
        if (active) {
          setRows(res.content || []);
          setTotalElements(res.totalElements || 0);
        }
      })
      .catch((err) => {
        if (active) {
          setFeedback({ type: 'error', message: getApiErrorMessage(err, 'Failed to load review queue') });
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [status, page, size]);

  const openReview = (reading) => {
    setSelected(reading);
    setComment('');
  };

  const submitDecision = async (decision) => {
    if (!selected) return;
    setSubmitting(true);
    setFeedback({ type: '', message: '' });
    try {
      await readingsApi.review(selected.id, {
        decision,
        comment: comment.trim() || null,
        version: selected.version,
      });
      setFeedback({
        type: 'success',
        message: `Reading #${selected.id} ${decision.toLowerCase()} and owner notified.`,
      });
      setSelected(null);
      await loadQueue();
    } catch (err) {
      setFeedback({ type: 'error', message: getApiErrorMessage(err, 'Unable to review reading') });
    } finally {
      setSubmitting(false);
    }
  };

  const columns = [
    { key: 'id', label: 'ID' },
    {
      key: 'installation',
      label: 'Installation',
      render: (r) => `#${r.installationId} (${r.installationArea})`,
    },
    { key: 'ownerName', label: 'Owner' },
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
      key: 'qualityFlag',
      label: 'Quality Check',
      render: (r) =>
        r.qualityFlag ? (
          <StatusChip value={r.qualityFlag} variant="outlined" />
        ) : (
          <Typography variant="caption" color="text.secondary">
            Clean
          </Typography>
        ),
    },
    {
      key: 'status',
      label: 'Status',
      render: (r) => <StatusChip value={r.status} />,
    },
    {
      key: 'actions',
      label: 'Action',
      align: 'right',
      render: (r) =>
        r.status === 'PENDING' ? (
          <Button size="small" variant="contained" onClick={() => openReview(r)}>
            Review
          </Button>
        ) : (
          <Typography variant="caption" color="text.secondary">
            {r.reviewedByName ? `${r.reviewedByName}` : '—'}
          </Typography>
        ),
    },
  ];

  return (
    <Stack spacing={3}>
      <Box>
        <Typography variant="h4">Coordinator Review Queue</Typography>
        <Typography variant="body2" color="text.secondary">
          Verify submitted energy readings, inspect automated quality flags, and approve or reject entries.
        </Typography>
      </Box>

      {feedback.message && <Alert severity={feedback.type || 'info'}>{feedback.message}</Alert>}

      <Paper variant="outlined" sx={{ borderRadius: 2.5 }}>
        <Tabs
          value={STATUS_TABS.indexOf(status)}
          onChange={(_, idx) => {
            setStatus(STATUS_TABS[idx]);
            setPage(0);
          }}
          sx={{ px: 2 }}
        >
          <Tab label="Pending Review" />
          <Tab label="Approved" />
          <Tab label="Rejected" />
          <Tab label="Superseded" />
        </Tabs>
      </Paper>

      <DataTable
        columns={columns}
        rows={rows}
        loading={loading}
        emptyMessage={`No ${status.toLowerCase()} readings found.`}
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

      <Dialog open={Boolean(selected)} onClose={() => setSelected(null)} maxWidth="sm" fullWidth>
        <DialogTitle>Review Reading #{selected?.id}</DialogTitle>
        <DialogContent>
          {selected && (
            <Stack spacing={2} sx={{ mt: 1 }}>
              <Paper variant="outlined" sx={{ p: 2, borderRadius: 2, bgcolor: 'background.default' }}>
                <Typography variant="body2">
                  <strong>Installation:</strong> #{selected.installationId} ({selected.installationType},{' '}
                  {selected.installationArea}
                  {selected.installationCapacityKw != null
                    ? `, ${selected.installationCapacityKw} kW`
                    : ''}
                  )
                </Typography>
                <Typography variant="body2">
                  <strong>Owner:</strong> {selected.ownerName}
                </Typography>
                <Typography variant="body2">
                  <strong>Period:</strong> {selected.periodStart} to {selected.periodEnd}
                </Typography>
                <Typography variant="body2">
                  <strong>Values:</strong> Generation {Number(selected.generationKwh).toFixed(2)} kWh •
                  Consumption {Number(selected.consumptionKwh).toFixed(2)} kWh
                </Typography>
                {selected.supersedesReadingId && (
                  <Typography variant="body2" color="secondary.dark" sx={{ mt: 0.5 }}>
                    <strong>Correction:</strong> Supersedes reading #{selected.supersedesReadingId} —{' '}
                    {selected.correctionReason}
                  </Typography>
                )}
              </Paper>

              {selected.qualityFlag && (
                <Alert severity="warning">
                  <strong>{selected.qualityFlag}:</strong> {selected.qualityNote}
                </Alert>
              )}

              <TextField
                label="Reviewer Comment (recommended for rejections)"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                multiline
                minRows={3}
                fullWidth
              />
            </Stack>
          )}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setSelected(null)} disabled={submitting}>
            Cancel
          </Button>
          <Button
            color="error"
            variant="outlined"
            disabled={submitting}
            onClick={() => submitDecision('REJECTED')}
          >
            Reject
          </Button>
          <Button
            color="success"
            variant="contained"
            disabled={submitting}
            onClick={() => submitDecision('APPROVED')}
          >
            Approve
          </Button>
        </DialogActions>
=======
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
>>>>>>> e5f0113f83cb7e0136cc46bd59bcbb640e79f9e7
      </Dialog>
    </Stack>
  );
}
