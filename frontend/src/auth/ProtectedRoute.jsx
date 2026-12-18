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
}
