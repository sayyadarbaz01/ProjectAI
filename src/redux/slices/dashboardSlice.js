import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { dashboardAPI } from '@/services/api';

export const fetchDashboardStats = createAsyncThunk('dashboard/fetchStats', async (_, { rejectWithValue }) => {
  try { return await dashboardAPI.getStats(); }
  catch (err) { return rejectWithValue(err.response?.data?.message || 'Failed to fetch dashboard stats'); }
});

const dashboardSlice = createSlice({
  name: 'dashboard',
  initialState: {
    stats: null,
    pendingITR: [],
    pendingGST: [],
    recentDocuments: [],
    recentMessages: [],
    notifications: [],
    monthlyRevenue: [],
    serviceBreakdown: [],
    weeklyActivity: [],
    tasks: [],
    reminders: [],
    complianceCalendar: [],
    gstDueDates: [],
    loading: false,
    error: null,
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchDashboardStats.pending,   (s) => { s.loading = true; s.error = null; })
      .addCase(fetchDashboardStats.fulfilled, (s, a) => {
        s.loading = false;
        Object.assign(s, a.payload);
      })
      .addCase(fetchDashboardStats.rejected,  (s, a) => { s.loading = false; s.error = a.payload; });
  },
});

export default dashboardSlice.reducer;
