import React, { useState, useRef } from 'react';
import { Box, Button, TextField, Typography, Link, Alert, CircularProgress } from '@mui/material';
import { useTheme } from '@mui/material/styles';
import { useForm } from 'react-hook-form';
import { useDispatch } from 'react-redux';
import { useNavigate, Link as RouterLink } from 'react-router-dom';
import { setOtpSent } from '@/redux/slices/authSlice';
import EmailOutlinedIcon from '@mui/icons-material/EmailOutlined';
import LockResetOutlinedIcon from '@mui/icons-material/LockResetOutlined';

export const ForgotPasswordPage = () => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const { register, handleSubmit, formState: { errors } } = useForm();

  const onSubmit = async () => {
    setLoading(true);
    await new Promise(r => setTimeout(r, 1200));
    setLoading(false);
    setSent(true);
    dispatch(setOtpSent(true));
    setTimeout(() => navigate('/otp-verify'), 1500);
  };

  return (
    <Box sx={{ background: isDark ? 'rgba(17,24,39,0.8)' : 'rgba(255,255,255,0.9)', backdropFilter: 'blur(20px)', borderRadius: 4, border: `1px solid ${isDark ? 'rgba(241,245,249,0.08)' : 'rgba(15,23,42,0.08)'}`, p: { xs: 3, sm: 4 }, animation: 'fadeInUp 0.5s ease forwards' }}>
      <Box sx={{ textAlign: 'center', mb: 3 }}>
        <Box sx={{ width: 52, height: 52, borderRadius: 2.5, background: 'linear-gradient(135deg, #F59E0B, #EF4444)', display: 'flex', alignItems: 'center', justifyContent: 'center', mx: 'auto', mb: 2, boxShadow: '0 8px 24px rgba(245,158,11,0.4)' }}>
          <EmailOutlinedIcon sx={{ color: '#fff', fontSize: 26 }} />
        </Box>
        <Typography variant="h4" sx={{ fontWeight: 800, mb: 0.5, fontFamily: "'Fraunces', serif" }}>Forgot Password?</Typography>
        <Typography sx={{ color: 'text.secondary', fontSize: 14 }}>Enter your email to receive a reset OTP</Typography>
      </Box>
      {sent && <Alert severity="success" sx={{ mb: 2, borderRadius: 2 }}>OTP sent! Redirecting...</Alert>}
      <Box component="form" onSubmit={handleSubmit(onSubmit)} sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        <TextField label="Email Address" type="email" fullWidth {...register('email', { required: 'Email required' })} error={!!errors.email} helperText={errors.email?.message} />
        <Button type="submit" variant="contained" fullWidth size="large" disabled={loading} sx={{ py: 1.5, fontWeight: 700 }}>
          {loading ? <CircularProgress size={20} sx={{ color: '#fff' }} /> : 'Send OTP'}
        </Button>
      </Box>
      <Typography sx={{ textAlign: 'center', mt: 3, fontSize: 14, color: 'text.secondary' }}>
        Remember password? <Link component={RouterLink} to="/login" sx={{ color: '#6366F1', fontWeight: 600, textDecoration: 'none' }}>Login</Link>
      </Typography>
    </Box>
  );
};

