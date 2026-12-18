import { useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Chip,
  Container,
  Drawer,
  Grid,
  IconButton,
  InputAdornment,
  Link,
  List,
  ListItemButton,
  ListItemText,
  Paper,
  TextField,
  Typography,
} from '@mui/material';
import { Link as RouterLink, useNavigate } from 'react-router';
import { getApiErrorMessage } from '../api/client';
import { useAuth } from '../auth/AuthContext';
import ForestSplitPanel from '../components/ForestSplitPanel';
import { palette } from '../theme';

const NAV_LINKS = [
  { label: 'Platform', href: '#platform' },
  { label: 'Roles', href: '#roles' },
  { label: 'FAQ', href: '#faq' },
];

const TRUST_PILLARS = [
  {
    title: 'Two-Document Evidence',
    body: 'Every reading pairs a fresh meter photograph with the installation’s registered electricity bill.',
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
        <path d="M14 2v6h6" />
        <path d="m9 15 2 2 4-4" />
      </svg>
    ),
  },
  {
    title: 'Pluggable OCR Pipeline',
    body: 'Extracts PDF bill text locally and supports env-configured vision OCR with safe fallbacks.',
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
        <path d="M3 7V5a2 2 0 0 1 2-2h2" />
        <path d="M17 3h2a2 2 0 0 1 2 2v2" />
        <path d="M21 17v2a2 2 0 0 1-2 2h-2" />
        <path d="M7 21H5a2 2 0 0 1-2-2v-2" />
        <rect x="7" y="8" width="10" height="8" rx="1.5" />
      </svg>
    ),
  },
  {
    title: 'Same-Site Baselines',
    body: 'Never mixes installations or unapproved entries when screening capacity and historical jumps.',
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
        <path d="M3 3v18h18" />
        <path d="m7 14 4-4 4 3 5-6" />
      </svg>
    ),
  },
  {
    title: 'Protected Document Vault',
    body: 'Role-checked downloads ensure only the installation owner and coordinators view uploaded files.',
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
        <rect x="5" y="11" width="14" height="10" rx="2" />
        <path d="M8 11V7a4 4 0 0 1 8 0v4" />
      </svg>
    ),
  },
];

const ROLE_CARDS = [
  {
    role: 'PROSUMER',
    badge: 'Solar & Meter Owners',
    accentBg: palette.mossSoft,
    accentBorder: '#C7D6C8',
    accentColor: palette.mossDark,
    summary: 'Register rooftop PV arrays, maintain utility bill records, and submit verifiable period readings.',
    items: [
      'Register solar or meter installations with utility bills (PDF/JPG/PNG)',
      'Replace bills anytime while keeping full audit history',
      'Upload period readings with meter photos and inspect verification status',
      'Submit documented corrections to supersede prior approved periods',
    ],
  },
  {
    role: 'COORDINATOR',
    badge: 'Cooperative Reviewers',
    accentBg: palette.ochreSoft,
    accentBorder: '#E4D2BA',
    accentColor: '#7D552E',
    summary: 'Examine evidence, verify automated anomaly and OCR warnings, and steward official community data.',
    items: [
      'Inspect pending review queue with meter photo & bill previews side by side',
      'Review capacity, rolling-average, and meter-serial mismatch warnings',
      'Approve or reject with comments and automatic owner notifications',
      'Configure regional emission factors and export approved CSV reports',
    ],
  },
  {
    role: 'MEMBER',
    badge: 'Neighborhood Participants',
    accentBg: palette.slateSoft,
    accentBorder: '#C8D6DC',
    accentColor: '#425963',
    summary: 'Follow transparent, coordinator-approved neighborhood clean-energy progress and local initiatives.',
    items: [
      'View community generation, consumption, and self-consumption indicators',
      'Explore area-by-area clean energy trends built strictly from approved records',
      'Submit and read moderated neighborhood maintenance & sharing posts',
      'Track account notifications and cooperative updates in one place',
    ],
  },
];

