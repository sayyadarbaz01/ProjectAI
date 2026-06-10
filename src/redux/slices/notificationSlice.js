import { createSlice } from '@reduxjs/toolkit';

const notificationSlice = createSlice({
  name: 'notifications',
  initialState: { items: [], unreadCount: 0 },
  reducers: {
    setNotifications: (state, action) => {
      state.items = action.payload;
      state.unreadCount = action.payload.filter((n) => !n.read).length;
    },
    markAsRead: (state, action) => {
      const notif = state.items.find((n) => n.id === action.payload || n._id === action.payload);
      if (notif && !notif.read) { notif.read = true; state.unreadCount = Math.max(0, state.unreadCount - 1); }
    },
    markAllAsRead: (state) => {
      state.items.forEach((n) => (n.read = true));
      state.unreadCount = 0;
    },
    addNotification: (state, action) => {
      state.items.unshift({ ...action.payload, id: Date.now(), read: false, time: 'just now' });
      state.unreadCount += 1;
    },
    removeNotification: (state, action) => {
      state.items = state.items.filter((n) => n.id !== action.payload && n._id !== action.payload);
    },
  },
});

export const { setNotifications, markAsRead, markAllAsRead, addNotification, removeNotification } =
  notificationSlice.actions;
export default notificationSlice.reducer;
