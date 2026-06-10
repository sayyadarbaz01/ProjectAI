import { useState, useEffect } from 'react';
import {
  Box, Button, TextField, Typography, Link,
  Alert, CircularProgress, InputAdornment, IconButton, Divider,
} from '@mui/material';
import { useTheme } from '@mui/material/styles';
import { useForm } from 'react-hook-form';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate, useLocation, Link as RouterLink } from 'react-router-dom';
import { loginUser, clearError } from '@/redux/slices/authSlice';
import VisibilityIcon    from '@mui/icons-material/Visibility';
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff';
import LockOutlinedIcon  from '@mui/icons-material/LockOutlined';

const LoginPage = () => {
  const theme  = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();

  const { loading, error, isAuthenticated } = useSelector(s => s.auth);
  const [showPass, setShowPass] = useState(false);

  // Where to redirect after login (default: dashboard)
  const from = location.state?.from?.pathname || '/app/dashboard';

  // If already authenticated redirect immediately
  useEffect(() => {
    if (isAuthenticated) navigate(from, { replace: true });
  }, [isAuthenticated, navigate, from]);

  // Clear any stale error when page mounts
  useEffect(() => {
    dispatch(clearError());
  }, [dispatch]);

  const { register, handleSubmit, formState: { errors } } = useForm({
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = async (data) => {
    const res = await dispatch(loginUser({ email: data.email, password: data.password }));
    if (res.meta.requestStatus === 'fulfilled') {
      navigate(from, { replace: true });
    }
  };

  return (
    <Box sx={{
      background: isDark ? 'rgba(17,24,39,0.85)' : 'rgba(255,255,255,0.92)',
      backdropFilter: 'blur(20px)',
      borderRadius: 4,
      border: `1px solid ${isDark ? 'rgba(241,245,249,0.08)' : 'rgba(15,23,42,0.08)'}`,
      p: { xs: 3, sm: 4 },
      animation: 'fadeInUp 0.45s ease forwards',
      width: '100%',
    }}>

      {/* Header */}
      <Box sx={{ textAlign: 'center', mb: 3.5 }}>
        <Box sx={{
          width: 52, height: 52, borderRadius: 2.5,
          background: 'linear-gradient(135deg, #6366F1, #8B5CF6)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          mx: 'auto', mb: 2,
          boxShadow: '0 8px 24px rgba(99,102,241,0.35)',
        }}>
          <LockOutlinedIcon sx={{ color: '#fff', fontSize: 26 }} />
        </Box>
        <Typography variant="h4" sx={{ fontWeight: 800, mb: 0.5, fontFamily: "'Fraunces', serif" }}>
          Welcome back
        </Typography>
        <Typography sx={{ color: 'text.secondary', fontSize: 14 }}>
          Login to your TaxFlow AI account
        </Typography>
      </Box>

      {/* Success message after signup redirect */}
      {location.state?.message && (
        <Alert severity="success" sx={{ mb: 2.5, borderRadius: 2 }}>
          {location.state.message}
        </Alert>
      )}

      {/* Error alert — shows backend message including "Please sign up first" */}
      {error && (
        <Alert severity="error" sx={{ mb: 2.5, borderRadius: 2 }} onClose={() => dispatch(clearError())}>
          {error}
          {/* If error says "sign up first", show signup link */}
          {(error.toLowerCase().includes('sign up') || error.toLowerCase().includes('no account')) && (
            <Box sx={{ mt: 0.75 }}>
              <Link component={RouterLink} to="/signup"
                sx={{ color: 'error.main', fontWeight: 700, textDecoration: 'underline', fontSize: 13 }}>
                Create an account →
              </Link>
            </Box>
          )}
        </Alert>
      )}

      {/* Form */}
      <Box component="form" onSubmit={handleSubmit(onSubmit)} sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
        <TextField
          label="Email Address"
          type="email"
          fullWidth
          autoComplete="email"
          {...register('email', {
            required: 'Email is required',
            pattern: { value: /^\S+@\S+\.\S+$/, message: 'Enter a valid email address' },
          })}
          error={!!errors.email}
          helperText={errors.email?.message}
        />

        <TextField
          label="Password"
          type={showPass ? 'text' : 'password'}
          fullWidth
          autoComplete="current-password"
          {...register('password', {
            required: 'Password is required',
            minLength: { value: 6, message: 'Password must be at least 6 characters' },
          })}
          error={!!errors.password}
          helperText={errors.password?.message}
          InputProps={{
            endAdornment: (
              <InputAdornment position="end">
                <IconButton size="small" onClick={() => setShowPass(p => !p)} edge="end">
                  {showPass ? <VisibilityOffIcon fontSize="small" /> : <VisibilityIcon fontSize="small" />}
                </IconButton>
              </InputAdornment>
            ),
          }}
        />

        <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: -1 }}>
          <Link component={RouterLink} to="/forgot-password"
            sx={{ fontSize: 13, color: '#6366F1', textDecoration: 'none', '&:hover': { textDecoration: 'underline' } }}>
            Forgot password?
          </Link>
        </Box>

        <Button
          type="submit"
          variant="contained"
          fullWidth
          size="large"
          disabled={loading}
          sx={{ py: 1.5, fontSize: 15, fontWeight: 700, borderRadius: 2 }}
        >
          {loading
            ? <><CircularProgress size={18} sx={{ color: '#fff', mr: 1 }} /> Logging in…</>
            : 'Login'
          }
        </Button>
      </Box>

      {/* Divider */}
      <Divider sx={{ my: 2.5 }}>
        <Typography sx={{ fontSize: 12, color: 'text.disabled', px: 1 }}>Don’t have an account?</Typography>
      </Divider>

      {/* Sign Up link */}
      <Button
        component={RouterLink}
        to="/signup"
        variant="outlined"
        fullWidth
        size="large"
        sx={{
          py: 1.5, fontSize: 14, fontWeight: 600, borderRadius: 2,
          borderColor: 'rgba(99,102,241,0.35)',
          color: '#6366F1',
          '&:hover': { borderColor: '#6366F1', background: 'rgba(99,102,241,0.05)' },
        }}
      >
        Create an account — Sign Up Free
      </Button>

      <Typography sx={{ textAlign: 'center', mt: 2.5, fontSize: 13, color: 'text.disabled' }}>
        By logging in, you agree to our{' '}
        <Link href="#" sx={{ color: 'text.disabled', textDecoration: 'underline' }}>Terms of Service</Link>
        {' '}and{' '}
        <Link href="#" sx={{ color: 'text.disabled', textDecoration: 'underline' }}>Privacy Policy</Link>
      </Typography>
    </Box>
  );
};

export default LoginPage;