const FAQS = [
  {
    q: 'Does SunShare automatically approve or reject readings using OCR?',
    a: 'No. OCR extraction and numeric anomaly checks are decision-support tools only. Every new reading enters PENDING status and requires an explicit APPROVE or REJECT decision from a Coordinator.',
  },
  {
    q: 'Do prosumers have to upload an electricity bill for every monthly reading?',
    a: 'No. The electricity bill is uploaded when registering an installation (and can be replaced later whenever needed, preserving prior bill history). Each monthly reading requires a fresh meter photograph.',
  },
  {
    q: 'What happens if an uploaded photo or PDF has unreadable fields or OCR is not configured?',
    a: 'Missing or unclear fields are marked unavailable or OCR_FAILED without crashing or inventing numbers. The reading is still saved as PENDING so a coordinator can manually inspect the original uploaded document.',
  },
  {
    q: 'Who can view uploaded meter photographs and electricity bills?',
    a: 'Uploaded files are stored outside public web paths with generated UUID filenames and served only through authenticated endpoints restricted to the installation owner and authorized Coordinators.',
  },
  {
    q: 'Is SunShare a live electricity trading or grid-dispatch platform?',
    a: 'No. SunShare is a community renewable energy coordination and reporting ledger. Official community totals reflect coordinator-approved readings only and do not settle financial utility bills or dispatch power.',
  },
];

