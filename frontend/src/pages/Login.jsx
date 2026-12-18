import {
  Alert,
  Box,
  Button,
  Divider,
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { useAuth } from '../auth/useAuth';
import { palette } from '../theme';

const DEMO_ACCOUNTS = [
  { email: 'asha.prosumer@sunshare.org', label: 'Prosumer (Asha)', desc: 'Register solar & submit readings' },
  { email: 'rohan.member@sunshare.org', label: 'Member (Rohan)', desc: 'Meter readings & community insights' },
  { email: 'meera.coordinator@sunshare.org', label: 'Coordinator (Meera)', desc: 'Review queue, moderation & reports' },
];

export default function Login() {
  const { login, switchDemoUser } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from?.pathname || '/';

  const [email, setEmail] = useState('asha.prosumer@sunshare.org');
  const [password, setPassword] = useState('demo1234');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await login(email, password);
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Sign in failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickDemo = (demoEmail) => {
    switchDemoUser(demoEmail);
    navigate(redirectTo, { replace: true });
  };

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'grid',
        placeItems: 'center',
        p: 2,
        backgroundColor: palette.bg,
      }}
    >
      <Paper sx={{ maxWidth: 460, width: '100%', p: { xs: 3, sm: 4 } }}>
        <Stack spacing={0.5} sx={{ mb: 3 }}>
          <Typography variant="overline" sx={{ color: palette.moss, fontWeight: 700, letterSpacing: '0.08em' }}>
            SunShare Cooperative
          </Typography>
          <Typography variant="h5">Sign in to your energy ledger</Typography>
          <Typography variant="body2" color="text.secondary">
            Make local clean-energy generation and sharing more visible.
          </Typography>
        </Stack>

        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}

        <Box component="form" onSubmit={handleSubmit}>
          <Stack spacing={2}>
            <TextField
              label="Email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              fullWidth
              size="small"
            />
            <TextField
              label="Password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              fullWidth
              size="small"
            />
            <Button type="submit" variant="contained" disabled={submitting} fullWidth sx={{ py: 1 }}>
              {submitting ? 'Signing in...' : 'Sign in'}
            </Button>
          </Stack>
        </Box>

        <Divider sx={{ my: 3 }}>
          <Typography variant="caption" color="text.secondary">
            Instant Prototype Access (No Backend Required)
          </Typography>
        </Divider>

        <Stack spacing={1}>
          {DEMO_ACCOUNTS.map((acc) => (
            <Button
              key={acc.email}
              variant="outlined"
              onClick={() => handleQuickDemo(acc.email)}
              sx={{
                justifyContent: 'space-between',
                px: 1.5,
                py: 1,
                borderColor: palette.border,
                color: palette.ink,
                backgroundColor: palette.surfaceAlt,
                '&:hover': { backgroundColor: palette.mossSoft, borderColor: '#B8C9B9' },
              }}
            >
              <Typography variant="body2" fontWeight={600}>
                {acc.label}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {acc.desc}
              </Typography>
            </Button>
          ))}
        </Stack>

        <Typography variant="body2" color="text.secondary" sx={{ mt: 3, textAlign: 'center' }}>
          New member?{' '}
          <Link to="/register" style={{ color: palette.moss, fontWeight: 600 }}>
            Create an account
          </Link>
        </Typography>
      </Paper>
    </Box>
  );
}
