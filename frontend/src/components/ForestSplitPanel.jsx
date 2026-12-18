import { Box, Typography } from '@mui/material';
import { Link as RouterLink } from 'react-router';

export default function ForestSplitPanel({
  showTopBrand = true,
  eyebrow = 'COOPERATIVE SOLAR LEDGER',
  titleStart = 'Clean energy tracking belongs to ',
  titleAccent = 'every neighborhood.',
  description = 'Track solar generation, verify meter photographs and utility bills, and build transparent community insights shaped by human review.',
  footerTitle = 'Transparent community ledger',
  footerSubtitle = 'SDG 7 alignment · Approved-only indicators',
}) {
  return (
    <Box
      sx={{
        position: 'relative',
        overflow: 'hidden',
        height: '100%',
        minHeight: { xs: 360, md: '100%' },
        background: 'linear-gradient(155deg, #243C2D 0%, #192B20 55%, #121F17 100%)',
        color: '#FCFBF8',
        p: { xs: 3.5, sm: 5, md: 6, lg: 7 },
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
      }}
    >
      {/* Concentric Solar Orbital Rings */}
      <Box
        aria-hidden="true"
        sx={{
          position: 'absolute',
          right: { xs: -140, md: -120 },
          bottom: { xs: -160, md: -140 },
          width: { xs: 420, md: 560 },
          height: { xs: 420, md: 560 },
          pointerEvents: 'none',
        }}
      >
        {[1, 0.76, 0.54, 0.34].map((scale, idx) => (
          <Box
            key={scale}
            sx={{
              position: 'absolute',
              inset: `${((1 - scale) * 50).toFixed(1)}%`,
              borderRadius: '50%',
              border: '1px solid rgba(221, 229, 191, 0.14)',
              background:
                idx === 1
                  ? 'radial-gradient(circle at 40% 40%, rgba(111, 148, 120, 0.12), transparent 70%)'
                  : 'transparent',
            }}
          />
        ))}
      </Box>

      {/* Top Brand */}
      {showTopBrand ? (
        <Box
          component={RouterLink}
          to="/"
          sx={{
            position: 'relative',
            zIndex: 1,
            display: 'inline-flex',
            alignItems: 'center',
            gap: 1.5,
            textDecoration: 'none',
            color: '#FCFBF8',
            alignSelf: 'flex-start',
          }}
        >
          <Box
            sx={{
              width: 38,
              height: 38,
              borderRadius: '10px',
              backgroundColor: 'rgba(143, 184, 152, 0.18)',
              border: '1px solid rgba(221, 229, 191, 0.28)',
              display: 'grid',
              placeItems: 'center',
              color: '#DDE5BF',
            }}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <circle cx="12" cy="12" r="4" />
              <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
            </svg>
          </Box>
          <Typography sx={{ fontSize: '1.15rem', fontWeight: 800, letterSpacing: '-0.015em' }}>
            SunShare
          </Typography>
        </Box>
      ) : (
        <Box />
      )}

      {/* Main Editorial Copy */}
      <Box sx={{ position: 'relative', zIndex: 1, my: { xs: 4, md: 6 }, maxWidth: 520 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 2 }}>
          <Box sx={{ width: 22, height: 2, backgroundColor: '#C9D6A3', borderRadius: 1 }} />
          <Typography
            variant="caption"
            sx={{
              color: '#DDE5CF',
              fontWeight: 700,
              letterSpacing: '0.11em',
              fontSize: '0.78rem',
            }}
          >
            {eyebrow}
          </Typography>
        </Box>

        <Typography
          variant="h1"
          sx={{
            fontSize: { xs: '2.25rem', sm: '2.85rem', lg: '3.45rem' },
            fontWeight: 800,
            lineHeight: 1.07,
            letterSpacing: '-0.03em',
            color: '#FCFBF8',
          }}
        >
          {titleStart}
          <Box component="span" sx={{ color: '#DDE5B0' }}>
            {titleAccent}
          </Box>
        </Typography>

        <Typography
          variant="body1"
          sx={{
            mt: 2.5,
            fontSize: { xs: '1.02rem', md: '1.1rem' },
            fontWeight: 600,
            lineHeight: 1.65,
            color: 'rgba(246, 244, 238, 0.92)',
            maxWidth: 460,
          }}
        >
          {description}
        </Typography>
      </Box>

      {/* Bottom Alignment Footer */}
      <Box sx={{ position: 'relative', zIndex: 1 }}>
        <Typography variant="body2" fontWeight={700} sx={{ color: '#FCFBF8' }}>
          {footerTitle}
        </Typography>
        <Typography variant="caption" fontWeight={600} sx={{ color: 'rgba(246, 244, 238, 0.84)' }}>
          {footerSubtitle}
        </Typography>
      </Box>
    </Box>
  );
}