export default function Landing() {
  const { isAuthenticated, register } = useAuth();
  const navigate = useNavigate();
  const [openFaq, setOpenFaq] = useState(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [regForm, setRegForm] = useState({ name: '', email: '', password: '' });
  const [regError, setRegError] = useState('');
  const [regSubmitting, setRegSubmitting] = useState(false);

  const handleHeroRegister = async (e) => {
    e.preventDefault();
    setRegError('');
    setRegSubmitting(true);
    try {
      await register(regForm);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setRegError(getApiErrorMessage(err, 'Unable to register account'));
    } finally {
      setRegSubmitting(false);
    }
  };

  return (
    <Box sx={{ minHeight: '100vh', backgroundColor: palette.bg, color: palette.ink }}>
      {/* Top Navigation Bar */}
      <Box
        component="header"
        sx={{
          position: 'sticky',
          top: 0,
          zIndex: 30,
          backgroundColor: 'rgba(246, 244, 238, 0.94)',
          backdropFilter: 'blur(12px)',
          borderBottom: `1px solid ${palette.border}`,
        }}
      >
        <Container maxWidth="xl" sx={{ px: { xs: 2.5, sm: 4, md: 6 } }}>
          <Box
            sx={{
              height: 76,
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 3,
            }}
          >
            {/* Brand */}
            <Box
              component={RouterLink}
              to="/"
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 1.5,
                textDecoration: 'none',
                color: 'inherit',
                flexShrink: 0,
              }}
            >
              <Box
                sx={{
                  width: 38,
                  height: 38,
                  borderRadius: '10px',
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
                <Typography sx={{ fontSize: '1.14rem', fontWeight: 800, lineHeight: 1.15, letterSpacing: '-0.015em' }}>
                  SunShare
                </Typography>
                <Typography
                  variant="caption"
                  color="text.secondary"
                  sx={{ display: { xs: 'none', sm: 'block' }, fontSize: '0.75rem', fontWeight: 600 }}
                >
                  Community Energy Ledger
                </Typography>
              </Box>
            </Box>

            {/* Center Pill Menu Bar (Desktop) */}
            <Box
              component="nav"
              aria-label="Primary navigation"
              sx={{
                display: { xs: 'none', md: 'flex' },
                alignItems: 'center',
                gap: 0.5,
                px: 1,
                py: 0.5,
                borderRadius: '999px',
                backgroundColor: palette.surface,
                border: `1px solid ${palette.border}`,
              }}
            >
              {NAV_LINKS.map((nav) => (
                <Link
                  key={nav.href}
                  href={nav.href}
                  underline="none"
                  sx={{
                    px: 2.25,
                    py: 0.75,
                    borderRadius: '999px',
                    fontSize: '0.92rem',
                    fontWeight: 700,
                    color: palette.inkMuted,
                    whiteSpace: 'nowrap',
                    transition: 'all 150ms ease',
                    '&:hover': {
                      color: palette.ink,
                      backgroundColor: palette.surfaceAlt,
                    },
                  }}
                >
                  {nav.label}
                </Link>
              ))}
            </Box>

            {/* Right Action Buttons */}
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, flexShrink: 0 }}>
              {isAuthenticated ? (
                <Button
                  component={RouterLink}
                  to="/dashboard"
                  variant="contained"
                  sx={{ px: 2.75, py: 1, fontSize: '0.94rem', display: { xs: 'none', sm: 'inline-flex' } }}
                >
                  Open Dashboard
                </Button>
              ) : (
                <>
                  <Button
                    component={RouterLink}
                    to="/login"
                    variant="outlined"
                    sx={{
                      display: { xs: 'none', sm: 'inline-flex' },
                      px: 2.25,
                      py: 0.95,
                      fontSize: '0.94rem',
                      color: palette.ink,
                      borderColor: palette.border,
                      backgroundColor: palette.surface,
                      '&:hover': {
                        borderColor: '#BFB8AA',
                        backgroundColor: palette.surfaceAlt,
                      },
                    }}
                  >
                    Sign in
                  </Button>
                  <Button
                    component={RouterLink}
                    to="/register"
                    variant="contained"
                    sx={{
                      display: { xs: 'none', sm: 'inline-flex' },
                      px: 2.75,
                      py: 1,
                      fontSize: '0.94rem',
                    }}
                  >
                    Get Started
                  </Button>
                </>
              )}

              {/* Mobile Menu Trigger */}
              <IconButton
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open menu"
                sx={{
                  display: { xs: 'inline-flex', md: 'none' },
                  border: `1px solid ${palette.border}`,
                  backgroundColor: palette.surface,
                  borderRadius: 2,
                }}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <path d="M4 7h16M4 12h16M4 17h16" />
                </svg>
              </IconButton>
            </Box>
          </Box>
        </Container>
      </Box>

      {/* Mobile Navigation Drawer */}
      <Drawer
        anchor="right"
        open={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        PaperProps={{
          sx: {
            width: 280,
            backgroundColor: palette.surface,
            p: 2.5,
            borderLeft: `1px solid ${palette.border}`,
          },
        }}
      >
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
          <Typography variant="subtitle1" fontWeight={700}>
            Menu
          </Typography>
          <IconButton onClick={() => setMobileMenuOpen(false)} size="small" aria-label="Close menu">
            ✕
          </IconButton>
        </Box>
        <List disablePadding>
          {NAV_LINKS.map((nav) => (
            <ListItemButton
              key={nav.href}
              component="a"
              href={nav.href}
              onClick={() => setMobileMenuOpen(false)}
              sx={{ borderRadius: 2, mb: 0.5 }}
            >
              <ListItemText primary={nav.label} primaryTypographyProps={{ fontWeight: 700 }} />
            </ListItemButton>
          ))}
        </List>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.25, mt: 2 }}>
          {isAuthenticated ? (
            <Button component={RouterLink} to="/dashboard" variant="contained" fullWidth>
              Open Dashboard
            </Button>
          ) : (
            <>
              <Button component={RouterLink} to="/login" variant="outlined" fullWidth>
                Sign in
              </Button>
              <Button component={RouterLink} to="/register" variant="contained" fullWidth>
                Get Started
              </Button>
            </>
          )}
        </Box>
      </Drawer>

      {/* 50/50 Split-Screen Hero */}
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', lg: '1fr 1fr' },
          minHeight: { lg: 'calc(100vh - 76px)' },
          borderBottom: `1px solid ${palette.border}`,
        }}
      >
        <ForestSplitPanel
          showTopBrand={false}
          eyebrow="COOPERATIVE SOLAR LEDGER"
          titleStart="Clean energy belongs to "
          titleAccent="every neighborhood."
          description="Upload utility bills and meter photographs, screen numeric anomalies automatically, and publish community solar indicators backed by human coordinator approval."
          footerTitle="Transparent cooperative access"
          footerSubtitle="SDG 7 alignment · Two-document verification · Approved-only totals"
        />

        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            p: { xs: 3, sm: 5, md: 6, lg: 7 },
            backgroundColor: palette.bg,
          }}
        >
          <Box sx={{ width: '100%', maxWidth: 480 }}>
            {isAuthenticated ? (
              <Paper sx={{ p: { xs: 3.5, sm: 4.5 }, backgroundColor: palette.surface }}>
                <Typography variant="h4" sx={{ fontSize: '1.95rem', fontWeight: 750 }}>
                  Welcome back to SunShare
                </Typography>
                <Typography variant="body1" color="text.secondary" sx={{ mt: 1, mb: 3, lineHeight: 1.65 }}>
                  You are signed in. Open your cooperative dashboard to manage solar installations,
                  submit readings with meter photographs, or review pending entries.
                </Typography>
                <Button
                  component={RouterLink}
                  to="/dashboard"
                  variant="contained"
                  size="large"
                  sx={{ px: 3.5, py: 1.4, fontSize: '1rem' }}
                >
                  Open Dashboard
                </Button>
              </Paper>
            ) : (
              <Box>
                <Typography
                  variant="h4"
                  sx={{
                    fontSize: { xs: '1.95rem', sm: '2.35rem' },
                    fontWeight: 800,
                    letterSpacing: '-0.025em',
                    color: palette.ink,
                  }}
                >
                  Create your account
                </Typography>
                <Typography variant="body1" color="text.secondary" fontWeight={600} sx={{ mt: 0.75, mb: 3.5 }}>
                  Join your neighborhood solar ledger and follow verified clean-energy indicators.
                </Typography>

                {regError && (
                  <Alert severity="error" sx={{ mb: 2 }}>
                    {regError}
                  </Alert>
                )}

                <Box component="form" onSubmit={handleHeroRegister}>
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.25 }}>
                    <Box>
                      <Typography variant="caption" fontWeight={700} color="text.primary" sx={{ display: 'block', mb: 0.65 }}>
                        Full name
                      </Typography>
                      <TextField
                        placeholder="Asha Rao"
                        value={regForm.name}
                        onChange={(e) => setRegForm((p) => ({ ...p, name: e.target.value }))}
                        required
                        fullWidth
                        slotProps={{
                          input: {
                            startAdornment: (
                              <InputAdornment position="start" sx={{ color: palette.inkSoft }}>
                                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                                  <circle cx="12" cy="8" r="4" />
                                  <path d="M4 20c1.8-3.6 5-5 8-5s6.2 1.4 8 5" />
                                </svg>
                              </InputAdornment>
                            ),
                          },
                        }}
                      />
                    </Box>

                    <Box>
                      <Typography variant="caption" fontWeight={700} color="text.primary" sx={{ display: 'block', mb: 0.65 }}>
                        Email address
                      </Typography>
                      <TextField
                        placeholder="asha@neighborhood.org"
                        type="email"
                        value={regForm.email}
                        onChange={(e) => setRegForm((p) => ({ ...p, email: e.target.value }))}
                        required
                        fullWidth
                        slotProps={{
                          input: {
                            startAdornment: (
                              <InputAdornment position="start" sx={{ color: palette.inkSoft }}>
                                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                                  <rect x="3" y="5" width="18" height="14" rx="2" />
                                  <path d="m3 7 9 6 9-6" />
                                </svg>
                              </InputAdornment>
                            ),
                          },
                        }}
                      />
                    </Box>

                    <Box>
                      <Typography variant="caption" fontWeight={700} color="text.primary" sx={{ display: 'block', mb: 0.65 }}>
                        Password
                      </Typography>
                      <TextField
                        placeholder="Minimum 6 characters"
                        type="password"
                        value={regForm.password}
                        onChange={(e) => setRegForm((p) => ({ ...p, password: e.target.value }))}
                        inputProps={{ minLength: 6 }}
                        required
                        fullWidth
                        slotProps={{
                          input: {
                            startAdornment: (
                              <InputAdornment position="start" sx={{ color: palette.inkSoft }}>
                                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                                  <rect x="5" y="11" width="14" height="10" rx="2" />
                                  <path d="M8 11V7a4 4 0 0 1 8 0v4" />
                                </svg>
                              </InputAdornment>
                            ),
                          },
                        }}
                      />
                    </Box>

                    <Button
                      type="submit"
                      variant="contained"
                      size="large"
                      disabled={regSubmitting}
                      fullWidth
                      sx={{ mt: 0.5, py: 1.5, fontSize: '1rem', fontWeight: 700 }}
                    >
                      {regSubmitting ? 'Creating account...' : 'Create new account'}
                    </Button>
                  </Box>
                </Box>

                <Typography variant="body2" fontWeight={600} color="text.secondary" sx={{ mt: 2.5, textAlign: 'center' }}>
                  Already have an account?{' '}
                  <Link component={RouterLink} to="/login" fontWeight={700} sx={{ color: palette.moss }}>
                    Sign in
                  </Link>
                </Typography>
              </Box>
            )}
          </Box>
        </Box>
      </Box>

      {/* Platform Highlights */}
      <Box
        id="platform"
        sx={{
          py: { xs: 6, md: 8 },
          backgroundColor: palette.surfaceAlt,
          borderBottom: `1px solid ${palette.border}`,
        }}
      >
        <Container maxWidth="xl" sx={{ px: { xs: 2.5, sm: 4, md: 6 } }}>
          <Grid container spacing={4}>
            {TRUST_PILLARS.map((pillar) => (
              <Grid key={pillar.title} size={{ xs: 12, sm: 6, md: 3 }}>
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                  <Box
                    sx={{
                      width: 44,
                      height: 44,
                      borderRadius: 2.25,
                      backgroundColor: palette.surface,
                      border: `1px solid ${palette.border}`,
                      display: 'grid',
                      placeItems: 'center',
                      color: palette.mossDark,
                    }}
                  >
                    {pillar.icon}
                  </Box>
                  <Typography variant="h6" fontWeight={700} sx={{ fontSize: '1.08rem' }}>
                    {pillar.title}
                  </Typography>
                  <Typography variant="body2" color="text.secondary" fontWeight={600} sx={{ fontSize: '0.94rem', lineHeight: 1.65 }}>
                    {pillar.body}
                  </Typography>
                </Box>
              </Grid>
            ))}
          </Grid>
        </Container>
      </Box>

      {/* Role-Based Workspaces */}
      <Box id="roles" sx={{ py: { xs: 8, md: 10 }, backgroundColor: palette.bg }}>
        <Container maxWidth="xl" sx={{ px: { xs: 2.5, sm: 4, md: 6 } }}>
          <Box sx={{ maxWidth: 660, mb: 5 }}>
            <Typography variant="overline" sx={{ color: palette.moss, fontWeight: 700, letterSpacing: '0.08em', fontSize: '0.82rem' }}>
              ROLE-BASED WORKSPACES
            </Typography>
            <Typography variant="h4" sx={{ fontSize: { xs: '1.85rem', md: '2.35rem' }, mt: 0.75 }}>
              Simple, focused tools for every role.
            </Typography>
          </Box>

          <Grid container spacing={3.5}>
            {ROLE_CARDS.map((card) => (
              <Grid key={card.role} size={{ xs: 12, md: 4 }}>
                <Paper sx={{ p: 3.5, height: '100%', display: 'flex', flexDirection: 'column', gap: 2.25 }}>
                  <Box>
                    <Chip
                      label={card.role}
                      sx={{
                        backgroundColor: card.accentBg,
                        color: card.accentColor,
                        border: `1px solid ${card.accentBorder}`,
                        fontWeight: 700,
                      }}
                    />
                    <Typography variant="h6" sx={{ mt: 1.75, fontSize: '1.2rem' }}>
                      {card.badge}
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ mt: 0.9, lineHeight: 1.65, fontSize: '0.95rem' }}>
                      {card.summary}
                    </Typography>
                  </Box>
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.25, pt: 1, borderTop: `1px solid ${palette.border}` }}>
                    {card.items.map((item) => (
                      <Box key={item} sx={{ display: 'flex', gap: 1.25, alignItems: 'flex-start' }}>
                        <Typography variant="body2" sx={{ color: card.accentColor, fontWeight: 700 }}>
                          ✓
                        </Typography>
                        <Typography variant="body2" color="text.primary" sx={{ lineHeight: 1.55, fontSize: '0.93rem' }}>
                          {item}
                        </Typography>
                      </Box>
                    ))}
                  </Box>
                </Paper>
              </Grid>
            ))}
          </Grid>
        </Container>
      </Box>

      {/* FAQ Section */}
      <Box
        id="faq"
        sx={{
          py: { xs: 8, md: 10 },
          backgroundColor: palette.surface,
          borderTop: `1px solid ${palette.border}`,
          borderBottom: `1px solid ${palette.border}`,
        }}
      >
        <Container maxWidth="md" sx={{ px: { xs: 2.5, sm: 4 } }}>
          <Box sx={{ textAlign: 'center', mb: 5 }}>
            <Typography variant="overline" sx={{ color: palette.moss, fontWeight: 700, letterSpacing: '0.08em', fontSize: '0.82rem' }}>
              COMMON QUESTIONS
            </Typography>
            <Typography variant="h4" sx={{ fontSize: { xs: '1.85rem', md: '2.3rem' }, mt: 0.75 }}>
              Frequently asked questions
            </Typography>
          </Box>

          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
            {FAQS.map((faq, idx) => {
              const isOpen = openFaq === idx;
              return (
                <Paper
                  key={faq.q}
                  sx={{
                    overflow: 'hidden',
                    backgroundColor: isOpen ? palette.bg : palette.surface,
                    borderColor: isOpen ? '#C7D6C8' : palette.border,
                  }}
                >
                  <Box
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setOpenFaq(isOpen ? -1 : idx);
                      }
                    }}
                    sx={{
                      px: 3,
                      py: 2.25,
                      cursor: 'pointer',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 2,
                    }}
                  >
                    <Typography variant="subtitle1" fontWeight={700} sx={{ fontSize: '1.02rem' }}>
                      {faq.q}
                    </Typography>
                    <Typography variant="h5" sx={{ color: palette.moss, lineHeight: 1 }}>
                      {isOpen ? '−' : '+'}
                    </Typography>
                  </Box>
                  {isOpen && (
                    <Box sx={{ px: 3, pb: 2.5 }}>
                      <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.7, fontSize: '0.95rem' }}>
                        {faq.a}
                      </Typography>
                    </Box>
                  )}
                </Paper>
              );
            })}
          </Box>
        </Container>
      </Box>

      {/* Footer */}
      <Box
        component="footer"
        sx={{
          py: 4.5,
          backgroundColor: palette.bg,
        }}
      >
        <Container maxWidth="xl" sx={{ px: { xs: 2.5, sm: 4, md: 6 } }}>
          <Box
            sx={{
              display: 'flex',
              flexDirection: { xs: 'column', sm: 'row' },
              justifyContent: 'space-between',
              alignItems: { sm: 'center' },
              gap: 2.5,
            }}
          >
            <Box>
              <Typography variant="subtitle1" fontWeight={700} color="text.primary">
                SunShare — Community Renewable Energy Exchange
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                Community totals reflect coordinator-approved readings only and do not represent legally
                settled electricity trading or grid dispatch.
              </Typography>
            </Box>
            <Box sx={{ display: 'flex', gap: 3 }}>
              <Link component={RouterLink} to="/login" underline="hover" variant="body2" fontWeight={700} color="text.secondary">
                Sign in
              </Link>
              <Link component={RouterLink} to="/register" underline="hover" variant="body2" fontWeight={700} color="text.secondary">
                Register
              </Link>
              <Link component={RouterLink} to="/dashboard" underline="hover" variant="body2" fontWeight={700} color="text.secondary">
                Dashboard
              </Link>
            </Box>
          </Box>
        </Container>
      </Box>
    </Box>
  );
}
