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
import { Link as RouterLink, useLocation, useNavigate } from 'react-router';
import { getApiErrorMessage } from '../api/client';
import { useAuth } from '../auth/AuthContext';
import ForestSplitPanel from '../components/ForestSplitPanel';
import { palette } from '../theme';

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

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || '/dashboard';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await login({ email, password });
      navigate(from, { replace: true });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to sign in'));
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
        eyebrow="COOPERATIVE ENERGY LEDGER"
        titleStart="Verified solar data for "
        titleAccent="your community."
        description="Sign in to submit meter readings with photographs, review installation utility bills, and inspect approved neighborhood totals."
        footerTitle="Protected document & ledger access"
        footerSubtitle="Role-verified · Coordinator reviewed"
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
        <Box sx={{ width: '100%', maxWidth: 440 }}>
          <Typography
            variant="h4"
            sx={{
              fontSize: { xs: '1.85rem', sm: '2.2rem' },
              fontWeight: 800,
              letterSpacing: '-0.025em',
              color: palette.ink,
            }}
          >
            Sign in to your ledger
          </Typography>
          <Typography variant="body1" color="text.secondary" fontWeight={600} sx={{ mt: 0.75, mb: 3 }}>
            Access your installations, reading submissions, and verified cooperative insights.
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
                  Email address
                </Typography>
                <TextField
                  placeholder="coordinator@sunshare.org"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  fullWidth
                  autoFocus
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
                  placeholder="Enter your password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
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

              <Button
                type="submit"
                variant="contained"
                size="large"
                disabled={submitting}
                fullWidth
                sx={{ mt: 0.5, py: 1.5, fontSize: '1rem', fontWeight: 700 }}
              >
                {submitting ? 'Signing in...' : 'Sign in'}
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
              New to SunShare?{' '}
              <Link component={RouterLink} to="/register" fontWeight={700} sx={{ color: palette.moss }}>
                Create an account
              </Link>
            </Typography>
          </Box>
        </Box>
      </Box>
    </Box>
  );
}
