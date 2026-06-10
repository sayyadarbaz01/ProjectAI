import { useCallback } from 'react';
import { useTheme } from '@mui/material/styles';
import { useDispatch, useSelector } from 'react-redux';

/**
 * Custom Hook for managing theme
 * Assumes redux state has theme.mode = 'light' | 'dark'
 * @returns {object} - { isDark, toggleTheme, theme }
 */
export const useThemeMode = () => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const dispatch = useDispatch();

  const toggleTheme = useCallback(() => {
    // Dispatch to your redux action that toggles theme
    // dispatch(toggleThemeMode());
  }, [dispatch]);

  return { isDark, toggleTheme, theme };
};

export default useThemeMode;
