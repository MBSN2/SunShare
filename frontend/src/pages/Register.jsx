<<<<<<< HEAD
import { useState } from 'react';
=======
>>>>>>> e5f0113f83cb7e0136cc46bd59bcbb640e79f9e7
import {
  Alert,
  Box,
  Button,
<<<<<<< HEAD
  Container,
  Link,
=======
>>>>>>> e5f0113f83cb7e0136cc46bd59bcbb640e79f9e7
  MenuItem,
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
<<<<<<< HEAD
import { Link as RouterLink, useNavigate } from 'react-router';
import { getApiErrorMessage } from '../api/client';
import { useAuth } from '../auth/AuthContext';

const ROLES = [
  {
    value: 'PROSUMER',
    label: 'Prosumer — Register solar/meter installations & submit readings',
  },
  {
    value: 'MEMBER',
    label: 'Community Member — Explore verified insights & post ideas',
  },
  {
    value: 'COORDINATOR',
    label: 'Coordinator — Review readings, moderate posts & run reports',
  },
];
=======
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useAuth } from '../auth/useAuth';
import { palette } from '../theme';
>>>>>>> e5f0113f83cb7e0136cc46bd59bcbb640e79f9e7

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'PROSUMER',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

<<<<<<< HEAD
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
=======
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    setSubmitting(true);
    try {
      await register(form);
      navigate('/', { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Registration failed');
>>>>>>> e5f0113f83cb7e0136cc46bd59bcbb640e79f9e7
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Box
      sx={{
        minHeight: '100vh',
<<<<<<< HEAD
        display: 'flex',
        alignItems: 'center',
        background: 'linear-gradient(145deg, #ecfdf5 0%, #f5f8f7 50%, #fffbeb 100%)',
        py: 4,
      }}
    >
      <Container maxWidth="sm">
        <Paper variant="outlined" sx={{ p: 4, borderRadius: 3 }}>
          <Stack spacing={2.5}>
            <Box>
              <Typography variant="h4" color="primary.main">
                Join SunShare
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                Create your account to participate in the neighborhood renewable energy exchange.
              </Typography>
            </Box>

            {error && <Alert severity="error">{error}</Alert>}

            <Box component="form" onSubmit={handleSubmit}>
              <Stack spacing={2}>
                <TextField
                  label="Full name"
                  value={form.name}
                  onChange={handleChange('name')}
                  required
                  fullWidth
                />
                <TextField
                  label="Email address"
                  type="email"
                  value={form.email}
                  onChange={handleChange('email')}
                  required
                  fullWidth
                />
                <TextField
                  label="Password (minimum 6 characters)"
                  type="password"
                  value={form.password}
                  onChange={handleChange('password')}
                  inputProps={{ minLength: 6 }}
                  required
                  fullWidth
                />
                <TextField
                  select
                  label="Account role"
                  value={form.role}
                  onChange={handleChange('role')}
                  fullWidth
                >
                  {ROLES.map((option) => (
                    <MenuItem key={option.value} value={option.value}>
                      {option.label}
                    </MenuItem>
                  ))}
                </TextField>

                <Button type="submit" variant="contained" size="large" disabled={submitting} fullWidth>
                  {submitting ? 'Creating account...' : 'Create account'}
                </Button>
              </Stack>
            </Box>

            <Typography variant="body2" color="text.secondary" textAlign="center">
              Already have an account?{' '}
              <Link component={RouterLink} to="/login" fontWeight={600}>
                Sign in
              </Link>
            </Typography>
          </Stack>
        </Paper>
      </Container>
=======
        display: 'grid',
        placeItems: 'center',
        p: 2,
        backgroundColor: palette.bg,
      }}
    >
      <Paper sx={{ maxWidth: 460, width: '100%', p: { xs: 3, sm: 4 } }}>
        <Stack spacing={0.5} sx={{ mb: 3 }}>
          <Typography variant="overline" sx={{ color: palette.moss, fontWeight: 700, letterSpacing: '0.08em' }}>
            Join SunShare
          </Typography>
          <Typography variant="h5">Register cooperative account</Typography>
          <Typography variant="body2" color="text.secondary">
            Track solar generation, consumption meters, and neighborhood energy trends.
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
              label="Full Name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
              fullWidth
              size="small"
            />
            <TextField
              label="Email Address"
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              required
              fullWidth
              size="small"
            />
            <TextField
              label="Password"
              type="password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              helperText="Minimum 6 characters"
              required
              fullWidth
              size="small"
            />
            <TextField
              select
              label="Cooperative Role"
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value })}
              fullWidth
              size="small"
            >
              <MenuItem value="PROSUMER">Prosumer (Solar Owner)</MenuItem>
              <MenuItem value="MEMBER">Community Member (Consumer / Observer)</MenuItem>
            </TextField>

            <Button type="submit" variant="contained" disabled={submitting} fullWidth sx={{ py: 1 }}>
              {submitting ? 'Creating account...' : 'Create account'}
            </Button>
          </Stack>
        </Box>

        <Typography variant="body2" color="text.secondary" sx={{ mt: 3, textAlign: 'center' }}>
          Already registered?{' '}
          <Link to="/login" style={{ color: palette.moss, fontWeight: 600 }}>
            Sign in
          </Link>
        </Typography>
      </Paper>
>>>>>>> e5f0113f83cb7e0136cc46bd59bcbb640e79f9e7
    </Box>
  );
}
