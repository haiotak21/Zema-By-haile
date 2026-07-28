import React from 'react';
import { useAuth } from '../context/AuthContext';
import { SuperAdminDashboardView } from './SuperAdminDashboardView';
import { NormalAdminDashboardView } from './NormalAdminDashboardView';

interface AdminDashboardViewProps {
  onSwitchToListener?: () => void;
}

export const AdminDashboardView: React.FC<AdminDashboardViewProps> = ({ onSwitchToListener }) => {
  const { user } = useAuth();

  const role = (user?.role || '').toString().toLowerCase();
  const email = (user?.email || '').toString().toLowerCase();

  // Render Super Admin View for superadmin role or Haileatzema@gmail.com
  if (role === 'superadmin' || email === 'haileatzema@gmail.com') {
    return <SuperAdminDashboardView onSwitchToListener={onSwitchToListener} />;
  }

  return <NormalAdminDashboardView onSwitchToListener={onSwitchToListener} />;
};
