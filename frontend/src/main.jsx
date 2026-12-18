import { CssBaseline, ThemeProvider } from '@mui/material';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
<<<<<<< HEAD
import App from './App.jsx';
=======
import { BrowserRouter } from 'react-router';
import App from './App.jsx';
import { AuthProvider } from './auth/AuthContext.jsx';
>>>>>>> e5f0113f83cb7e0136cc46bd59bcbb640e79f9e7
import './index.css';
import theme from './theme.js';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ThemeProvider theme={theme}>
      <CssBaseline />
<<<<<<< HEAD
      <App />
    </ThemeProvider>
  </StrictMode>
=======
      <BrowserRouter>
        <AuthProvider>
          <App />
        </AuthProvider>
      </BrowserRouter>
    </ThemeProvider>
  </StrictMode>,
>>>>>>> e5f0113f83cb7e0136cc46bd59bcbb640e79f9e7
);
