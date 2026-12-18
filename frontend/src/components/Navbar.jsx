import {
<<<<<<< HEAD
  AppBar,
  Box,
  Button,
  IconButton,
  Toolbar,
  Typography,
} from '@mui/material';
import { useAuth } from '../auth/AuthContext';
import NotificationBell from './NotificationBell';
import StatusChip from './StatusChip';

function MenuIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="3" y1="6" x2="21" y2="6" />
      <line x1="3" y1="12" x2="21" y2="12" />
      <line x1="3" y1="18" x2="21" y2="18" />
    </svg>
  );
}

export default function Navbar({ drawerWidth, onToggleMobileDrawer }) {
  const { user, logout } = useAuth();

  return (
    <AppBar
      position="fixed"
      color="inherit"
      sx={{
        width: { md: `calc(100% - ${drawerWidth}px)` },
        ml: { md: `${drawerWidth}px` },
        borderBottom: 1,
        borderColor: 'divider',
        bgcolor: 'background.paper',
      }}
    >
      <Toolbar sx={{ justifyContent: 'space-between', gap: 2 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <IconButton
            color="inherit"
            edge="start"
            onClick={onToggleMobileDrawer}
            sx={{ display: { md: 'none' } }}
            aria-label="Open navigation"
          >
            <MenuIcon />
          </IconButton>
          <Typography variant="subtitle1" fontWeight={700} color="text.primary">
            Community Renewable Energy Exchange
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
=======
  Box,
  Button,
  Chip,
  Divider,
  Drawer,
  MenuItem,
  Select,
  Stack,
  Typography,
} from '@mui/material';
import { NavLink, useNavigate } from 'react-router';
import { useAuth } from '../auth/useAuth';
import { palette } from '../theme';
import NotificationBell from './NotificationBell';

const NAV_ITEMS = [
  { to: '/', label: 'Community Insights', roles: ['PROSUMER', 'MEMBER', 'COORDINATOR'] },
  { to: '/installations', label: 'Installations & Meters', roles: ['PROSUMER', 'MEMBER', 'COORDINATOR'] },
  { to: '/readings', label: 'Readings & CSV Import', roles: ['PROSUMER', 'MEMBER', 'COORDINATOR'] },
  { to: '/review-queue', label: 'Review Queue', roles: ['COORDINATOR'] },
  { to: '/community', label: 'Opportunity Board', roles: ['PROSUMER', 'MEMBER', 'COORDINATOR'] },
  { to: '/reports', label: 'Reports & Emissions', roles: ['PROSUMER', 'MEMBER', 'COORDINATOR'] },
];

export const DRAWER_WIDTH = 252;

export default function Navbar({ mobileOpen, onCloseMobile }) {
  const { user, demoMode, switchDemoUser, logout } = useAuth();
  const navigate = useNavigate();

  const visibleLinks = NAV_ITEMS.filter((item) => !user || item.roles.includes(user.role));

  const sidebarContent = (
    <Box
      sx={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        backgroundColor: palette.surface,
        borderRight: `1px solid ${palette.border}`,
      }}
    >
      {/* Brand header */}
      <Box sx={{ px: 2.5, py: 2.5, display: 'flex', alignItems: 'center', gap: 1.5 }}>
        <Box
          sx={{
            width: 34,
            height: 34,
            borderRadius: '9px',
            backgroundColor: palette.mossSoft,
            border: `1px solid #C8D6C9`,
            display: 'grid',
            placeItems: 'center',
            color: palette.moss,
          }}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
          </svg>
        </Box>
        <Box>
          <Typography variant="subtitle1" sx={{ fontWeight: 700, lineHeight: 1.15 }}>
            SunShare
          </Typography>
          <Typography variant="caption" color="text.secondary">
            Community Energy Ledger
          </Typography>
        </Box>
      </Box>

      <Divider />

      {/* Navigation links */}
      <Stack spacing={0.5} sx={{ px: 1.5, py: 2, flexGrow: 1 }}>
        {visibleLinks.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/'}
            onClick={onCloseMobile}
            style={({ isActive }) => ({
              textDecoration: 'none',
              padding: '9px 12px',
              borderRadius: 8,
              fontSize: '0.89rem',
              fontWeight: isActive ? 600 : 500,
              color: isActive ? palette.mossDark : palette.inkMuted,
              backgroundColor: isActive ? palette.mossSoft : 'transparent',
              border: isActive ? '1px solid #C7D6C8' : '1px solid transparent',
              transition: 'background-color 0.15s ease',
            })}
          >
            {item.label}
          </NavLink>
        ))}
      </Stack>

      <Divider />

      {/* Account & demo role switcher */}
      <Box sx={{ p: 2 }}>
        {demoMode && (
          <Box sx={{ mb: 1.5 }}>
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.5 }}>
              Prototype Demo Role
            </Typography>
            <Select
              fullWidth
              size="small"
              value={user?.email || 'asha.prosumer@sunshare.org'}
              onChange={(e) => {
                switchDemoUser(e.target.value);
                navigate('/');
              }}
              sx={{ fontSize: '0.8rem', backgroundColor: '#fff' }}
            >
              <MenuItem value="asha.prosumer@sunshare.org">Asha · Prosumer</MenuItem>
              <MenuItem value="rohan.member@sunshare.org">Rohan · Member</MenuItem>
              <MenuItem value="meera.coordinator@sunshare.org">Meera · Coordinator</MenuItem>
            </Select>
          </Box>
        )}

        {user && (
          <Stack spacing={1}>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
              <Box sx={{ minWidth: 0 }}>
                <Typography variant="body2" fontWeight={600} noWrap>
                  {user.name}
                </Typography>
                <Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block' }}>
                  {user.role}
                </Typography>
              </Box>
              <NotificationBell />
            </Box>
            <Stack direction="row" spacing={1} alignItems="center" justifyContent="space-between">
              <Chip
                size="small"
                label={demoMode ? 'Local Demo Data' : 'API Connected'}
                sx={{
                  fontSize: '0.7rem',
                  height: 22,
                  backgroundColor: palette.surfaceAlt,
                  color: palette.inkMuted,
                }}
              />
              <Button
                size="small"
                color="inherit"
                onClick={() => {
                  logout();
                  navigate('/login');
                }}
                sx={{ fontSize: '0.78rem', color: palette.inkMuted }}
              >
                Sign out
              </Button>
            </Stack>
          </Stack>
        )}
      </Box>
    </Box>
  );

  return (
    <>
      <Drawer
        variant="temporary"
        open={mobileOpen}
        onClose={onCloseMobile}
        ModalProps={{ keepMounted: true }}
        sx={{
          display: { xs: 'block', md: 'none' },
          '& .MuiDrawer-paper': { width: DRAWER_WIDTH, border: 'none' },
        }}
      >
        {sidebarContent}
      </Drawer>
      <Drawer
        variant="permanent"
        open
        sx={{
          display: { xs: 'none', md: 'block' },
          width: DRAWER_WIDTH,
          flexShrink: 0,
          '& .MuiDrawer-paper': { width: DRAWER_WIDTH, border: 'none' },
        }}
      >
        {sidebarContent}
      </Drawer>
    </>
>>>>>>> e5f0113f83cb7e0136cc46bd59bcbb640e79f9e7
  );
}
