import { createTheme, alpha } from '@mui/material/styles';

const baseTypography = {
  fontFamily: "'Outfit', sans-serif",
  h1: { fontFamily: "'Fraunces', serif", fontWeight: 700 },
  h2: { fontFamily: "'Fraunces', serif", fontWeight: 700 },
  h3: { fontFamily: "'Outfit', sans-serif", fontWeight: 700 },
  h4: { fontFamily: "'Outfit', sans-serif", fontWeight: 700 },
  h5: { fontFamily: "'Outfit', sans-serif", fontWeight: 600 },
  h6: { fontFamily: "'Outfit', sans-serif", fontWeight: 600 },
  subtitle1: { fontFamily: "'Outfit', sans-serif", fontWeight: 500 },
  subtitle2: { fontFamily: "'Outfit', sans-serif", fontWeight: 500 },
  body1: { fontFamily: "'Outfit', sans-serif" },
  body2: { fontFamily: "'Outfit', sans-serif" },
  button: { fontFamily: "'Outfit', sans-serif", fontWeight: 600, textTransform: 'none', letterSpacing: '0.01em' },
  overline: { fontFamily: "'JetBrains Mono', monospace", fontWeight: 500, letterSpacing: '0.1em' },
  caption: { fontFamily: "'Outfit', sans-serif" },
};

