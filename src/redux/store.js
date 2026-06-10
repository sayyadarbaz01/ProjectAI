import { configureStore } from '@reduxjs/toolkit';

import authReducer         from './slices/authSlice';
import themeReducer        from './slices/themeSlice';
import crmReducer          from './slices/crmSlice';
import notificationReducer from './slices/notificationSlice';
import paymentReducer      from './slices/paymentSlice';
import uiReducer           from './slices/uiSlice';
import itrReducer          from './slices/itrSlice';
import gstReducer          from './slices/gstSlice';
import documentReducer     from './slices/documentSlice';
import dashboardReducer    from './slices/dashboardSlice';

// Persist theme mode to localStorage directly (no redux-persist overhead)
const loadTheme = () => {
  try {
    const mode = localStorage.getItem('taxflow_theme') || 'dark';
    return { mode, sidebarOpen: true };
  } catch { return { mode: 'dark', sidebarOpen: true }; }
};

export const store = configureStore({
  reducer: {
    auth:          authReducer,
    theme:         themeReducer,
    crm:           crmReducer,
    notifications: notificationReducer,
    payments:      paymentReducer,
    ui:            uiReducer,
    itr:           itrReducer,
    gst:           gstReducer,
    documents:     documentReducer,
    dashboard:     dashboardReducer,
  },
  preloadedState: {
    theme: loadTheme(),
  },
  middleware: (g) => g({ serializableCheck: false }),
});

// Persist theme whenever it changes
store.subscribe(() => {
  const { mode } = store.getState().theme;
  localStorage.setItem('taxflow_theme', mode);
});

export default store;
