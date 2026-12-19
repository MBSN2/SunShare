import { useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Checkbox,
  FormControlLabel,
  Grid,
  LinearProgress,
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { Link as RouterLink, useParams } from 'react-router';
import { getApiErrorMessage } from '../api/client';
import { prosumerApplicationsApi } from '../api/prosumerApplications';
import StatusChip from '../components/StatusChip';
import { palette } from '../theme';

function DetailItem({ label, value }) {
  return (
    <Box>
      <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
        {label}
      </Typography>
      <Typography variant="body1" fontWeight={700} sx={{ mt: 0.25 }}>
        {value ?? '—'}
      </Typography>
    </Box>
  );
}

export default function ProsumerApplicationReview() {
  const { id } = useParams();
  const [app, setApp] = useState(null);
  const [loading, setLoading] = useState(true);
  const [savingChecklist, setSavingChecklist] = useState(false);
  const [submittingDecision, setSubmittingDecision] = useState(false);
  const [remarks, setRemarks] = useState('');
  const [rejectionReason, setRejectionReason] = useState('');
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  useEffect(() => {
    let active = true;
    prosumerApplicationsApi
      .getById(id)
      .then((data) => {
        if (active) {
          setApp(data);
          setRemarks(data.coordinatorRemarks || '');
          setRejectionReason(data.rejectionReason || '');
        }
      })
      .catch((err) => {
        if (active) {
          setFeedback({ type: 'error', message: getApiErrorMessage(err, 'Failed to load application details') });
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  const handleToggleCheck = async (field) => {
    if (!app || app.status !== 'PENDING' || savingChecklist) return;

    const nextPayload = {
      detailsVerified: field === 'detailsVerified' ? !app.detailsVerified : app.detailsVerified,
      installationDetailsVerified:
        field === 'installationDetailsVerified'
          ? !app.installationDetailsVerified
          : app.installationDetailsVerified,
      serviceNumberVerified:
        field === 'serviceNumberVerified' ? !app.serviceNumberVerified : app.serviceNumberVerified,
      coordinatorRemarks: remarks,
    };

    setSavingChecklist(true);
    setFeedback({ type: '', message: '' });
    try {
      const updated = await prosumerApplicationsApi.updateChecklist(app.id, nextPayload);
      setApp(updated);
    } catch (err) {
      setFeedback({ type: 'error', message: getApiErrorMessage(err, 'Failed to update checklist') });
    } finally {
      setSavingChecklist(false);
    }
  };

  const handleSaveRemarks = async () => {
    if (!app || app.status !== 'PENDING') return;
    setSavingChecklist(true);
    setFeedback({ type: '', message: '' });
    try {
      const updated = await prosumerApplicationsApi.updateChecklist(app.id, {
        detailsVerified: app.detailsVerified,
        installationDetailsVerified: app.installationDetailsVerified,
        serviceNumberVerified: app.serviceNumberVerified,
        coordinatorRemarks: remarks,
      });
      setApp(updated);
      setFeedback({ type: 'success', message: 'Verification checklist and remarks saved.' });
    } catch (err) {
      setFeedback({ type: 'error', message: getApiErrorMessage(err, 'Failed to save remarks') });
    } finally {
      setSavingChecklist(false);
    }
  };

  const handleApprove = async () => {
    if (!app || app.status !== 'PENDING') return;
    if (!app.detailsVerified || !app.installationDetailsVerified || !app.serviceNumberVerified) {
      setFeedback({
        type: 'error',
        message: 'Complete all three mandatory verification checks before approving this prosumer.',
      });
      return;
    }

    setSubmittingDecision(true);
    setFeedback({ type: '', message: '' });
    try {
      const updated = await prosumerApplicationsApi.approve(app.id, {
        coordinatorRemarks: remarks.trim() || null,
      });
      setApp(updated);
      setFeedback({
        type: 'success',
        message: `Application #${updated.id} approved. ${updated.memberName} is now a PROSUMER.`,
      });
    } catch (err) {
      setFeedback({ type: 'error', message: getApiErrorMessage(err, 'Unable to approve application') });
    } finally {
      setSubmittingDecision(false);
    }
  };

  const handleReject = async () => {
    if (!app || app.status !== 'PENDING') return;
    const trimmedReason = rejectionReason.trim();
    if (!trimmedReason) {
      setFeedback({
        type: 'error',
        message: 'A rejection reason is required before rejecting the application.',
      });
      return;
    }

    setSubmittingDecision(true);
    setFeedback({ type: '', message: '' });
    try {
      const updated = await prosumerApplicationsApi.reject(app.id, {
        rejectionReason: trimmedReason,
        coordinatorRemarks: remarks.trim() || null,
      });
      setApp(updated);
      setFeedback({
        type: 'info',
        message: `Application #${updated.id} was rejected. The member can see the reason and reapply.`,
      });
    } catch (err) {
      setFeedback({ type: 'error', message: getApiErrorMessage(err, 'Unable to reject application') });
    } finally {
      setSubmittingDecision(false);
    }
  };

  if (loading) {
    return <Typography color="text.secondary">Loading application review...</Typography>;
  }

  if (!app) {
    return (
      <Stack spacing={2}>
        <Alert severity="error">{feedback.message || 'Prosumer application not found.'}</Alert>
        <Box>
          <Button component={RouterLink} to="/prosumer-applications" variant="outlined">
            ← Back to Prosumer Verification
          </Button>
        </Box>
      </Stack>
    );
  }

  const completedChecks = app.completedChecks ?? 0;
  const allVerified =
    Boolean(app.detailsVerified) &&
    Boolean(app.installationDetailsVerified) &&
    Boolean(app.serviceNumberVerified);
  const isPending = app.status === 'PENDING';

  return (
    <Stack spacing={3}>
      <Box
        sx={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 2,
        }}
      >
        <Box>
          <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
            <Button component={RouterLink} to="/prosumer-applications" size="small" variant="outlined">
              ← Back to Applications
            </Button>
            <Button component={RouterLink} to="/dashboard" size="small" color="inherit">
              Dashboard
            </Button>
          </Stack>
          <Typography variant="h4" sx={{ mt: 1.5 }}>
            Application Review #{app.id}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Verify applicant and installation details before changing the member’s cooperative role.
          </Typography>
        </Box>
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
          <StatusChip value={app.memberRole} size="medium" />
          <StatusChip value={app.status} size="medium" />
        </Stack>
      </Box>

      {feedback.message && <Alert severity={feedback.type}>{feedback.message}</Alert>}

      {/* A. Applicant Details */}
      <Paper sx={{ p: 3 }}>
        <Typography variant="h6" gutterBottom>
          Applicant Details
        </Typography>
        <Grid container spacing={2.5} sx={{ mt: 0.5 }}>
          <Grid size={{ xs: 12, sm: 6, md: 4 }}>
            <DetailItem label="Member Name" value={app.memberName} />
          </Grid>
          <Grid size={{ xs: 12, sm: 6, md: 4 }}>
            <DetailItem label="Member ID" value={`#${app.memberId}`} />
          </Grid>
          <Grid size={{ xs: 12, sm: 6, md: 4 }}>
            <DetailItem label="Member Email" value={app.memberEmail} />
          </Grid>
          <Grid size={{ xs: 12, sm: 6, md: 4 }}>
            <DetailItem label="Solar Panel Capacity" value={`${Number(app.solarCapacity || 0).toFixed(2)} kW`} />
          </Grid>
          <Grid size={{ xs: 12, sm: 6, md: 4 }}>
            <DetailItem label="Electricity Service Number" value={app.serviceNumber} />
          </Grid>
          <Grid size={{ xs: 12, sm: 6, md: 4 }}>
            <DetailItem
              label="Application Date"
              value={app.submittedAt ? new Date(app.submittedAt).toLocaleString() : '—'}
            />
          </Grid>
          <Grid size={{ xs: 12 }}>
            <DetailItem label="Installation Address" value={app.installationAddress} />
          </Grid>
        </Grid>
      </Paper>

      {/* B. Verification Checklist */}
      <Paper sx={{ p: 3 }}>
        <Box
          sx={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 1.5,
            mb: 1.5,
          }}
        >
          <Box>
            <Typography variant="h6">Verification Checklist</Typography>
            <Typography variant="body2" color="text.secondary">
              All three checks must be completed and saved before approving the applicant as a Prosumer.
            </Typography>
          </Box>
          <Typography
            variant="subtitle2"
            sx={{
              px: 1.5,
              py: 0.5,
              borderRadius: 2,
              backgroundColor: allVerified ? palette.mossSoft : palette.ochreSoft,
              color: allVerified ? palette.mossDark : '#7D552E',
              border: `1px solid ${allVerified ? '#C7D6C8' : '#E4D2BA'}`,
            }}
          >
            {completedChecks}/3 verified
          </Typography>
        </Box>

        <LinearProgress
          variant="determinate"
          value={(completedChecks / 3) * 100}
          sx={{
            height: 8,
            borderRadius: 4,
            mb: 2,
            backgroundColor: palette.surfaceAlt,
          }}
        />

        <Stack spacing={1}>
          <FormControlLabel
            control={
              <Checkbox
                checked={Boolean(app.detailsVerified)}
                onChange={() => handleToggleCheck('detailsVerified')}
                disabled={!isPending || savingChecklist || submittingDecision}
              />
            }
            label="Member details verified."
          />
          <FormControlLabel
            control={
              <Checkbox
                checked={Boolean(app.installationDetailsVerified)}
                onChange={() => handleToggleCheck('installationDetailsVerified')}
                disabled={!isPending || savingChecklist || submittingDecision}
              />
            }
            label="Solar installation details verified."
          />
          <FormControlLabel
            control={
              <Checkbox
                checked={Boolean(app.serviceNumberVerified)}
                onChange={() => handleToggleCheck('serviceNumberVerified')}
                disabled={!isPending || savingChecklist || submittingDecision}
              />
            }
            label="Electricity service number verified."
          />
        </Stack>
      </Paper>

      {/* C & D. Coordinator Remarks & Decision */}
      <Paper sx={{ p: 3 }}>
        <Typography variant="h6" gutterBottom>
          Coordinator Remarks & Decision
        </Typography>

        {isPending ? (
          <Stack spacing={2.5} sx={{ mt: 1.5 }}>
            <TextField
              label="Coordinator Remarks (optional)"
              multiline
              rows={3}
              fullWidth
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="Document verification notes for the audit record..."
              disabled={submittingDecision}
            />

            <Box>
              <Button
                variant="outlined"
                size="small"
                onClick={handleSaveRemarks}
                disabled={savingChecklist || submittingDecision}
              >
                {savingChecklist ? 'Saving...' : 'Save Remarks & Checklist'}
              </Button>
            </Box>

            <TextField
              label="Rejection Reason (required only if rejecting)"
              multiline
              rows={2}
              fullWidth
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              placeholder="Explain why the application is rejected so the member can correct details and reapply..."
              disabled={submittingDecision}
            />

            <Box
              sx={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: 1.5,
                pt: 1,
                borderTop: `1px solid ${palette.border}`,
              }}
            >
              <Button
                variant="contained"
                color="primary"
                onClick={handleApprove}
                disabled={!allVerified || savingChecklist || submittingDecision}
              >
                APPROVE PROSUMER
              </Button>
              <Button
                variant="outlined"
                color="error"
                onClick={handleReject}
                disabled={!rejectionReason.trim() || savingChecklist || submittingDecision}
              >
                REJECT APPLICATION
              </Button>
            </Box>
          </Stack>
        ) : (
          <Stack spacing={2} sx={{ mt: 1.5 }}>
            <Grid container spacing={2}>
              <Grid size={{ xs: 12, sm: 6 }}>
                <DetailItem label="Decision" value={app.status} />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <DetailItem
                  label="Reviewed By"
                  value={app.reviewedByName ? `${app.reviewedByName} (${new Date(app.reviewedAt).toLocaleString()})` : '—'}
                />
              </Grid>
            </Grid>
            {app.coordinatorRemarks && (
              <Box sx={{ p: 2, borderRadius: 2, backgroundColor: palette.surfaceAlt, border: `1px solid ${palette.border}` }}>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                  Coordinator Remarks
                </Typography>
                <Typography variant="body2">{app.coordinatorRemarks}</Typography>
              </Box>
            )}
            {app.rejectionReason && (
              <Alert severity="error">
                <strong>Rejection Reason:</strong> {app.rejectionReason}
              </Alert>
            )}
          </Stack>
        )}
      </Paper>
    </Stack>
  );
}
