<<<<<<< HEAD
import { Box, Button, CircularProgress, Paper, Typography } from '@mui/material';
import { Link as RouterLink, Navigate, useLocation } from 'react-router';
import { useAuth } from './AuthContext';

export default function ProtectedRoute({ children, allowedRoles }) {
  const { isAuthenticated, user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
        <CircularProgress />
      </Box>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (allowedRoles && allowedRoles.length > 0 && !allowedRoles.includes(user?.role)) {
    return (
      <Box sx={{ maxWidth: 520, mx: 'auto', mt: 8, px: 2 }}>
        <Paper sx={{ p: 4, textAlign: 'center', borderRadius: 3 }}>
          <Typography variant="h5" fontWeight={700} gutterBottom>
            Access Restricted
          </Typography>
          <Typography color="text.secondary" sx={{ mb: 3 }}>
            Your role ({user?.role}) does not have permission to view this section.
          </Typography>
          <Button component={RouterLink} to="/dashboard" variant="contained">
            Return to Dashboard
          </Button>
        </Paper>
      </Box>
    );
  }

  return children;
=======
import { Box, Button, Paper, Typography } from '@mui/material';
import { Link, Navigate, useLocation } from 'react-router';
import { useAuth } from './useAuth';

export default function ProtectedRoute({ allowedRoles, children }) {
  const { user } = useAuth();
  const location = useLocation();

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return (
      <Paper sx={{ p: 4, maxWidth: 520, mx: 'auto', mt: 6, textAlign: 'center' }}>
        <Typography variant="h6" gutterBottom>
          Access restricted for your role
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2.5 }}>
          Your current account ({user.role}) does not have permission to open this coordinator view.
        </Typography>
        <Button component={Link} to="/" variant="outlined">
          Return to Dashboard
        </Button>
      </Paper>
    );
  }

  return <Box>{children}</Box>;
>>>>>>> e5f0113f83cb7e0136cc46bd59bcbb640e79f9e7
}
