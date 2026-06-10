import React, { Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider } from '@mui/material/styles';
import { CssBaseline, Box, LinearProgress } from '@mui/material';
import { useSelector } from 'react-redux';
import { lightTheme, darkTheme } from '@/theme';
import '@/styles/global.css';

import AppLayout from '@/layouts/AppLayout';
import AuthLayout from '@/layouts/AuthLayout';
import LandingLayout from '@/layouts/LandingLayout';
import ProtectedRoute from '@/components/common/ProtectedRoute';
import { publicRoutes, authRoutes, appRoutes } from '@/routes';

const NotFoundPage = React.lazy(() => import('@/pages/NotFoundPage'));

// Ultra-fast inline progress bar — renders in <1ms, no full-screen flash
const PageLoader = () => (
  <Box sx={{ position: 'fixed', top: 0, left: 0, right: 0, zIndex: 9999 }}>
    <LinearProgress
      sx={{
        height: 2,
        background: 'transparent',
        '& .MuiLinearProgress-bar': {
          background: 'linear-gradient(90deg, #6366F1, #06B6D4)',
          transition: 'none',
        },
      }}
    />
  </Box>
);

// Routes stay lazy-loaded to keep first screen light and avoid scroll/input lag.
function App() {
  const { mode } = useSelector((s) => s.theme);
  const theme = mode === 'dark' ? darkTheme : lightTheme;


  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <BrowserRouter>
        <Suspense fallback={<PageLoader />}>
          <Routes>
            {publicRoutes.map((route) => (
              <Route
                key={route.path}
                path={route.path}
                element={<LandingLayout>{route.element}</LandingLayout>}
              />
            ))}
            {authRoutes.map((route) => (
              <Route
                key={route.path}
                path={route.path}
                element={<AuthLayout>{route.element}</AuthLayout>}
              />
            ))}
            <Route
              path="/app"
              element={
                <ProtectedRoute>
                  <AppLayout />
                </ProtectedRoute>
              }
            >
              {appRoutes.map((route) => (
                <Route
                  key={route.path}
                  path={route.path}
                  element={
                    route.allowedRoles ? (
                      <ProtectedRoute allowedRoles={route.allowedRoles}>
                        {route.element}
                      </ProtectedRoute>
                    ) : (
                      route.element
                    )
                  }
                />
              ))}
              <Route index element={<Navigate to="dashboard" replace />} />
            </Route>
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </ThemeProvider>
  );
}

export default App;
