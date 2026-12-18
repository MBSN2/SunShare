import { createTheme } from '@mui/material/styles';

<<<<<<< HEAD
=======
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

>>>>>>> e5f0113f83cb7e0136cc46bd59bcbb640e79f9e7
const theme = createTheme({
  palette: {
    mode: 'light',
    primary: {
<<<<<<< HEAD
      main: '#0f766e',
      light: '#14b8a6',
      dark: '#115e59',
      contrastText: '#ffffff',
    },
    secondary: {
      main: '#d97706',
      light: '#f59e0b',
      dark: '#b45309',
      contrastText: '#ffffff',
    },
    background: {
      default: '#f5f8f7',
      paper: '#ffffff',
    },
    success: {
      main: '#15803d',
    },
    warning: {
      main: '#d97706',
    },
    error: {
      main: '#dc2626',
    },
=======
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
>>>>>>> e5f0113f83cb7e0136cc46bd59bcbb640e79f9e7
  },
  shape: {
    borderRadius: 10,
  },
  typography: {
<<<<<<< HEAD
    fontFamily: "'Inter', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
    h4: { fontWeight: 700, letterSpacing: '-0.02em' },
    h5: { fontWeight: 700, letterSpacing: '-0.01em' },
    h6: { fontWeight: 700 },
  },
  components: {
    MuiButton: {
      styleOverrides: {
        root: {
          textTransform: 'none',
          fontWeight: 600,
          borderRadius: 8,
        },
      },
    },
=======
    fontFamily: "'Inter', 'Segoe UI', system-ui, -apple-system, sans-serif",
    h4: {
      fontWeight: 650,
      letterSpacing: '-0.02em',
      color: palette.ink,
    },
    h5: {
      fontWeight: 650,
      letterSpacing: '-0.015em',
      color: palette.ink,
    },
    h6: {
      fontWeight: 600,
      letterSpacing: '-0.01em',
      color: palette.ink,
    },
    subtitle2: {
      fontWeight: 600,
      color: palette.inkMuted,
    },
    button: {
      textTransform: 'none',
      fontWeight: 550,
    },
  },
  components: {
>>>>>>> e5f0113f83cb7e0136cc46bd59bcbb640e79f9e7
    MuiPaper: {
      defaultProps: {
        elevation: 0,
      },
<<<<<<< HEAD
=======
      styleOverrides: {
        root: {
          backgroundImage: 'none',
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
          border: `1px solid ${palette.border}`,
          backgroundColor: palette.surface,
        },
      },
    },
    MuiButton: {
      styleOverrides: {
        root: {
          borderRadius: 8,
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
          '& fieldset': {
            borderColor: palette.border,
          },
          '&:hover fieldset': {
            borderColor: '#BFB8AA',
          },
        },
      },
>>>>>>> e5f0113f83cb7e0136cc46bd59bcbb640e79f9e7
    },
  },
});

export default theme;
