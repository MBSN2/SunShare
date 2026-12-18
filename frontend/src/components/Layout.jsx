<<<<<<< HEAD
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
import Navbar from './Navbar';

const DRAWER_WIDTH = 248;

const NAV_ITEMS = [
  { label: 'Dashboard', to: '/dashboard', roles: ['PROSUMER', 'MEMBER', 'COORDINATOR'] },
  { label: 'Installations', to: '/installations', roles: ['PROSUMER', 'MEMBER', 'COORDINATOR'] },
  { label: 'Readings & CSV', to: '/readings', roles: ['PROSUMER', 'COORDINATOR'] },
  { label: 'Review Queue', to: '/review-queue', roles: ['COORDINATOR'] },
  { label: 'Community Hub', to: '/community', roles: ['PROSUMER', 'MEMBER', 'COORDINATOR'] },
  { label: 'Reports & Factors', to: '/reports', roles: ['COORDINATOR'] },
];

export default function Layout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user } = useAuth();

  const visibleItems = NAV_ITEMS.filter((item) => !user || item.roles.includes(user.role));

  const drawerContent = (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <Toolbar sx={{ px: 2.5, gap: 1.25 }}>
        <Box
          sx={{
            width: 32,
            height: 32,
            borderRadius: 2,
            background: 'linear-gradient(135deg, #0f766e 0%, #f59e0b 100%)',
            display: 'grid',
            placeItems: 'center',
            color: '#fff',
            fontWeight: 800,
            fontSize: 16,
          }}
        >
          S
        </Box>
        <Box>
          <Typography variant="h6" fontWeight={800} lineHeight={1.1} color="primary.main">
            SunShare
          </Typography>
          <Typography variant="caption" color="text.secondary">
            Clean Energy Grid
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
              '&.active': {
                bgcolor: 'primary.main',
                color: 'primary.contrastText',
                '& .MuiListItemText-primary': { fontWeight: 700 },
              },
            }}
          >
            <ListItemText primary={item.label} />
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
    <Box sx={{ display: 'flex', minHeight: '100vh', bgcolor: 'background.default' }}>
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
            '& .MuiDrawer-paper': { boxSizing: 'border-box', width: DRAWER_WIDTH },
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
              borderRight: 1,
              borderColor: 'divider',
            },
          }}
        >
          {drawerContent}
        </Drawer>
      </Box>
=======
import { AppBar, Box, IconButton, Toolbar, Typography } from '@mui/material';
import { useState } from 'react';
import { Outlet } from 'react-router';
import { palette } from '../theme';
import Navbar, { DRAWER_WIDTH } from './Navbar';

export default function Layout() {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh', backgroundColor: palette.bg }}>
      <Navbar mobileOpen={mobileOpen} onCloseMobile={() => setMobileOpen(false)} />
>>>>>>> e5f0113f83cb7e0136cc46bd59bcbb640e79f9e7

      <Box
        component="main"
        sx={{
          flexGrow: 1,
<<<<<<< HEAD
          p: { xs: 2, sm: 3 },
          width: { md: `calc(100% - ${DRAWER_WIDTH}px)` },
          minWidth: 0,
        }}
      >
        <Toolbar />
        <Outlet />
=======
          width: { md: `calc(100% - ${DRAWER_WIDTH}px)` },
          minWidth: 0,
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        <AppBar
          position="sticky"
          elevation={0}
          sx={{
            display: { xs: 'flex', md: 'none' },
            backgroundColor: palette.surface,
            color: palette.ink,
            borderBottom: `1px solid ${palette.border}`,
          }}
        >
          <Toolbar variant="dense">
            <IconButton
              edge="start"
              color="inherit"
              aria-label="Open navigation"
              onClick={() => setMobileOpen(true)}
              sx={{ mr: 1.5 }}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <path d="M3 6h18M3 12h18M3 18h18" />
              </svg>
            </IconButton>
            <Typography variant="subtitle1" fontWeight={700}>
              SunShare
            </Typography>
          </Toolbar>
        </AppBar>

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
>>>>>>> e5f0113f83cb7e0136cc46bd59bcbb640e79f9e7
      </Box>
    </Box>
  );
}