export const OTPVerificationPage = () => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const navigate = useNavigate();
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const refs = useRef([]);

  const handleChange = (idx, val) => {
    if (!/^\d*$/.test(val)) return;
    const newOtp = [...otp];
    newOtp[idx] = val;
    setOtp(newOtp);
    if (val && idx < 5) refs.current[idx + 1]?.focus();
  };

  const handleKeyDown = (idx, e) => {
    if (e.key === 'Backspace' && !otp[idx] && idx > 0) refs.current[idx - 1]?.focus();
  };

  const handleVerify = async () => {
    if (otp.join('').length < 6) { setError('Enter complete 6-digit OTP'); return; }
    setLoading(true);
    await new Promise(r => setTimeout(r, 1000));
    setLoading(false);
    navigate('/reset-password');
  };

  return (
    <Box sx={{ background: isDark ? 'rgba(17,24,39,0.8)' : 'rgba(255,255,255,0.9)', backdropFilter: 'blur(20px)', borderRadius: 4, border: `1px solid ${isDark ? 'rgba(241,245,249,0.08)' : 'rgba(15,23,42,0.08)'}`, p: { xs: 3, sm: 4 }, animation: 'fadeInUp 0.5s ease forwards' }}>
      <Box sx={{ textAlign: 'center', mb: 3 }}>
        <Typography variant="h4" sx={{ fontWeight: 800, mb: 0.5, fontFamily: "'Fraunces', serif" }}>Verify OTP</Typography>
        <Typography sx={{ color: 'text.secondary', fontSize: 14 }}>Enter the 6-digit code sent to your email</Typography>
      </Box>
      {error && <Alert severity="error" sx={{ mb: 2, borderRadius: 2 }}>{error}</Alert>}
      <Box sx={{ display: 'flex', gap: 1, justifyContent: 'center', mb: 3 }}>
        {otp.map((digit, idx) => (
          <Box
            key={idx}
            component="input"
            ref={el => refs.current[idx] = el}
            value={digit}
            onChange={e => handleChange(idx, e.target.value)}
            onKeyDown={e => handleKeyDown(idx, e)}
            maxLength={1}
            sx={{
              width: 52, height: 60, textAlign: 'center', fontSize: 24, fontWeight: 700,
              border: `2px solid ${digit ? '#6366F1' : (isDark ? 'rgba(241,245,249,0.15)' : 'rgba(15,23,42,0.15)')}`,
              borderRadius: 2, background: 'transparent', color: isDark ? '#F1F5F9' : '#0F172A',
              outline: 'none', transition: 'all 0.2s ease', fontFamily: "'JetBrains Mono', monospace",
              '&:focus': { border: '2px solid #6366F1', boxShadow: '0 0 0 3px rgba(99,102,241,0.15)' },
            }}
          />
        ))}
      </Box>
      <Button onClick={handleVerify} variant="contained" fullWidth size="large" disabled={loading} sx={{ py: 1.5, fontWeight: 700, mb: 2 }}>
        {loading ? <CircularProgress size={20} sx={{ color: '#fff' }} /> : 'Verify OTP'}
      </Button>
      <Typography sx={{ textAlign: 'center', fontSize: 14, color: 'text.secondary' }}>
        Didn’t receive? <Link sx={{ color: '#6366F1', fontWeight: 600, cursor: 'pointer' }}>Resend OTP</Link>
      </Typography>
    </Box>
  );
};

export const ResetPasswordPage = () => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const { register, handleSubmit, watch, formState: { errors } } = useForm();
  const password = watch('password');

  const onSubmit = async () => {
    setLoading(true);
    await new Promise(r => setTimeout(r, 1000));
    setLoading(false);
    setSuccess(true);
    setTimeout(() => navigate('/login'), 2000);
  };

  return (
    <Box sx={{ background: isDark ? 'rgba(17,24,39,0.8)' : 'rgba(255,255,255,0.9)', backdropFilter: 'blur(20px)', borderRadius: 4, border: `1px solid ${isDark ? 'rgba(241,245,249,0.08)' : 'rgba(15,23,42,0.08)'}`, p: { xs: 3, sm: 4 }, animation: 'fadeInUp 0.5s ease forwards' }}>
      <Box sx={{ textAlign: 'center', mb: 3 }}>
        <Box sx={{ width: 52, height: 52, borderRadius: 2.5, background: 'linear-gradient(135deg, #10B981, #06B6D4)', display: 'flex', alignItems: 'center', justifyContent: 'center', mx: 'auto', mb: 2, boxShadow: '0 8px 24px rgba(16,185,129,0.4)' }}>
          <LockResetOutlinedIcon sx={{ color: '#fff', fontSize: 26 }} />
        </Box>
        <Typography variant="h4" sx={{ fontWeight: 800, mb: 0.5, fontFamily: "'Fraunces', serif" }}>Reset Password</Typography>
        <Typography sx={{ color: 'text.secondary', fontSize: 14 }}>Create a new strong password</Typography>
      </Box>
      {success && <Alert severity="success" sx={{ mb: 2, borderRadius: 2 }}>Password reset! Redirecting to login...</Alert>}
      <Box component="form" onSubmit={handleSubmit(onSubmit)} sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        <TextField label="New Password" type="password" fullWidth {...register('password', { required: 'Required', minLength: { value: 8, message: 'Min 8 chars' } })} error={!!errors.password} helperText={errors.password?.message} />
        <TextField label="Confirm Password" type="password" fullWidth {...register('confirm', { required: 'Required', validate: v => v === password || 'Passwords must match' })} error={!!errors.confirm} helperText={errors.confirm?.message} />
        <Button type="submit" variant="contained" fullWidth size="large" disabled={loading} sx={{ py: 1.5, fontWeight: 700 }}>
          {loading ? <CircularProgress size={20} sx={{ color: '#fff' }} /> : 'Reset Password'}
        </Button>
      </Box>
    </Box>
  );
};

export default ForgotPasswordPage;
