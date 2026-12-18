import { AppBar, Box, Button, IconButton, Toolbar, Typography } from '@mui/material';
import { useAuth } from '../auth/AuthContext';
import { palette } from '../theme';
import NotificationBell from './NotificationBell';
import StatusChip from './StatusChip';

function MenuIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M3 6h18M3 12h18M3 18h18" />
    </svg>
  );
}

export default function Navbar({ drawerWidth, onToggleMobileDrawer }) {
  const { user, logout } = useAuth();

  return (
    <AppBar
      position="fixed"
      elevation={0}
      sx={{
        width: { md: `calc(100% - ${drawerWidth}px)` },
        ml: { md: `${drawerWidth}px` },
        backgroundColor: 'rgba(252, 251, 248, 0.92)',
        backdropFilter: 'blur(10px)',
        color: palette.ink,
        border: 'none',
        borderBottom: `1px solid ${palette.border}`,
      }}
    >
      <Toolbar sx={{ justifyContent: 'space-between', minHeight: 70 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <IconButton
            color="inherit"
            edge="start"
            onClick={onToggleMobileDrawer}
            sx={{ display: { md: 'none' } }}
            aria-label="Open navigation menu"
          >
            <MenuIcon />
          </IconButton>
          <Typography variant="subtitle1" fontWeight={650} noWrap>
            SunShare — Community Renewable Energy Exchange
          </Typography>
        </Box>

        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <NotificationBell />
          {user && (
            <>
              <Box sx={{ display: { xs: 'none', sm: 'flex' }, alignItems: 'center', gap: 1 }}>
                <Typography variant="body2" fontWeight={600}>
                  {user.name}
                </Typography>
                <StatusChip value={user.role} variant="outlined" />
              </Box>
              <Button variant="outlined" size="small" color="inherit" onClick={logout}>
                Sign out
              </Button>
            </>
          )}
        </Box>
      </Toolbar>
    </AppBar>
  );
}