export const lightTheme = createTheme({
  palette: {
    mode: 'light',
    primary: {
      main: '#6366F1',
      light: '#818CF8',
      dark: '#4F46E5',
      contrastText: '#FFFFFF',
    },
    secondary: {
      main: '#06B6D4',
      light: '#22D3EE',
      dark: '#0891B2',
      contrastText: '#FFFFFF',
    },
    success: {
      main: '#10B981',
      light: '#34D399',
      dark: '#059669',
    },
    warning: {
      main: '#F59E0B',
      light: '#FCD34D',
      dark: '#D97706',
    },
    error: {
      main: '#EF4444',
      light: '#F87171',
      dark: '#DC2626',
    },
    background: {
      default: '#F8FAFC',
      paper: '#FFFFFF',
    },
    text: {
      primary: '#0F172A',
      secondary: '#475569',
      disabled: '#94A3B8',
    },
    divider: 'rgba(15, 23, 42, 0.08)',
  },
  typography: baseTypography,
  shape: { borderRadius: 12 },
  shadows: [
    'none',
    '0px 1px 2px rgba(15,23,42,0.06)',
    '0px 2px 4px rgba(15,23,42,0.06)',
    '0px 4px 8px rgba(15,23,42,0.06)',
    '0px 6px 12px rgba(15,23,42,0.08)',
    '0px 8px 16px rgba(15,23,42,0.08)',
    '0px 10px 20px rgba(15,23,42,0.08)',
    '0px 12px 24px rgba(15,23,42,0.10)',
    '0px 14px 28px rgba(15,23,42,0.10)',
    '0px 16px 32px rgba(15,23,42,0.10)',
    '0px 18px 36px rgba(15,23,42,0.12)',
    '0px 20px 40px rgba(15,23,42,0.12)',
    '0px 22px 44px rgba(15,23,42,0.12)',
    '0px 24px 48px rgba(15,23,42,0.14)',
    '0px 26px 52px rgba(15,23,42,0.14)',
    '0px 28px 56px rgba(15,23,42,0.14)',
    '0px 30px 60px rgba(15,23,42,0.16)',
    '0px 32px 64px rgba(15,23,42,0.16)',
    '0px 34px 68px rgba(15,23,42,0.16)',
    '0px 36px 72px rgba(15,23,42,0.18)',
    '0px 38px 76px rgba(15,23,42,0.18)',
    '0px 40px 80px rgba(15,23,42,0.18)',
    '0px 42px 84px rgba(15,23,42,0.20)',
    '0px 44px 88px rgba(15,23,42,0.20)',
    '0px 48px 96px rgba(15,23,42,0.22)',
  ],
  components: {
    MuiButton: {
      styleOverrides: {
        root: {
          borderRadius: 10,
          padding: '10px 20px',
          transition: 'all 0.2s ease',
          '&:hover': { transform: 'translateY(-1px)' },
        },
        containedPrimary: {
          background: 'linear-gradient(135deg, #6366F1 0%, #8B5CF6 100%)',
          boxShadow: '0 4px 14px rgba(99, 102, 241, 0.35)',
          '&:hover': { boxShadow: '0 6px 20px rgba(99, 102, 241, 0.45)' },
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          borderRadius: 16,
          border: '1px solid rgba(15, 23, 42, 0.06)',
          boxShadow: '0 4px 16px rgba(15, 23, 42, 0.06)',
        },
      },
    },
    MuiChip: {
      styleOverrides: { root: { fontFamily: "'Outfit', sans-serif", fontWeight: 500 } },
    },
    MuiTableCell: {
      styleOverrides: { root: { fontFamily: "'Outfit', sans-serif" } },
    },
    MuiTextField: {
      styleOverrides: {
        root: {
          '& .MuiOutlinedInput-root': {
            borderRadius: 10,
            transition: 'all 0.2s ease',
          },
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: { backgroundImage: 'none' },
      },
    },
  },
});

export const darkTheme = createTheme({
  palette: {
    mode: 'dark',
    primary: {
      main: '#818CF8',
      light: '#A5B4FC',
      dark: '#6366F1',
      contrastText: '#FFFFFF',
    },
    secondary: {
      main: '#22D3EE',
      light: '#67E8F9',
      dark: '#06B6D4',
      contrastText: '#000000',
    },
    success: {
      main: '#34D399',
      light: '#6EE7B7',
      dark: '#10B981',
    },
    warning: {
      main: '#FCD34D',
      light: '#FDE68A',
      dark: '#F59E0B',
    },
    error: {
      main: '#F87171',
      light: '#FCA5A5',
      dark: '#EF4444',
    },
    background: {
      default: '#0A0F1E',
      paper: '#111827',
    },
    text: {
      primary: '#F1F5F9',
      secondary: '#94A3B8',
      disabled: '#475569',
    },
    divider: 'rgba(241, 245, 249, 0.06)',
  },
  typography: baseTypography,
  shape: { borderRadius: 12 },
  shadows: [
    'none',
    '0px 1px 2px rgba(0,0,0,0.3)',
    '0px 2px 4px rgba(0,0,0,0.3)',
    '0px 4px 8px rgba(0,0,0,0.3)',
    '0px 6px 12px rgba(0,0,0,0.35)',
    '0px 8px 16px rgba(0,0,0,0.35)',
    '0px 10px 20px rgba(0,0,0,0.35)',
    '0px 12px 24px rgba(0,0,0,0.4)',
    '0px 14px 28px rgba(0,0,0,0.4)',
    '0px 16px 32px rgba(0,0,0,0.4)',
    '0px 18px 36px rgba(0,0,0,0.45)',
    '0px 20px 40px rgba(0,0,0,0.45)',
    '0px 22px 44px rgba(0,0,0,0.45)',
    '0px 24px 48px rgba(0,0,0,0.5)',
    '0px 26px 52px rgba(0,0,0,0.5)',
    '0px 28px 56px rgba(0,0,0,0.5)',
    '0px 30px 60px rgba(0,0,0,0.55)',
    '0px 32px 64px rgba(0,0,0,0.55)',
    '0px 34px 68px rgba(0,0,0,0.55)',
    '0px 36px 72px rgba(0,0,0,0.6)',
    '0px 38px 76px rgba(0,0,0,0.6)',
    '0px 40px 80px rgba(0,0,0,0.6)',
    '0px 42px 84px rgba(0,0,0,0.65)',
    '0px 44px 88px rgba(0,0,0,0.65)',
    '0px 48px 96px rgba(0,0,0,0.7)',
  ],
  components: {
    MuiButton: {
      styleOverrides: {
        root: {
          borderRadius: 10,
          padding: '10px 20px',
          transition: 'all 0.2s ease',
          '&:hover': { transform: 'translateY(-1px)' },
        },
        containedPrimary: {
          background: 'linear-gradient(135deg, #6366F1 0%, #8B5CF6 100%)',
          boxShadow: '0 4px 14px rgba(99, 102, 241, 0.4)',
          '&:hover': { boxShadow: '0 6px 20px rgba(99, 102, 241, 0.5)' },
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          borderRadius: 16,
          border: '1px solid rgba(241, 245, 249, 0.06)',
          background: '#111827',
        },
      },
    },
    MuiChip: {
      styleOverrides: { root: { fontFamily: "'Outfit', sans-serif", fontWeight: 500 } },
    },
    MuiTableCell: {
      styleOverrides: { root: { fontFamily: "'Outfit', sans-serif" } },
    },
    MuiTextField: {
      styleOverrides: {
        root: {
          '& .MuiOutlinedInput-root': { borderRadius: 10 },
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: {
          backgroundImage: 'none',
          backgroundColor: '#111827',
        },
      },
    },
    MuiDrawer: {
      styleOverrides: {
        paper: { backgroundColor: '#0D1117' },
      },
    },
  },
});
