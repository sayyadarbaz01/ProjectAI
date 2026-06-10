import { createSlice } from '@reduxjs/toolkit';

const uiSlice = createSlice({
  name: 'ui',
  initialState: { mobileMenuOpen: false, globalLoading: false, snackbar: { open: false, message: '', severity: 'success' }, activeModal: null },
  reducers: {
    setMobileMenuOpen: (state, action) => { state.mobileMenuOpen = action.payload; },
    setGlobalLoading: (state, action) => { state.globalLoading = action.payload; },
    showSnackbar: (state, action) => { state.snackbar = { open: true, message: action.payload.message, severity: action.payload.severity || 'success' }; },
    hideSnackbar: (state) => { state.snackbar.open = false; },
    setActiveModal: (state, action) => { state.activeModal = action.payload; },
  },
});

export const { setMobileMenuOpen, setGlobalLoading, showSnackbar, hideSnackbar, setActiveModal } = uiSlice.actions;
export default uiSlice.reducer;
