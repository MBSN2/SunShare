import {
  Alert,
  Box,
  Button,
  InputAdornment,
  Link,
  TextField,
  Typography,
} from '@mui/material';
import { useState } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router';
import { getApiErrorMessage } from '../api/client';
import { useAuth } from '../auth/AuthContext';
import ForestSplitPanel from '../components/ForestSplitPanel';
import { palette } from '../theme';

function UserIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <circle cx="12" cy="8" r="4" />
      <path d="M4 20c1.8-3.6 5-5 8-5s6.2 1.4 8 5" />
    </svg>
  );
}

function MailIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="m3 7 9 6 9-6" />
    </svg>
  );
}

function LockIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <rect x="5" y="11" width="14" height="10" rx="2" />
      <path d="M8 11V7a4 4 0 0 1 8 0v4" />
    </svg>
  );
}

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await register(form);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to register account'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'grid',
        gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' },
        backgroundColor: palette.bg,
      }}
    >
      <ForestSplitPanel
        eyebrow="START YOUR SOLAR LEDGER"
        titleStart="Clean energy belongs to "
        titleAccent="everyone."
        description="Discover neighborhood renewable generation, verify meter readings with two-document evidence, and follow approved community progress."
        footerTitle="Inclusive cooperative access"
        footerSubtitle="SDG 7 · Approved-only community indicators"
      />

      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          p: { xs: 3, sm: 5, md: 7 },
          backgroundColor: palette.bg,
        }}
      >
        <Box sx={{ width: '100%', maxWidth: 460 }}>
          <Typography
            variant="h4"
            sx={{
              fontSize: { xs: '1.85rem', sm: '2.2rem' },
              fontWeight: 800,
              letterSpacing: '-0.025em',
              color: palette.ink,
            }}
          >
            Create your account
          </Typography>
          <Typography variant="body1" color="text.secondary" fontWeight={600} sx={{ mt: 0.75, mb: 3 }}>
            Create a member account and explore verified clean-energy indicators in your cooperative.
          </Typography>

          {error && (
            <Alert severity="error" sx={{ mb: 2.5 }}>
              {error}
            </Alert>
          )}

          <Box component="form" onSubmit={handleSubmit}>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.25 }}>
              <Box>
                <Typography variant="caption" fontWeight={700} color="text.primary" sx={{ display: 'block', mb: 0.75 }}>
                  Full name
                </Typography>
                <TextField
                  placeholder="Asha Rao"
                  value={form.name}
                  onChange={handleChange('name')}
                  required
                  fullWidth
                  slotProps={{
                    input: {
                      startAdornment: (
                        <InputAdornment position="start" sx={{ color: palette.inkSoft }}>
                          <UserIcon />
                        </InputAdornment>
                      ),
                    },
                  }}
                />
              </Box>

              <Box>
                <Typography variant="caption" fontWeight={700} color="text.primary" sx={{ display: 'block', mb: 0.75 }}>
                  Email address
                </Typography>
                <TextField
                  placeholder="asha@neighborhood.org"
                  type="email"
                  value={form.email}
                  onChange={handleChange('email')}
                  required
                  fullWidth
                  slotProps={{
                    input: {
                      startAdornment: (
                        <InputAdornment position="start" sx={{ color: palette.inkSoft }}>
                          <MailIcon />
                        </InputAdornment>
                      ),
                    },
                  }}
                />
              </Box>

              <Box>
                <Typography variant="caption" fontWeight={700} color="text.primary" sx={{ display: 'block', mb: 0.75 }}>
                  Password
                </Typography>
                <TextField
                  placeholder="Minimum 6 characters"
                  type="password"
                  value={form.password}
                  onChange={handleChange('password')}
                  inputProps={{ minLength: 6 }}
                  required
                  fullWidth
                  slotProps={{
                    input: {
                      startAdornment: (
                        <InputAdornment position="start" sx={{ color: palette.inkSoft }}>
                          <LockIcon />
                        </InputAdornment>
                      ),
                    },
                  }}
                />
              </Box>

              <Alert
                severity="info"
                sx={{
                  backgroundColor: palette.surfaceAlt,
                  color: palette.inkMuted,
                  fontWeight: 600,
                  border: `1px solid ${palette.border}`,
                }}
              >
                New accounts start as <strong>Member</strong>. A Cooperative Coordinator can elevate your role to{' '}
                <strong>Prosumer</strong> to register solar installations and upload readings.
              </Alert>

              <Button
                type="submit"
                variant="contained"
                size="large"
                disabled={submitting}
                fullWidth
                sx={{ py: 1.5, fontSize: '1rem', fontWeight: 700 }}
              >
                {submitting ? 'Creating account...' : 'Create new account'}
              </Button>
            </Box>
          </Box>

          <Box
            sx={{
              mt: 3,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 1,
            }}
          >
            <Link component={RouterLink} to="/" underline="hover" variant="body2" fontWeight={700} color="text.secondary">
              ← Back to home
            </Link>
            <Typography variant="body2" fontWeight={600} color="text.secondary">
              Already have an account?{' '}
              <Link component={RouterLink} to="/login" fontWeight={700} sx={{ color: palette.moss }}>
                Sign in
              </Link>
            </Typography>
          </Box>
        </Box>
      </Box>
    </Box>
  );
}
