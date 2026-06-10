import React from 'react';
import { Snackbar, Alert } from '@mui/material';
import { useSelector, useDispatch } from 'react-redux';
import { hideSnackbar } from '@/redux/slices/uiSlice';

const GlobalSnackbar = () => {
  const dispatch = useDispatch();
  const { snackbar } = useSelector(state => state.ui);
  return (
    <Snackbar open={snackbar.open} autoHideDuration={4000} onClose={() => dispatch(hideSnackbar())} anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}>
      <Alert onClose={() => dispatch(hideSnackbar())} severity={snackbar.severity} variant="filled" sx={{ borderRadius: 2, fontFamily: "'Outfit', sans-serif" }}>
        {snackbar.message}
      </Alert>
    </Snackbar>
  );
};

export default GlobalSnackbar;
