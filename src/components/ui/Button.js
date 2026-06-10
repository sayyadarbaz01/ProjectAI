import React from 'react';
import { Button as MuiButton } from '@mui/material';
import '../styles/Button.module.css';

/**
 * Reusable Button Component
 * @param {string} variant - 'primary' | 'secondary' | 'danger' | 'success'
 * @param {string} size - 'small' | 'medium' | 'large'
 * @param {function} onClick - Click handler
 * @param {boolean} loading - Show loading state
 * @param {boolean} disabled - Disable button
 * @param {ReactNode} children - Button content
 */
const Button = ({ 
  variant = 'primary', 
  size = 'medium', 
  onClick, 
  loading = false, 
  disabled = false, 
  children, 
  fullWidth = false,
  startIcon = null,
  endIcon = null,
  ...props 
}) => {
  const variantMap = {
    primary: { variant: 'contained', sx: { background: 'linear-gradient(135deg, #6366F1, #8B5CF6)', '&:hover': { boxShadow: '0 8px 24px rgba(99,102,241,0.4)' } } },
    secondary: { variant: 'outlined', sx: { borderColor: '#E2E8F0', color: '#64748B', '&:hover': { backgroundColor: '#F8FAFC' } } },
    danger: { variant: 'contained', sx: { background: '#EF4444', '&:hover': { background: '#DC2626', boxShadow: '0 8px 24px rgba(239,68,68,0.3)' } } },
    success: { variant: 'contained', sx: { background: '#10B981', '&:hover': { background: '#059669', boxShadow: '0 8px 24px rgba(16,185,129,0.3)' } } },
  };

  return (
    <MuiButton
      {...variantMap[variant]}
      size={size}
      onClick={onClick}
      disabled={disabled || loading}
      fullWidth={fullWidth}
      startIcon={startIcon}
      endIcon={endIcon}
      sx={{
        textTransform: 'none',
        fontWeight: 600,
        transition: 'all 0.3s ease',
        ...variantMap[variant].sx,
        ...props.sx
      }}
      {...props}
    >
      {loading ? 'Loading...' : children}
    </MuiButton>
  );
};

export default Button;
