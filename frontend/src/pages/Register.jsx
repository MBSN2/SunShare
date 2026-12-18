import {
  Alert,
  Box,
  Button,
  Container,
  Link,
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { useState } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router';
import { getApiErrorMessage } from '../api/client';
import { useAuth } from '../auth/AuthContext';
import { palette } from '../theme';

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
        placeItems: 'center',
        backgroundColor: palette.bg,
        py: 4,
      }}
    >
      <Container maxWidth="sm">
        <Paper sx={{ p: { xs: 3, sm: 4 } }}>
          <Stack spacing={2.5}>
            <Box>
              <Typography variant="overline" sx={{ color: palette.moss, fontWeight: 700, letterSpacing: '0.08em' }}>
                Join SunShare
              </Typography>
              <Typography variant="h5" sx={{ mt: 0.5 }}>
                Create your cooperative member account
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                Make local clean-energy generation and sharing more visible.
              </Typography>
            </Box>

            {error && <Alert severity="error">{error}</Alert>}

            <Alert
              severity="info"
              sx={{
                backgroundColor: palette.surfaceAlt,
                color: palette.inkMuted,
                border: `1px solid ${palette.border}`,
              }}
            >
              All new registrations start as <strong>Member</strong>. A Cooperative Coordinator can elevate your account to <strong>Prosumer</strong> so you can register installations and submit readings.
            </Alert>

            <Box component="form" onSubmit={handleSubmit}>
              <Stack spacing={2}>
                <TextField
                  label="Full Name"
                  value={form.name}
                  onChange={handleChange('name')}
                  required
                  fullWidth
                  size="small"
                />
                <TextField
                  label="Email Address"
                  type="email"
                  value={form.email}
                  onChange={handleChange('email')}
                  required
                  fullWidth
                  size="small"
                />
                <TextField
                  label="Password"
                  type="password"
                  value={form.password}
                  onChange={handleChange('password')}
                  helperText="Minimum 6 characters"
                  inputProps={{ minLength: 6 }}
                  required
                  fullWidth
                  size="small"
                />

                <Button type="submit" variant="contained" size="large" disabled={submitting} fullWidth>
                  {submitting ? 'Creating account...' : 'Register as Member'}
                </Button>
              </Stack>
            </Box>

            <Typography variant="body2" color="text.secondary" textAlign="center">
              Already registered?{' '}
              <Link component={RouterLink} to="/login" fontWeight={600} sx={{ color: palette.moss }}>
                Sign in
              </Link>
            </Typography>
          </Stack>
        </Paper>
      </Container>
    </Box>
  );
}
