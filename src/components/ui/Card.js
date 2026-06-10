import React from 'react';
import { Card as MuiCard, Box } from '@mui/material';
import { useTheme } from '@mui/material/styles';

/**
 * Reusable Card Component
 * @param {ReactNode} children - Card content
 * @param {string} variant - 'elevated' | 'outlined' | 'filled'
 * @param {boolean} hoverable - Add hover effect
 * @param {CSSProperties} sx - MUI sx prop for additional styles
 */
const Card = ({ 
  children, 
  variant = 'elevated', 
  hoverable = true, 
  sx = {},
  ...props 
}) => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';

  const variantStyles = {
    elevated: {
      boxShadow: isDark 
        ? '0 4px 12px rgba(0,0,0,0.3)' 
        : '0 4px 12px rgba(0,0,0,0.08)',
      background: isDark ? '#1F2937' : '#FFFFFF',
      border: 'none'
    },
    outlined: {
      boxShadow: 'none',
      background: isDark ? '#111827' : '#FFFFFF',
      border: `1px solid ${isDark ? '#374151' : '#E5E7EB'}`
    },
    filled: {
      boxShadow: 'none',
      background: isDark ? '#111827' : '#F9FAFB',
      border: 'none'
    }
  };

  const hoverStyle = hoverable ? {
    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
    '&:hover': {
      transform: 'translateY(-2px)',
      boxShadow: isDark 
        ? '0 8px 24px rgba(0,0,0,0.4)' 
        : '0 8px 24px rgba(0,0,0,0.12)'
    }
  } : {};

  return (
    <MuiCard
      sx={{
        ...variantStyles[variant],
        borderRadius: '12px',
        p: 2.5,
        ...hoverStyle,
        ...sx
      }}
      {...props}
    >
      {children}
    </MuiCard>
  );
};

export default Card;
