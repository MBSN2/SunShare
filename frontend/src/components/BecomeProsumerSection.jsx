import { useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Grid,
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { Link as RouterLink } from 'react-router';
import { getApiErrorMessage } from '../api/client';
import { prosumerApplicationsApi } from '../api/prosumerApplications';
import { useAuth } from '../auth/AuthContext';
import { palette } from '../theme';
import StatusChip from './StatusChip';

export default function BecomeProsumerSection() {
  const { user, refreshUser } = useAuth();
  const userRole = user?.role;
  const [statusData, setStatusData] = useState(null);
  const [loading, setLoading] = useState(() => userRole === 'MEMBER' || userRole === 'PROSUMER');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', message: '' });
  const [form, setForm] = useState({
    solarCapacity: '',
    installationAddress: '',
    serviceNumber: '',
  });

  useEffect(() => {
    if (userRole !== 'MEMBER' && userRole !== 'PROSUMER') {
      return undefined;
    }
    let active = true;
    prosumerApplicationsApi
      .getMy()
      .then((res) => {
        if (!active) return;
        setStatusData(res);
        if (res?.application && res.status === 'REJECTED') {
          setForm({
            solarCapacity: String(res.application.solarCapacity ?? ''),
            installationAddress: res.application.installationAddress || '',
            serviceNumber: res.application.serviceNumber || '',
          });
        }
        if (res?.status === 'APPROVED' && userRole === 'MEMBER') {
          refreshUser();
        }
      })
      .catch((err) => {
        if (active) {
          setFeedback({
            type: 'error',
            message: getApiErrorMessage(err, 'Unable to load prosumer application status'),
          });
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [userRole, refreshUser]);

  if (!user || (user.role !== 'MEMBER' && user.role !== 'PROSUMER')) {
    return null;
  }

  // Hide section for Prosumers who already have the role without an application record
  if (!loading && user.role === 'PROSUMER' && statusData?.status === 'NOT_SUBMITTED') {
    return null;
  }

  const appStatus = statusData?.status || 'NOT_SUBMITTED';
  const application = statusData?.application;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFeedback({ type: '', message: '' });

    const capacityNum = Number(form.solarCapacity);
    if (!form.solarCapacity || Number.isNaN(capacityNum) || capacityNum <= 0) {
      setFeedback({ type: 'error', message: 'Please enter a valid solar panel capacity greater than 0 kW.' });
      return;
    }
    if (!form.installationAddress.trim()) {
      setFeedback({ type: 'error', message: 'Installation address is required.' });
      return;
    }
    if (!form.serviceNumber.trim()) {
      setFeedback({ type: 'error', message: 'Electricity service number is required.' });
      return;
    }

    setSubmitting(true);
    try {
      const saved = await prosumerApplicationsApi.submit({
        solarCapacity: capacityNum,
        installationAddress: form.installationAddress.trim(),
        serviceNumber: form.serviceNumber.trim(),
      });
      setStatusData({ status: saved.status, application: saved });
      setFeedback({
        type: 'success',
        message: `Application #${saved.id} submitted successfully and is waiting for coordinator verification.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        message: getApiErrorMessage(err, 'Failed to submit prosumer application'),
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Paper sx={{ p: 3 }}>
      <Box
        sx={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 1.5,
          mb: 2,
        }}
      >
        <Box>
          <Typography variant="h6">Become a Prosumer</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25 }}>
            Apply to verify your solar installation details and upgrade your account from Member to Prosumer.
          </Typography>
        </Box>
        {!loading && <StatusChip value={appStatus} size="medium" />}
      </Box>

      {feedback.message && (
        <Alert severity={feedback.type} sx={{ mb: 2 }}>
          {feedback.message}
        </Alert>
      )}

      {loading ? (
        <Typography variant="body2" color="text.secondary">
          Loading application status...
        </Typography>
      ) : appStatus === 'APPROVED' ? (
        <Stack spacing={2}>
          <Alert severity="success">
            <strong>Approved Prosumer Status:</strong> Your application (#{application?.id}) has been verified by a
            cooperative coordinator. Your account is now active as a <strong>Prosumer</strong>.
          </Alert>
          {application && (
            <Grid container spacing={2}>
              <Grid size={{ xs: 12, sm: 4 }}>
                <Typography variant="caption" color="text.secondary">
                  Solar Panel Capacity
                </Typography>
                <Typography variant="body2" fontWeight={700}>
                  {Number(application.solarCapacity).toFixed(2)} kW
                </Typography>
              </Grid>
              <Grid size={{ xs: 12, sm: 4 }}>
                <Typography variant="caption" color="text.secondary">
                  Electricity Service Number
                </Typography>
                <Typography variant="body2" fontWeight={700}>
                  {application.serviceNumber}
                </Typography>
              </Grid>
              <Grid size={{ xs: 12, sm: 4 }}>
                <Typography variant="caption" color="text.secondary">
                  Approved On
                </Typography>
                <Typography variant="body2" fontWeight={700}>
                  {application.reviewedAt ? new Date(application.reviewedAt).toLocaleString() : '—'}
                </Typography>
              </Grid>
            </Grid>
          )}
          {application?.coordinatorRemarks && (
            <Box sx={{ p: 1.75, borderRadius: 2, backgroundColor: palette.surfaceAlt, border: `1px solid ${palette.border}` }}>
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                Coordinator Remarks
              </Typography>
              <Typography variant="body2">{application.coordinatorRemarks}</Typography>
            </Box>
          )}
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5 }}>
            <Button component={RouterLink} to="/installations" variant="contained" size="small">
              Register Solar Installation
            </Button>
            <Button component={RouterLink} to="/readings" variant="outlined" size="small">
              Submit Energy Reading
            </Button>
          </Box>
        </Stack>
      ) : appStatus === 'PENDING' && application ? (
        <Stack spacing={2}>
          <Alert severity="info">
            Waiting for coordinator verification. Your application cannot be modified or resubmitted while review is in
            progress.
          </Alert>
          <Box
            sx={{
              p: 2.25,
              borderRadius: 2,
              backgroundColor: palette.surfaceAlt,
              border: `1px solid ${palette.border}`,
            }}
          >
            <Grid container spacing={2}>
              <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                <Typography variant="caption" color="text.secondary">
                  Application ID
                </Typography>
                <Typography variant="body2" fontWeight={700}>
                  #{application.id}
                </Typography>
              </Grid>
              <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                <Typography variant="caption" color="text.secondary">
                  Solar Panel Capacity
                </Typography>
                <Typography variant="body2" fontWeight={700}>
                  {Number(application.solarCapacity).toFixed(2)} kW
                </Typography>
              </Grid>
              <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                <Typography variant="caption" color="text.secondary">
                  Electricity Service Number
                </Typography>
                <Typography variant="body2" fontWeight={700}>
                  {application.serviceNumber}
                </Typography>
              </Grid>
              <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                <Typography variant="caption" color="text.secondary">
                  Submitted On
                </Typography>
                <Typography variant="body2" fontWeight={700}>
                  {application.submittedAt ? new Date(application.submittedAt).toLocaleString() : '—'}
                </Typography>
              </Grid>
              <Grid size={{ xs: 12 }}>
                <Typography variant="caption" color="text.secondary">
                  Installation Address
                </Typography>
                <Typography variant="body2" fontWeight={700}>
                  {application.installationAddress}
                </Typography>
              </Grid>
            </Grid>
          </Box>
        </Stack>
      ) : (
        <Stack spacing={2.5}>
          {appStatus === 'REJECTED' && application && (
            <Alert severity="error">
              <Typography variant="body2" fontWeight={700}>
                Application #{application.id} was rejected
              </Typography>
              <Typography variant="body2" sx={{ mt: 0.5 }}>
                <strong>Rejection reason:</strong> {application.rejectionReason}
              </Typography>
              {application.coordinatorRemarks && (
                <Typography variant="body2" sx={{ mt: 0.25 }}>
                  <strong>Coordinator remarks:</strong> {application.coordinatorRemarks}
                </Typography>
              )}
              <Typography variant="caption" sx={{ display: 'block', mt: 0.75 }}>
                Correct the installation details below and submit a new application.
              </Typography>
            </Alert>
          )}

          <Box component="form" onSubmit={handleSubmit}>
            <Typography variant="subtitle2" sx={{ mb: 1.5, color: palette.ink }}>
              Solar Installation Details
            </Typography>
            <Grid container spacing={2}>
              <Grid size={{ xs: 12, sm: 4 }}>
                <TextField
                  label="Solar Panel Capacity (kW)"
                  type="number"
                  size="small"
                  required
                  fullWidth
                  value={form.solarCapacity}
                  onChange={(e) => setForm((p) => ({ ...p, solarCapacity: e.target.value }))}
                  inputProps={{ min: 0.01, step: 0.01 }}
                  placeholder="e.g. 5.50"
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 4 }}>
                <TextField
                  label="Electricity Service Number"
                  size="small"
                  required
                  fullWidth
                  value={form.serviceNumber}
                  onChange={(e) => setForm((p) => ({ ...p, serviceNumber: e.target.value }))}
                  placeholder="e.g. SC-102938"
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 4 }}>
                <TextField
                  label="Installation Address"
                  size="small"
                  required
                  fullWidth
                  value={form.installationAddress}
                  onChange={(e) => setForm((p) => ({ ...p, installationAddress: e.target.value }))}
                  placeholder="Street, neighborhood, city"
                />
              </Grid>
            </Grid>
            <Box sx={{ mt: 2 }}>
              <Button type="submit" variant="contained" disabled={submitting}>
                {submitting
                  ? 'Submitting...'
                  : appStatus === 'REJECTED'
                    ? 'Submit Reapplication'
                    : 'Submit Application'}
              </Button>
            </Box>
          </Box>
        </Stack>
      )}
    </Paper>
  );
}
