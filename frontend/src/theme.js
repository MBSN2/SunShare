import { createTheme } from '@mui/material/styles';

export const palette = {
  bg: '#F6F4EE',          // warm oatmeal linen
  surface: '#FCFBF8',     // soft chalk paper
  surfaceAlt: '#EFECE4',  // warm stone wash
  border: '#E0DBD0',      // muted sand border
  ink: '#262C27',         // deep forest charcoal
  inkMuted: '#5D645E',    // weathered slate
  inkSoft: '#838A82',
  moss: '#4D6B53',        // primary natural moss green
  mossDark: '#3A533F',
  mossSoft: '#EBF0EB',
  ochre: '#A87648',       // muted terracotta / warm sun earth
  ochreSoft: '#F6EFE6',
  slateBlue: '#566F7A',   // muted river slate
  slateSoft: '#EAEFF1',
  clay: '#9A524A',        // muted brick clay for errors/rejections
  claySoft: '#F5EAE8',
};

const theme = createTheme({
  palette: {
    mode: 'light',
    primary: {
      main: palette.moss,
      dark: palette.mossDark,
      light: '#6D8A73',
      contrastText: '#FCFBF8',
    },
    secondary: {
      main: palette.ochre,
      light: '#C2956B',
      dark: '#865B34',
      contrastText: '#FCFBF8',
    },
    error: {
      main: palette.clay,
    },
    warning: {
      main: palette.ochre,
    },
    info: {
      main: palette.slateBlue,
    },
    success: {
      main: palette.moss,
    },
    background: {
      default: palette.bg,
      paper: palette.surface,
    },
    text: {
      primary: palette.ink,
      secondary: palette.inkMuted,
    },
    divider: palette.border,
  },
  shape: {
    borderRadius: 10,
  },
  typography: {
    fontFamily: "'Inter', 'Segoe UI', system-ui, -apple-system, sans-serif",
    fontWeightRegular: 600,
    fontWeightMedium: 600,
    fontWeightBold: 700,
    h4: {
      fontWeight: 800,
      fontSize: '1.8rem',
      letterSpacing: '-0.025em',
      color: palette.ink,
    },
    h5: {
      fontWeight: 700,
      letterSpacing: '-0.015em',
      color: palette.ink,
    },
    h6: {
      fontWeight: 700,
      letterSpacing: '-0.01em',
      color: palette.ink,
    },
    subtitle1: {
      fontWeight: 600,
    },
    subtitle2: {
      fontWeight: 600,
      color: palette.inkMuted,
    },
    body1: {
      fontWeight: 600,
    },
    body2: {
      fontWeight: 600,
    },
    caption: {
      fontWeight: 600,
    },
    button: {
      textTransform: 'none',
      fontWeight: 700,
    },
  },
  components: {
    MuiPaper: {
      defaultProps: {
        elevation: 0,
      },
      styleOverrides: {
        root: {
          backgroundImage: 'none',
          borderRadius: 12,
          border: `1px solid ${palette.border}`,
        },
      },
    },
    MuiCard: {
      defaultProps: {
        elevation: 0,
      },
      styleOverrides: {
        root: {
          borderRadius: 12,
          border: `1px solid ${palette.border}`,
          backgroundColor: palette.surface,
        },
      },
    },
    MuiButton: {
      styleOverrides: {
        root: {
          borderRadius: 9,
          boxShadow: 'none',
          '&:hover': {
            boxShadow: 'none',
          },
        },
      },
    },
    MuiTableCell: {
      styleOverrides: {
        head: {
          backgroundColor: palette.surfaceAlt,
          color: palette.inkMuted,
          fontWeight: 600,
          fontSize: '0.78rem',
          letterSpacing: '0.03em',
          textTransform: 'uppercase',
          borderBottom: `1px solid ${palette.border}`,
        },
        body: {
          borderBottom: `1px solid ${palette.border}`,
          fontVariantNumeric: 'tabular-nums',
        },
      },
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          backgroundColor: '#FFFFFF',
          fontWeight: 600,
          '& input::placeholder': {
            fontWeight: 600,
            opacity: 0.72,
          },
          '& fieldset': {
            borderColor: palette.border,
          },
          '&:hover fieldset': {
            borderColor: '#BFB8AA',
          },
        },
      },
    },
  },
});

export default theme;
