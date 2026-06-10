import { useState, useEffect } from 'react';
import {
  Box, Button, TextField, Typography, Link,
  Alert, CircularProgress, InputAdornment, IconButton,
  Grid, LinearProgress, Tooltip,
} from '@mui/material';
import { useTheme } from '@mui/material/styles';
import { useForm } from 'react-hook-form';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate, Link as RouterLink } from 'react-router-dom';
import { signupUser, clearError, clearSignupFlag } from '@/redux/slices/authSlice';
import VisibilityIcon       from '@mui/icons-material/Visibility';
import VisibilityOffIcon    from '@mui/icons-material/VisibilityOff';
import PersonAddOutlinedIcon from '@mui/icons-material/PersonAddOutlined';
import CheckCircleIcon       from '@mui/icons-material/CheckCircle';

// ─── Password strength meter ───────────────────────────────────────────────────
const getStrength = (pw) => {
  if (!pw) return { score: 0, label: '', color: 'transparent' };
  let score = 0;
  if (pw.length >= 8)          score++;
  if (/[A-Z]/.test(pw))        score++;
  if (/[0-9]/.test(pw))        score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;
  const map = [
    { label: '',         color: 'transparent' },
    { label: 'Weak',     color: '#EF4444'     },
    { label: 'Fair',     color: '#F59E0B'     },
    { label: 'Good',     color: '#06B6D4'     },
    { label: 'Strong',   color: '#10B981'     },
  ];
  return { score, ...map[score] };
};

