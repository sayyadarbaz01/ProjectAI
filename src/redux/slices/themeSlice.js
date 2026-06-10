import { createSlice } from '@reduxjs/toolkit';

const themeSlice = createSlice({
  name: 'theme',
  initialState: { mode: 'dark', sidebarOpen: true },
  reducers: {
    toggleTheme: (state) => { state.mode = state.mode === 'dark' ? 'light' : 'dark'; },
    setTheme: (state, action) => { state.mode = action.payload; },
    toggleSidebar: (state) => { state.sidebarOpen = !state.sidebarOpen; },
    setSidebarOpen: (state, action) => { state.sidebarOpen = action.payload; },
  },
});

export const { toggleTheme, setTheme, toggleSidebar, setSidebarOpen } = themeSlice.actions;
export default themeSlice.reducer;
