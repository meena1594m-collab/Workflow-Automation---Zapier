import { create } from 'zustand';

export const useStore = create((set) => ({
  user: null,
  organization: null,
  token: localStorage.getItem('token') || null,
  
  setAuth: (token, user) => {
    localStorage.setItem('token', token);
    set({ token, user });
  },
  
  setOrganization: (org) => set({ organization: org }),
  
  logout: () => {
    localStorage.removeItem('token');
    set({ token: null, user: null, organization: null });
  }
}));
