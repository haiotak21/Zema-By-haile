// Maps API users to the row shape the existing admin user tables render.
import { api } from '../../../lib/api';

export interface RosterUser {
  id: string;
  name: string;
  email: string;
  role: string; // 'LISTENER' | 'ARTIST' | 'ADMIN' | 'SUPERADMIN'
  signupDate: string;
  status: string; // 'ACTIVE' | 'SUSPENDED'
  avatar: string;
  createdAt: string;
}

const DEFAULT_AVATAR = 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80';

export async function loadRoster(): Promise<RosterUser[]> {
  const rows = await api.get<any[]>('/api/admin/users?limit=500');
  return rows.map((u) => ({
    id: u.id,
    name: u.name,
    email: u.email,
    role: String(u.role).toUpperCase(),
    signupDate: new Date(u.createdAt).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: '2-digit' }),
    status: String(u.status).toUpperCase(),
    avatar: u.avatarUrl || DEFAULT_AVATAR,
    createdAt: u.createdAt,
  }));
}

export const setUserStatus = (id: string, status: 'ACTIVE' | 'SUSPENDED') =>
  api.patch(`/api/admin/users/${id}/status`, { status: status.toLowerCase() });
