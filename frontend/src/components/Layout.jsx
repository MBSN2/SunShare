import { useState } from 'react';
import {
  Box,
  Divider,
  Drawer,
  List,
  ListItemButton,
  ListItemText,
  Toolbar,
  Typography,
} from '@mui/material';
import { NavLink, Outlet } from 'react-router';
import { useAuth } from '../auth/AuthContext';
import { palette } from '../theme';
import Navbar from './Navbar';

const DRAWER_WIDTH = 248;

const NAV_ITEMS = [
  { label: 'Dashboard', to: '/dashboard', roles: ['PROSUMER', 'MEMBER', 'COORDINATOR'] },
  { label: 'Installations', to: '/installations', roles: ['PROSUMER', 'MEMBER', 'COORDINATOR'] },
  { label: 'Readings & CSV', to: '/readings', roles: ['PROSUMER', 'COORDINATOR'] },
  { label: 'Review Queue', to: '/review-queue', roles: ['COORDINATOR'] },
  { label: 'Members & Roles', to: '/users', roles: ['COORDINATOR'] },
  { label: 'Community Hub', to: '/community', roles: ['PROSUMER', 'MEMBER', 'COORDINATOR'] },
  { label: 'Reports & Factors', to: '/reports', roles: ['COORDINATOR'] },
];

export default function Layout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user } = useAuth();

  const visibleItems = NAV_ITEMS.filter((item) => !user || item.roles.includes(user.role));

  const drawerContent = (
    <Box
      sx={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        backgroundColor: palette.surface,
      }}
    >
      <Toolbar sx={{ px: 2.5, gap: 1.25 }}>
        <Box
          sx={{
            width: 34,
            height: 34,
            borderRadius: '9px',
            backgroundColor: palette.mossSoft,
            border: '1px solid #C8D6C9',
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
          <Typography variant="subtitle1" fontWeight={700} lineHeight={1.15}>
            SunShare
          </Typography>
          <Typography variant="caption" color="text.secondary">
            Community Energy Ledger
          </Typography>
        </Box>
      </Toolbar>
      <Divider />
      <List sx={{ px: 1.5, py: 2, flexGrow: 1 }}>
        {visibleItems.map((item) => (
          <ListItemButton
            key={item.to}
            component={NavLink}
            to={item.to}
            onClick={() => setMobileOpen(false)}
            sx={{
              borderRadius: 2,
              mb: 0.5,
              border: '1px solid transparent',
              color: palette.inkMuted,
              '&.active': {
                backgroundColor: palette.mossSoft,
                color: palette.mossDark,
                border: '1px solid #C7D6C8',
                '& .MuiListItemText-primary': { fontWeight: 600 },
              },
            }}
          >
            <ListItemText primary={item.label} primaryTypographyProps={{ fontSize: '0.9rem' }} />
          </ListItemButton>
        ))}
      </List>
      <Divider />
      <Box sx={{ p: 2 }}>
        <Typography variant="caption" color="text.secondary" display="block">
          Signed in as
        </Typography>
        <Typography variant="body2" fontWeight={600} noWrap>
          {user?.email}
        </Typography>
      </Box>
    </Box>
  );

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh', backgroundColor: palette.bg }}>
      <Navbar
        drawerWidth={DRAWER_WIDTH}
        onToggleMobileDrawer={() => setMobileOpen((prev) => !prev)}
      />

      <Box component="nav" sx={{ width: { md: DRAWER_WIDTH }, flexShrink: { md: 0 } }}>
        <Drawer
          variant="temporary"
          open={mobileOpen}
          onClose={() => setMobileOpen(false)}
          ModalProps={{ keepMounted: true }}
          sx={{
            display: { xs: 'block', md: 'none' },
            '& .MuiDrawer-paper': { boxSizing: 'border-box', width: DRAWER_WIDTH, border: 'none' },
          }}
        >
          {drawerContent}
        </Drawer>
        <Drawer
          variant="permanent"
          open
          sx={{
            display: { xs: 'none', md: 'block' },
            '& .MuiDrawer-paper': {
              boxSizing: 'border-box',
              width: DRAWER_WIDTH,
              border: 'none',
              borderRight: `1px solid ${palette.border}`,
            },
          }}
        >
          {drawerContent}
        </Drawer>
      </Box>

      <Box
        component="main"
        sx={{
          flexGrow: 1,
          width: { md: `calc(100% - ${DRAWER_WIDTH}px)` },
          minWidth: 0,
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        <Toolbar />
        <Box sx={{ p: { xs: 2, sm: 3, md: 4 }, maxWidth: 1240, width: '100%', mx: 'auto', flexGrow: 1 }}>
          <Outlet />
        </Box>
        <Box
          component="footer"
          sx={{
            px: { xs: 2, sm: 3, md: 4 },
            py: 2,
            borderTop: `1px solid ${palette.border}`,
            backgroundColor: palette.surface,
          }}
        >
          <Typography variant="caption" color="text.secondary">
            SunShare Cooperative Information Prototype · Community totals reflect approved readings only and do not represent legally settled electricity trading or grid dispatch.
          </Typography>
        </Box>
      </Box>
    </Box>
  );
}
