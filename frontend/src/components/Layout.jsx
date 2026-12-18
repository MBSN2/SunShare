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
      </Box>
    </Box>
  );
}
