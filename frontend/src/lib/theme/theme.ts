import { createTheme } from '@mui/material/styles';

export const theme = createTheme({
    palette: {
        mode: 'light',
        primary: { main: '#1f2937' },
        secondary: { main: '#b45309' },
        background: { default: '#f5f5f4' },
    },
    typography: {
        fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
    },
    shape: { borderRadius: 8 },
});