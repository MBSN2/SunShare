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
import { Link as RouterLink, NavLink, Outlet } from 'react-router';
import { useAuth } from '../auth/AuthContext';
import { palette } from '../theme';
import Navbar from './Navbar';

const DRAWER_WIDTH = 256;

const NAV_ITEMS = [
  { label: 'Dashboard', to: '/dashboard', roles: ['PROSUMER', 'MEMBER', 'COORDINATOR'] },
  { label: 'Installations', to: '/installations', roles: ['PROSUMER', 'MEMBER', 'COORDINATOR'] },
  { label: 'Readings & CSV', to: '/readings', roles: ['PROSUMER', 'COORDINATOR'] },
  { label: 'Prosumer Verification', to: '/prosumer-applications', roles: ['COORDINATOR'] },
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
        position: 'relative',
        overflow: 'hidden',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        background: 'linear-gradient(180deg, #22392B 0%, #17271D 100%)',
        color: '#FCFBF8',
      }}
    >
      {/* Subtle Concentric Solar Ring Detail */}
      <Box
        aria-hidden="true"
        sx={{
          position: 'absolute',
          right: -95,
          bottom: -95,
          width: 240,
          height: 240,
          borderRadius: '50%',
          border: '1px solid rgba(221, 229, 191, 0.12)',
          pointerEvents: 'none',
          '&::after': {
            content: '""',
            position: 'absolute',
            inset: '22%',
            borderRadius: '50%',
            border: '1px solid rgba(221, 229, 191, 0.09)',
          },
        }}
      />

      <Toolbar
        component={RouterLink}
        to="/"
        sx={{
          px: 2.5,
          gap: 1.5,
          minHeight: 70,
          textDecoration: 'none',
          color: '#FCFBF8',
        }}
      >
        <Box
          sx={{
            width: 36,
            height: 36,
            borderRadius: '10px',
            backgroundColor: 'rgba(143, 184, 152, 0.18)',
            border: '1px solid rgba(221, 229, 191, 0.28)',
            display: 'grid',
            placeItems: 'center',
            color: '#DDE5B0',
          }}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
          </svg>
        </Box>
        <Box>
          <Typography variant="subtitle1" fontWeight={700} lineHeight={1.15} sx={{ color: '#FCFBF8' }}>
            SunShare
          </Typography>
          <Typography variant="caption" sx={{ color: 'rgba(246, 244, 238, 0.68)' }}>
            Community Energy Ledger
          </Typography>
        </Box>
      </Toolbar>

      <Divider sx={{ borderColor: 'rgba(255, 255, 255, 0.1)' }} />

      <List sx={{ px: 1.5, py: 2, flexGrow: 1, position: 'relative', zIndex: 1 }}>
        {visibleItems.map((item) => (
          <ListItemButton
            key={item.to}
            component={NavLink}
            to={item.to}
            onClick={() => setMobileOpen(false)}
            sx={{
              borderRadius: 2,
              mb: 0.5,
              px: 1.75,
              py: 1,
              border: '1px solid transparent',
              color: 'rgba(246, 244, 238, 0.78)',
              transition: 'all 150ms ease',
              '&:hover': {
                backgroundColor: 'rgba(255, 255, 255, 0.06)',
                color: '#FCFBF8',
              },
              '&.active': {
                backgroundColor: 'rgba(221, 229, 191, 0.16)',
                color: '#DDE5B0',
                border: '1px solid rgba(221, 229, 191, 0.25)',
                '& .MuiListItemText-primary': { fontWeight: 650 },
              },
            }}
          >
            <ListItemText primary={item.label} primaryTypographyProps={{ fontSize: '0.92rem' }} />
          </ListItemButton>
        ))}
      </List>

      <Divider sx={{ borderColor: 'rgba(255, 255, 255, 0.1)' }} />
      <Box sx={{ p: 2.25, position: 'relative', zIndex: 1 }}>
        <Typography variant="caption" sx={{ color: 'rgba(246, 244, 238, 0.62)', display: 'block' }}>
          Signed in as
        </Typography>
        <Typography variant="body2" fontWeight={600} noWrap sx={{ color: '#FCFBF8' }}>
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
        <Toolbar sx={{ minHeight: 70 }} />
        <Box sx={{ p: { xs: 2.5, sm: 3.5, md: 4.5 }, maxWidth: 1380, width: '100%', mx: 'auto', flexGrow: 1 }}>
          <Outlet />
        </Box>
        <Box
          component="footer"
          sx={{
            px: { xs: 2.5, sm: 3.5, md: 4.5 },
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
