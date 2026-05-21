// ============================================
// CertiTrack - UI Slice (Redux)
// ============================================
import { createSlice } from '@reduxjs/toolkit';

// Force clean, high-contrast light theme
if (typeof window !== 'undefined') {
  localStorage.setItem('certitrack-theme', 'light');
  document.documentElement.classList.remove('dark');
  document.documentElement.classList.add('light');
}

const uiSlice = createSlice({
  name: 'ui',
  initialState: {
    theme: 'light',
    sidebarOpen: true,
    sidebarCollapsed: false,
  },
  reducers: {
    toggleTheme: (state) => {
      // Force keep light theme
      state.theme = 'light';
      localStorage.setItem('certitrack-theme', 'light');
      document.documentElement.classList.remove('dark');
      document.documentElement.classList.add('light');
    },
    setTheme: (state, action) => {
      state.theme = 'light';
      localStorage.setItem('certitrack-theme', 'light');
      document.documentElement.classList.remove('dark');
      document.documentElement.classList.add('light');
    },
    toggleSidebar: (state) => { state.sidebarOpen = !state.sidebarOpen; },
    setSidebarOpen: (state, action) => { state.sidebarOpen = action.payload; },
    toggleSidebarCollapse: (state) => { state.sidebarCollapsed = !state.sidebarCollapsed; },
  },
});

export const { toggleTheme, setTheme, toggleSidebar, setSidebarOpen, toggleSidebarCollapse } = uiSlice.actions;
export default uiSlice.reducer;
