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
}