const SignupPage = () => {
  const theme  = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const { loading, error, signupSuccess, isAuthenticated } = useSelector(s => s.auth);
  const [showPass,    setShowPass]    = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [pwValue,     setPwValue]     = useState('');

  // If already authenticated go to dashboard
  useEffect(() => {
    if (isAuthenticated) navigate('/app/dashboard', { replace: true });
  }, [isAuthenticated, navigate]);

  // After successful signup → redirect to login
  useEffect(() => {
    if (signupSuccess) {
      dispatch(clearSignupFlag());
      navigate('/login', {
        state: { message: 'Account created! Please login with your new credentials.' },
        replace: true,
      });
    }
  }, [signupSuccess, dispatch, navigate]);

  // Clear error on mount
  useEffect(() => { dispatch(clearError()); }, [dispatch]);

  const { register, handleSubmit, watch, formState: { errors } } = useForm();
  const password = watch('password', '');

  const strength = getStrength(pwValue);

  const onSubmit = async (data) => {
    if (data.password !== data.confirmPassword) return;
    await dispatch(signupUser({
      name:     data.name,
      email:    data.email,
      password: data.password,
      phone:    data.phone    || '',
      company:  data.company  || '',
    }));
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
      <Box sx={{ textAlign: 'center', mb: 3 }}>
        <Box sx={{
          width: 52, height: 52, borderRadius: 2.5,
          background: 'linear-gradient(135deg, #06B6D4, #6366F1)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          mx: 'auto', mb: 2,
          boxShadow: '0 8px 24px rgba(6,182,212,0.35)',
        }}>
          <PersonAddOutlinedIcon sx={{ color: '#fff', fontSize: 26 }} />
        </Box>
        <Typography variant="h4" sx={{ fontWeight: 800, mb: 0.5, fontFamily: "'Fraunces', serif" }}>
          Create Account
        </Typography>
        <Typography sx={{ color: 'text.secondary', fontSize: 14 }}>
          Join TaxFlow AI — free to get started
        </Typography>
      </Box>

      {/* Error */}
      {error && (
        <Alert severity="error" sx={{ mb: 2.5, borderRadius: 2 }} onClose={() => dispatch(clearError())}>
          {error}
          {(error.toLowerCase().includes('already registered') || error.toLowerCase().includes('already')) && (
            <Box sx={{ mt: 0.75 }}>
              <Link component={RouterLink} to="/login"
                sx={{ color: 'error.main', fontWeight: 700, textDecoration: 'underline', fontSize: 13 }}>
                Login instead →
              </Link>
            </Box>
          )}
        </Alert>
      )}

      {/* Form */}
      <Box component="form" onSubmit={handleSubmit(onSubmit)} sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>

        <Grid container spacing={2}>
          <Grid item xs={12} sm={6}>
            <TextField
              label="Full Name *"
              fullWidth
              autoComplete="name"
              {...register('name', {
                required: 'Full name is required',
                minLength: { value: 2, message: 'At least 2 characters' },
              })}
              error={!!errors.name}
              helperText={errors.name?.message}
            />
          </Grid>
          <Grid item xs={12} sm={6}>
            <TextField
              label="Company / Firm"
              fullWidth
              autoComplete="organization"
              {...register('company')}
              error={!!errors.company}
              helperText={errors.company?.message || 'Optional'}
            />
          </Grid>
        </Grid>

        <TextField
          label="Email Address *"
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
          label="Phone Number"
          fullWidth
          autoComplete="tel"
          {...register('phone', {
            pattern: { value: /^[+\d\s\-()]{7,15}$/, message: 'Enter a valid phone number' },
          })}
          error={!!errors.phone}
          helperText={errors.phone?.message || 'Optional'}
        />

        {/* Password */}
        <Box>
          <TextField
            label="Password *"
            type={showPass ? 'text' : 'password'}
            fullWidth
            autoComplete="new-password"
            {...register('password', {
              required: 'Password is required',
              minLength: { value: 6, message: 'Password must be at least 6 characters' },
              onChange:  (e) => setPwValue(e.target.value),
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
          {/* Strength bar */}
          {pwValue && (
            <Box sx={{ mt: 0.75, display: 'flex', alignItems: 'center', gap: 1.5 }}>
              <LinearProgress
                variant="determinate"
                value={(strength.score / 4) * 100}
                sx={{
                  flex: 1, height: 4, borderRadius: 2,
                  bgcolor: isDark ? 'rgba(241,245,249,0.08)' : 'rgba(15,23,42,0.08)',
                  '& .MuiLinearProgress-bar': { bgcolor: strength.color, borderRadius: 2, transition: 'all 0.3s ease' },
                }}
              />
              <Typography sx={{ fontSize: 11, fontWeight: 700, color: strength.color, minWidth: 44 }}>
                {strength.label}
              </Typography>
            </Box>
          )}
        </Box>

        <TextField
          label="Confirm Password *"
          type={showConfirm ? 'text' : 'password'}
          fullWidth
          autoComplete="new-password"
          {...register('confirmPassword', {
            required: 'Please confirm your password',
            validate: val => val === password || 'Passwords do not match',
          })}
          error={!!errors.confirmPassword}
          helperText={errors.confirmPassword?.message}
          InputProps={{
            endAdornment: (
              <InputAdornment position="end">
                <IconButton size="small" onClick={() => setShowConfirm(p => !p)} edge="end">
                  {showConfirm ? <VisibilityOffIcon fontSize="small" /> : <VisibilityIcon fontSize="small" />}
                </IconButton>
              </InputAdornment>
            ),
          }}
        />

        {/* What you get */}
        <Box sx={{ py: 1.5, px: 2, borderRadius: 2, bgcolor: isDark ? 'rgba(99,102,241,0.06)' : 'rgba(99,102,241,0.04)', border: '1px solid rgba(99,102,241,0.15)' }}>
          {['Real-time GST & ITR management', 'Client CRM & invoice tracking', 'WhatsApp & email reminders'].map(item => (
            <Box key={item} sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5, '&:last-child': { mb: 0 } }}>
              <CheckCircleIcon sx={{ fontSize: 14, color: '#6366F1', flexShrink: 0 }} />
              <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>{item}</Typography>
            </Box>
          ))}
        </Box>

        <Button
          type="submit"
          variant="contained"
          fullWidth
          size="large"
          disabled={loading}
          sx={{ py: 1.5, fontSize: 15, fontWeight: 700, borderRadius: 2, mt: 0.5 }}
        >
          {loading
            ? <><CircularProgress size={18} sx={{ color: '#fff', mr: 1 }} /> Creating Account…</>
            : 'Create Account'
          }
        </Button>
      </Box>

      {/* Login link */}
      <Typography sx={{ textAlign: 'center', mt: 3, fontSize: 14, color: 'text.secondary' }}>
        Already have an account?{' '}
        <Link
          component={RouterLink}
          to="/login"
          sx={{ color: '#6366F1', fontWeight: 700, textDecoration: 'none', '&:hover': { textDecoration: 'underline' } }}
        >
          Login
        </Link>
      </Typography>

      <Typography sx={{ textAlign: 'center', mt: 1.5, fontSize: 12, color: 'text.disabled' }}>
        By signing up, you agree to our Terms of Service and Privacy Policy
      </Typography>
    </Box>
  );
};

export default SignupPage;
