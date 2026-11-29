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

  // The server decides the role; every admin API also checks it server-side.
  if (role === 'superadmin') {
    return <SuperAdminDashboardView onSwitchToListener={onSwitchToListener} />;
  }

  return <NormalAdminDashboardView onSwitchToListener={onSwitchToListener} />;
};
