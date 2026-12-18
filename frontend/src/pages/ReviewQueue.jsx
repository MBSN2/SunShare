import { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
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
import { palette } from '../theme';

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
    { key: 'id', label: 'ID', render: (r) => `#${r.id}` },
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
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
          Verify submitted energy readings, inspect automated quality flags, and approve or reject entries.
        </Typography>
      </Box>

      {feedback.message && <Alert severity={feedback.type || 'info'}>{feedback.message}</Alert>}

      <Paper sx={{ overflow: 'hidden' }}>
        <Tabs
          value={status}
          onChange={(_, v) => {
            setStatus(v);
            setPage(0);
          }}
          sx={{ px: 2, borderBottom: `1px solid ${palette.border}` }}
        >
          {STATUS_TABS.map((s) => (
            <Tab key={s} value={s} label={s} />
          ))}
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
              <Paper sx={{ p: 1.5, backgroundColor: palette.surfaceAlt }}>
                <Typography variant="body2">
                  <strong>Installation:</strong> #{selected.installationId} ({selected.installationType} ·{' '}
                  {selected.installationArea})
                </Typography>
                <Typography variant="body2">
                  <strong>Owner:</strong> {selected.ownerName}
                </Typography>
                <Typography variant="body2">
                  <strong>Period:</strong> {selected.periodStart} to {selected.periodEnd}
                </Typography>
                <Typography variant="body2">
                  <strong>Generation / Consumption:</strong> {selected.generationKwh} kWh /{' '}
                  {selected.consumptionKwh} kWh
                </Typography>
              </Paper>
              {selected.supersedesReadingId && (
                <Alert severity="info">
                  Correction superseding reading #{selected.supersedesReadingId}. Reason:{' '}
                  {selected.correctionReason || 'Not provided'}
                </Alert>
              )}
              {selected.qualityFlag && (
                <Alert severity="warning">
                  <strong>Quality Flag ({selected.qualityFlag}):</strong> {selected.qualityNote}
                </Alert>
              )}
              <TextField
                label="Coordinator Review Comment"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                multiline
                minRows={3}
                placeholder="Optional note for approval or reason for rejection"
                size="small"
                fullWidth
              />
            </Stack>
          )}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={() => setSelected(null)} color="inherit" disabled={submitting}>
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
      </Dialog>
    </Stack>
  );
}
