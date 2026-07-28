import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Song, Lyrics, SystemMetrics } from '../types';
import { OverviewDashboardView } from './admin/OverviewDashboardView';
import { AnalyticsDashboardView } from './admin/AnalyticsDashboardView';
import { ArtistsDashboardView } from './admin/ArtistsDashboardView';
import { AdminsDashboardView } from './admin/AdminsDashboardView';
import { RevenueDashboardView } from './admin/RevenueDashboardView';
import { AdDashboardView } from './admin/AdDashboardView';
import { ReportsDashboardView } from './admin/ReportsDashboardView';
import { ContentDashboardView } from './admin/ContentDashboardView';
import { AnnouncementsDashboardView } from './admin/AnnouncementsDashboardView';
import { SecurityDashboardView } from './admin/SecurityDashboardView';
import { SettingsDashboardView } from './admin/SettingsDashboardView';
import { CdnSyncDashboardView } from './admin/CdnSyncDashboardView';
import { NotificationsDashboardView } from './admin/NotificationsDashboardView';
import { SystemStatusDashboardView } from './admin/SystemStatusDashboardView';
import { LyricsDashboardView } from './admin/LyricsDashboardView';
import { AuditLogDashboardView } from './admin/AuditLogDashboardView';

interface SuperAdminDashboardViewProps {
  onSwitchToListener?: () => void;
}

export const SuperAdminDashboardView: React.FC<SuperAdminDashboardViewProps> = ({ onSwitchToListener }) => {
  const { user, logout } = useAuth();

  // Navigation State for Super Admin
  const [activeTab, setActiveTab] = useState<
    'users' | 'overview' | 'artists' | 'content' | 'reports' | 'analytics' | 'admins' | 'revenue' | 'ad' | 'announcements' | 'settings' | 'security' | 'cdn-sync' | 'notifications' | 'system-status' | 'lyrics' | 'audit-log'
  >('users');

  // Search & Filter State
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [roleFilter, setRoleFilter] = useState<'all' | 'listeners' | 'artists' | 'suspended'>('all');
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);
  const [selectedUserDetail, setSelectedUserDetail] = useState<any>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // System Moderation Data
  const [metrics, setMetrics] = useState<SystemMetrics | null>(null);
  const [pendingSongs, setPendingSongs] = useState<Song[]>([]);
  const [pendingLyrics, setPendingLyrics] = useState<Lyrics[]>([]);

  // Super Admin User List State
  const [usersList, setUsersList] = useState([
    {
      id: 'u-1',
      name: 'Dawit G. Mariam',
      email: 'dawit.gm@example.com',
      role: 'ARTIST',
      signupDate: 'Oct 12, 2023',
      status: 'ACTIVE',
      avatar: 'https://lh3.googleusercontent.com/aida-public/AB6AXuDRnGLw0N2Z-KtEPsL9yQzsiu6zFh8nNvQ_3GSw9Sv1QPcJted9FoyL1R4JJUkPA91hzsbzfkDvriflRxtmOAIAOMmLynkNyelhd9HtMCN7d0PlbQEskNvRlhxIDIdeMHvzPLXWiLM5cRRFGvH00HFbpzJnV0tmoFSbjfzy0voismNHjuHJ8h5gKKjh2dRI6V_Y9zYHvYC8I4S1YS6QoDUuYpEOT0u1ayISs2lNPtl4V1NtCTgnKZI4tNBH_F8jY8MtdfyMLlQUVQ0'
    },
    {
      id: 'u-2',
      name: 'Selamawit T.',
      email: 'selam.music@zema.et',
      role: 'LISTENER',
      signupDate: 'Nov 02, 2023',
      status: 'ACTIVE',
      avatar: 'https://lh3.googleusercontent.com/aida-public/AB6AXuAvD7pVub60XFabft60lmpf3SZeY86kRGAwaDVP6xdrY73idxB4L7yyMY-5zU0V_rq83wlfnzhvsAd28Sg0BiHz7CBRaNoShQNPRzdHFqEcMTyyba2qWmMZbH93d1KJvgFvtY1SdH33y4yd6NTiMWTTkjbLmjL0uq2X-pSHebbo5K_eApQU6UFv9oMq3qDYwZrRnNB2QQ_lx2P4G6OlN-rIFcPWL4BqPxvEvXy7h6kIxUlzxLaxV3j9j8Vrr5DmgebhR7bti1oqg9c'
    },
    {
      id: 'u-3',
      name: 'Yared Solomon',
      email: 'y.solo@inbox.com',
      role: 'LISTENER',
      signupDate: 'Aug 28, 2023',
      status: 'SUSPENDED',
      avatar: 'https://lh3.googleusercontent.com/aida-public/AB6AXuArbp05Frytw3lelu3mRWG2schCMS0f7SVwSzkghikvG-JoXsUIXlNsL2UmEJL2G3CqcbX_KNQRUbk9MvjPe83aN_UKpH-lXshyoKi-4LnZWtj8zsmWJdzb7uYs8NE2eenLrHIAvdheHC0JQKOscSBEuaJpYWec0xHepGQKApcTfgEwKnYlw6lmtRx62WJzdse8VZrcDSbQtiCZtQO2jnoqCt1yRTt_PuiLK_67ynpUG2IdieSKXy9vBHV8HQWGZIpJbTKh8ngglfk'
    },
    {
      id: 'u-4',
      name: 'EthioJazz Collective',
      email: 'admin@ethiojazz.com',
      role: 'ARTIST',
      signupDate: 'Dec 01, 2023',
      status: 'ACTIVE',
      avatar: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCU04D9o0nzDN1nd5AJfHNiMuVihio2frsKqnn45hu6xzlxfLTKZTVNzk9nGHcAGk_8Qx9R2jGR9WuqAL8v1HLhJnCEBTslAU9NHCHkJZNd8F9eh0uYKTuxm6YKiafaL1yTrTZxum7SeZO7-yA8EMTDV0NR_GPeLtbVSVS7kJokO9lIuAG01Fy0aXiEafTREWYQgaEuZpn1fOZsNkVg2IqksOsJZcQiCTTNMH_n57nWJ4FE_6fb_IsVsmdVAMRNH2qYkq_04BdYxeU'
    },
    {
      id: 'u-5',
      name: 'Brook Mengistu',
      email: 'brook@tech.et',
      role: 'LISTENER',
      signupDate: 'Jan 14, 2024',
      status: 'ACTIVE',
      avatar: 'https://lh3.googleusercontent.com/aida-public/AB6AXuB8kDCotLeXz2-YuvF6kHKOWwbQTDLY0bQiukOqitKLxE-woRz0-8WseO1y_meGsG5TR_xSvJvI1Q-MZqjq2lNcYZbbGVEJ3efOxExT_MuCEyLIEYjGgTZfc0I6Gn9K0XeSSAC-fPcIzu66_oIkXcET6AKLhZAwwRs3idzICpSqNF7Ladv0QxScaTPbcRaVZYSWyAhRlmaDKjzoWhOW3h1CSmoBCfbWi2SXK_XPsytsmenp8Oqa5eFrYPa4kJThQl0y3DbvS6nzvg0'
    }
  ]);

  useEffect(() => {
    fetchAdminData();
  }, []);

  const fetchAdminData = async () => {
    try {
      const token = localStorage.getItem('zema_token') || '';
      const headers: Record<string, string> = token ? { Authorization: `Bearer ${token}` } : {};

      const [mRes, pRes] = await Promise.all([
        fetch('/api/admin/metrics', { headers }),
        fetch('/api/admin/pending-approvals', { headers }),
      ]);
      const mData = await mRes.json();
      const pData = await pRes.json();

      setMetrics(mData || null);
      setPendingSongs(pData.pendingSongs || []);
      setPendingLyrics(pData.pendingLyrics || []);
    } catch {
      setMetrics({
        totalUsers: 1248302,
        activeArtists: 42109,
        totalStreams: 14209100,
        averageBufferingMs: 42,
        cdnBandwidthMbps: 840,
        downloadSuccessRate: 99.4,
      });
    }
  };

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const filteredUsers = usersList.filter((u) => {
    const matchesSearch =
      u.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      u.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      u.id.toLowerCase().includes(searchQuery.toLowerCase());

    if (!matchesSearch) return false;

    if (roleFilter === 'listeners') return u.role === 'LISTENER';
    if (roleFilter === 'artists') return u.role === 'ARTIST';
    if (roleFilter === 'suspended') return u.status === 'SUSPENDED';

    return true;
  });

  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      setSelectedUserIds(filteredUsers.map((u) => u.id));
    } else {
      setSelectedUserIds([]);
    }
  };

  const handleSelectUser = (id: string) => {
    setSelectedUserIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const handleExportCSV = () => {
    const csvContent =
      'data:text/csv;charset=utf-8,' +
      ['ID,Name,Email,Role,Status,SignupDate']
        .concat(
          filteredUsers.map(
            (u) => `${u.id},"${u.name}",${u.email},${u.role},${u.status},${u.signupDate}`
          )
        )
        .join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `zema_super_admin_users_export_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('Exporting user roster CSV...');
  };

  const handleBulkSuspend = () => {
    setUsersList((prev) =>
      prev.map((u) => (selectedUserIds.includes(u.id) ? { ...u, status: 'SUSPENDED' } : u))
    );
    setSelectedUserIds([]);
    showToast('Selected user accounts suspended.');
  };

  return (
    <div className="min-h-screen bg-[#131313] text-[#e5e2e1] font-sans antialiased selection:bg-[#00daf6] selection:text-black">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-20 right-8 z-[100] bg-[#00daf6] text-[#131313] px-5 py-3 rounded-xl font-bold shadow-2xl flex items-center gap-2 animate-bounce">
          <span className="material-symbols-outlined text-lg">info</span>
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Sidebar Navigation */}
      <aside className="w-[256px] h-full fixed left-0 top-0 bg-[#201f1f] border-r border-[#2a2a2a] flex flex-col h-screen py-6 z-50">
        <div className="px-6 mb-10 flex items-center gap-3">
          <div className="w-10 h-10 bg-[#00daf6] rounded-lg flex items-center justify-center">
            <span className="material-symbols-outlined text-[#131313]" style={{ fontVariationSettings: "'FILL' 1" }}>
              shield_person
            </span>
          </div>
          <div>
            <h1 className="font-bold text-lg text-[#00daf6] leading-none">Zema Admin</h1>
            <p className="text-[10px] text-[#8e8e8e] uppercase tracking-widest mt-1">Super Admin Console</p>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto custom-scrollbar px-3 space-y-1">
          <button
            type="button"
            onClick={() => setActiveTab('overview')}
            className={`w-full flex items-center gap-3 px-3 py-3 rounded-lg font-medium transition-colors cursor-pointer text-left ${activeTab === 'overview'
                ? 'text-[#00daf6] font-bold border-r-2 border-[#00daf6] bg-[#2a2a2a]'
                : 'text-[#bac9cd] hover:bg-[#2a2a2a]'
              }`}
          >
            <span className="material-symbols-outlined">dashboard</span>
            <span>Overview</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('users')}
            className={`w-full flex items-center gap-3 px-3 py-3 rounded-lg font-medium transition-colors cursor-pointer text-left ${activeTab === 'users'
                ? 'text-[#00daf6] font-bold border-r-2 border-[#00daf6] bg-[#2a2a2a]'
                : 'text-[#bac9cd] hover:bg-[#2a2a2a]'
              }`}
          >
            <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>
              group
            </span>
            <span>Users</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('artists')}
            className={`w-full flex items-center gap-3 px-3 py-3 rounded-lg font-medium transition-colors cursor-pointer text-left ${activeTab === 'artists'
                ? 'text-[#00daf6] font-bold border-r-2 border-[#00daf6] bg-[#2a2a2a]'
                : 'text-[#bac9cd] hover:bg-[#2a2a2a]'
              }`}
          >
            <span className="material-symbols-outlined">artist</span>
            <span>Artists</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('content')}
            className={`w-full flex items-center gap-3 px-3 py-3 rounded-lg font-medium transition-colors cursor-pointer text-left ${activeTab === 'content'
                ? 'text-[#00daf6] font-bold border-r-2 border-[#00daf6] bg-[#2a2a2a]'
                : 'text-[#bac9cd] hover:bg-[#2a2a2a]'
              }`}
          >
            <span className="material-symbols-outlined">library_music</span>
            <span>Content</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('reports')}
            className={`w-full flex items-center gap-3 px-3 py-3 rounded-lg font-medium transition-colors cursor-pointer text-left ${activeTab === 'reports'
                ? 'text-[#00daf6] font-bold border-r-2 border-[#00daf6] bg-[#2a2a2a]'
                : 'text-[#bac9cd] hover:bg-[#2a2a2a]'
              }`}
          >
            <span className="material-symbols-outlined">assessment</span>
            <span>Reports</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('analytics')}
            className={`w-full flex items-center gap-3 px-3 py-3 rounded-lg font-medium transition-colors cursor-pointer text-left ${activeTab === 'analytics'
                ? 'text-[#00daf6] font-bold border-r-2 border-[#00daf6] bg-[#2a2a2a]'
                : 'text-[#bac9cd] hover:bg-[#2a2a2a]'
              }`}
          >
            <span className="material-symbols-outlined">analytics</span>
            <span>Analytics</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('admins')}
            className={`w-full flex items-center gap-3 px-3 py-3 rounded-lg font-medium transition-colors cursor-pointer text-left ${activeTab === 'admins'
                ? 'text-[#00daf6] font-bold border-r-2 border-[#00daf6] bg-[#2a2a2a]'
                : 'text-[#bac9cd] hover:bg-[#2a2a2a]'
              }`}
          >
            <span className="material-symbols-outlined">admin_panel_settings</span>
            <span>Admins</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('revenue')}
            className={`w-full flex items-center gap-3 px-3 py-3 rounded-lg font-medium transition-colors cursor-pointer text-left ${activeTab === 'revenue'
                ? 'text-[#00daf6] font-bold border-r-2 border-[#00daf6] bg-[#2a2a2a]'
                : 'text-[#bac9cd] hover:bg-[#2a2a2a]'
              }`}
          >
            <span className="material-symbols-outlined">payments</span>
            <span>Revenue</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('ad')}
            className={`w-full flex items-center gap-3 px-3 py-3 rounded-lg font-medium transition-colors cursor-pointer text-left ${activeTab === 'ad'
                ? 'text-[#00daf6] font-bold border-r-2 border-[#00daf6] bg-[#2a2a2a]'
                : 'text-[#bac9cd] hover:bg-[#2a2a2a]'
              }`}
          >
            <span className="material-symbols-outlined">campaign</span>
            <span>AD</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('lyrics')}
            className={`w-full flex items-center gap-3 px-3 py-3 rounded-lg font-medium transition-colors cursor-pointer text-left ${activeTab === 'lyrics'
                ? 'text-[#00daf6] font-bold border-r-2 border-[#00daf6] bg-[#2a2a2a]'
                : 'text-[#bac9cd] hover:bg-[#2a2a2a]'
              }`}
          >
            <span className="material-symbols-outlined">notes</span>
            <span>Lyrics</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('audit-log')}
            className={`w-full flex items-center gap-3 px-3 py-3 rounded-lg font-medium transition-colors cursor-pointer text-left ${activeTab === 'audit-log'
                ? 'text-[#00daf6] font-bold border-r-2 border-[#00daf6] bg-[#2a2a2a]'
                : 'text-[#bac9cd] hover:bg-[#2a2a2a]'
              }`}
          >
            <span className="material-symbols-outlined">history</span>
            <span>Audit log</span>
          </button>

          <div className="pt-4 pb-2 px-3">
            <div className="h-px bg-[#2a2a2a] w-full"></div>
          </div>

          <button
            type="button"
            onClick={() => setActiveTab('announcements')}
            className={`w-full flex items-center gap-3 px-3 py-3 rounded-lg font-medium transition-colors cursor-pointer text-left ${activeTab === 'announcements'
                ? 'text-[#00daf6] font-bold border-r-2 border-[#00daf6] bg-[#2a2a2a]'
                : 'text-[#bac9cd] hover:bg-[#2a2a2a]'
              }`}
          >
            <span className="material-symbols-outlined">campaign</span>
            <span>Announcements</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('settings')}
            className={`w-full flex items-center gap-3 px-3 py-3 rounded-lg font-medium transition-colors cursor-pointer text-left ${activeTab === 'settings'
                ? 'text-[#00daf6] font-bold border-r-2 border-[#00daf6] bg-[#2a2a2a]'
                : 'text-[#bac9cd] hover:bg-[#2a2a2a]'
              }`}
          >
            <span className="material-symbols-outlined">settings</span>
            <span>Settings</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('security')}
            className={`w-full flex items-center gap-3 px-3 py-3 rounded-lg font-medium transition-colors cursor-pointer text-left ${activeTab === 'security'
                ? 'text-[#00daf6] font-bold border-r-2 border-[#00daf6] bg-[#2a2a2a]'
                : 'text-[#bac9cd] hover:bg-[#2a2a2a]'
              }`}
          >
            <span className="material-symbols-outlined">security</span>
            <span>Security</span>
          </button>
        </nav>

        {/* Profile Card Footer */}
        <div className="p-6 border-t border-[#2a2a2a] flex items-center gap-3">
          <div className="w-10 h-10 rounded-full border-2 border-[#00daf6] p-0.5 shrink-0 overflow-hidden">
            <img
              className="w-full h-full rounded-full object-cover"
              src={
                user?.avatarUrl ||
                'https://lh3.googleusercontent.com/aida-public/AB6AXuCW6hYfhF3xA7yM5I0FWgTrZn5Sg9fQkXuZwz7J7il4FATyfjbApxuVdEjYbmXFCa4U7vZLTXiEa5iCqfTYBnXicUP5I-gNDRkib0dXSgTuTz_sBMxhxjs2uyjbzuyQkfdji9NVYkb22yF1iJYCnhiRDqUzg8saMQAHERL9pO-xBk_5gBLO5pQ34a0lQ6gFKb5i2tfxzGJcRtR8PSA2kNhijNHjJ-4kVBic-B0MDEtetILtKxJ5IC5HvIABgYTfkZ4cQ_5tK_CaZoc'
              }
              alt="Super Admin"
            />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-bold truncate text-[#e5e2e1]">{user?.name || 'Haile T.'}</p>
            <p className="text-xs text-[#8e8e8e]">Super Admin</p>
          </div>
          <button
            type="button"
            onClick={logout}
            className="text-[#bac9cd] hover:text-[#ffb4ab] transition-colors cursor-pointer"
            title="Log Out"
          >
            <span className="material-symbols-outlined text-xl">logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="ml-[256px] min-h-screen relative overflow-y-auto">
        {/* Top Header */}
        <header className="fixed top-0 right-0 left-[256px] h-16 flex items-center justify-between px-6 z-40 bg-[#201f1f]/80 backdrop-blur-xl border-b border-[#2a2a2a]">
          <div className="flex items-center gap-6 w-full max-w-2xl">
            <div className="relative w-full">
              <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-[#bac9cd]">
                search
              </span>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search users by name, email, or ID..."
                className="w-full h-11 bg-[#1c1b1b] border border-[#2a2a2a] rounded-full pl-12 pr-6 text-sm text-[#e5e2e1] focus:ring-1 focus:ring-[#00daf6] focus:border-[#00daf6] outline-none transition-all placeholder:text-[#bac9cd]"
              />
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setRoleFilter(roleFilter === 'all' ? 'suspended' : 'all')}
                className="w-10 h-10 rounded-full flex items-center justify-center text-[#bac9cd] hover:text-[#00daf6] transition-colors cursor-pointer"
                title="Filter List"
              >
                <span className="material-symbols-outlined">filter_list</span>
              </button>
            </div>
          </div>

          <div className="flex items-center gap-4">
            {onSwitchToListener && (
              <button
                type="button"
                onClick={onSwitchToListener}
                className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#00daf6]/10 text-[#00daf6] border border-[#00daf6]/30 text-xs font-bold hover:bg-[#00daf6]/20 transition-all cursor-pointer"
              >
                <span className="material-symbols-outlined text-[16px]">headphones</span>
                <span>Listener App</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setActiveTab('system-status')}
              className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors cursor-pointer ${activeTab === 'system-status' ? 'text-[#00daf6] bg-[#00daf6]/10' : 'text-[#bac9cd] hover:text-[#00daf6]'
                }`}
              title="System Status"
            >
              <span className="material-symbols-outlined">dns</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('cdn-sync')}
              className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors cursor-pointer ${activeTab === 'cdn-sync' ? 'text-[#00daf6] bg-[#00daf6]/10' : 'text-[#bac9cd] hover:text-[#00daf6]'
                }`}
              title="CDN Sync Status"
            >
              <span className="material-symbols-outlined">cloud_done</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('notifications')}
              className={`relative w-10 h-10 rounded-full flex items-center justify-center transition-colors cursor-pointer ${activeTab === 'notifications' ? 'text-[#00daf6] bg-[#00daf6]/10' : 'text-[#bac9cd] hover:text-[#00daf6]'
                }`}
              title="Notifications"
            >
              <span className="material-symbols-outlined">notifications</span>
              <span className="absolute top-2 right-2 w-2 h-2 bg-[#ffb4ab] rounded-full"></span>
            </button>
          </div>
        </header>

        {/* Content Canvas */}
        <div className="pt-20 p-6">
          {activeTab === 'overview' && <OverviewDashboardView onBack={() => setActiveTab('users')} />}
          {activeTab === 'analytics' && <AnalyticsDashboardView onBack={() => setActiveTab('users')} />}
          {activeTab === 'artists' && <ArtistsDashboardView onBack={() => setActiveTab('users')} />}
          {activeTab === 'admins' && <AdminsDashboardView onBack={() => setActiveTab('users')} />}
          {activeTab === 'revenue' && <RevenueDashboardView />}
          {activeTab === 'ad' && <AdDashboardView />}
          {activeTab === 'lyrics' && <LyricsDashboardView onBack={() => setActiveTab('users')} />}
          {activeTab === 'audit-log' && <AuditLogDashboardView onBack={() => setActiveTab('users')} />}
          {activeTab === 'reports' && <ReportsDashboardView onBack={() => setActiveTab('users')} />}
          {activeTab === 'content' && <ContentDashboardView onBack={() => setActiveTab('users')} />}
          {activeTab === 'announcements' && <AnnouncementsDashboardView onBack={() => setActiveTab('users')} />}
          {activeTab === 'security' && <SecurityDashboardView onBack={() => setActiveTab('users')} />}
          {activeTab === 'settings' && <SettingsDashboardView />}
          {activeTab === 'cdn-sync' && <CdnSyncDashboardView />}
          {activeTab === 'notifications' && <NotificationsDashboardView onBack={() => setActiveTab('users')} />}
          {activeTab === 'system-status' && <SystemStatusDashboardView />}

          {/* Super Admin Main Users View */}
          {activeTab === 'users' && (
            <div className="space-y-8 animate-fadeIn">
              {/* Page Header & Bulk Actions */}
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
                <div>
                  <h2 className="text-3xl font-bold text-[#e5e2e1] tracking-tight">User Management</h2>
                  <p className="text-[#bac9cd] mt-2 text-sm max-w-lg">
                    Manage, moderate, and monitor the Zema ecosystem's listener and artist community.
                  </p>
                </div>

                {/* Bulk Actions Bar */}
                <div className="flex items-center gap-3 p-2 bg-[#2a2a2a] rounded-xl border border-[#2a2a2a]">
                  <div className="px-3 border-r border-[#3b494c]/30 hidden lg:block">
                    <p className="text-xs font-mono text-[#bac9cd]">
                      {selectedUserIds.length} SELECTED
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleExportCSV}
                    className="flex items-center gap-2 px-4 py-2 bg-transparent text-[#e5e2e1] font-medium text-sm hover:bg-[#353534] rounded-lg transition-colors cursor-pointer group"
                  >
                    <span className="material-symbols-outlined text-[18px] group-hover:text-[#00daf6]">
                      download
                    </span>
                    <span>Export CSV</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleBulkSuspend}
                    disabled={selectedUserIds.length === 0}
                    className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg transition-colors cursor-pointer ${selectedUserIds.length > 0
                        ? 'bg-[#ffb4ab]/10 text-[#ffb4ab] hover:bg-[#ffb4ab]/20 border border-[#ffb4ab]/20'
                        : 'opacity-50 cursor-not-allowed bg-white/5 text-[#bac9cd]'
                      }`}
                  >
                    <span className="material-symbols-outlined text-[18px]">block</span>
                    <span>Bulk Suspend</span>
                  </button>
                </div>
              </div>

              {/* Dashboard Stats Summary (Bento Style) */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="glass-panel p-5 rounded-2xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 flex items-center justify-between">
                  <div>
                    <p className="text-xs font-mono text-[#bac9cd] uppercase tracking-wider mb-1">
                      Total Listeners
                    </p>
                    <h3 className="text-2xl font-bold text-[#00daf6]">1,248,302</h3>
                  </div>
                  <div className="w-12 h-12 bg-[#00daf6]/10 rounded-xl flex items-center justify-center">
                    <span className="material-symbols-outlined text-[#00daf6]">headset</span>
                  </div>
                </div>

                <div className="glass-panel p-5 rounded-2xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 flex items-center justify-between">
                  <div>
                    <p className="text-xs font-mono text-[#bac9cd] uppercase tracking-wider mb-1">
                      Verified Artists
                    </p>
                    <h3 className="text-2xl font-bold text-[#FFD700]">42,109</h3>
                  </div>
                  <div className="w-12 h-12 bg-[#FFD700]/10 rounded-xl flex items-center justify-center">
                    <span className="material-symbols-outlined text-[#FFD700]" style={{ fontVariationSettings: "'FILL' 1" }}>
                      verified
                    </span>
                  </div>
                </div>

                <div className="glass-panel p-5 rounded-2xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 flex items-center justify-between">
                  <div>
                    <p className="text-xs font-mono text-[#bac9cd] uppercase tracking-wider mb-1">
                      New Today
                    </p>
                    <h3 className="text-2xl font-bold text-[#e5e2e1]">+1,402</h3>
                  </div>
                  <div className="w-12 h-12 bg-[#a2efff]/10 rounded-xl flex items-center justify-center">
                    <span className="material-symbols-outlined text-[#a2efff]">person_add</span>
                  </div>
                </div>

                <div className="glass-panel p-5 rounded-2xl bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 flex items-center justify-between">
                  <div>
                    <p className="text-xs font-mono text-[#bac9cd] uppercase tracking-wider mb-1">
                      Suspended
                    </p>
                    <h3 className="text-2xl font-bold text-[#ffb4ab]">128</h3>
                  </div>
                  <div className="w-12 h-12 bg-[#ffb4ab]/10 rounded-xl flex items-center justify-center">
                    <span className="material-symbols-outlined text-[#ffb4ab]">gavel</span>
                  </div>
                </div>
              </div>

              {/* Main Data Table Container */}
              <div className="glass-panel rounded-2xl overflow-hidden bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30 flex flex-col min-h-[600px]">
                {/* Table Header Controls */}
                <div className="p-6 border-b border-[#2a2a2a] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <h4 className="text-lg font-bold text-[#e5e2e1]">Registered Users</h4>
                  <div className="flex items-center gap-2 overflow-x-auto pb-2 sm:pb-0">
                    <button
                      type="button"
                      onClick={() => setRoleFilter('all')}
                      className={`px-4 py-1.5 rounded-full font-bold text-xs cursor-pointer transition-colors ${roleFilter === 'all'
                          ? 'bg-[#00daf6] text-[#131313]'
                          : 'bg-[#2a2a2a] border border-[#3b494c]/30 text-[#bac9cd] hover:text-[#e5e2e1]'
                        }`}
                    >
                      All Users
                    </button>
                    <button
                      type="button"
                      onClick={() => setRoleFilter('listeners')}
                      className={`px-4 py-1.5 rounded-full font-bold text-xs cursor-pointer transition-colors ${roleFilter === 'listeners'
                          ? 'bg-[#00daf6] text-[#131313]'
                          : 'bg-[#2a2a2a] border border-[#3b494c]/30 text-[#bac9cd] hover:text-[#e5e2e1]'
                        }`}
                    >
                      Listeners
                    </button>
                    <button
                      type="button"
                      onClick={() => setRoleFilter('artists')}
                      className={`px-4 py-1.5 rounded-full font-bold text-xs cursor-pointer transition-colors ${roleFilter === 'artists'
                          ? 'bg-[#00daf6] text-[#131313]'
                          : 'bg-[#2a2a2a] border border-[#3b494c]/30 text-[#bac9cd] hover:text-[#e5e2e1]'
                        }`}
                    >
                      Artists
                    </button>
                    <button
                      type="button"
                      onClick={() => setRoleFilter('suspended')}
                      className={`px-4 py-1.5 rounded-full font-bold text-xs cursor-pointer transition-colors ${roleFilter === 'suspended'
                          ? 'bg-[#00daf6] text-[#131313]'
                          : 'bg-[#2a2a2a] border border-[#3b494c]/30 text-[#bac9cd] hover:text-[#e5e2e1]'
                        }`}
                    >
                      Suspended
                    </button>
                  </div>
                </div>

                {/* Table Content */}
                <div className="flex-1 overflow-x-auto custom-scrollbar">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-[#2a2a2a] bg-[#1c1b1b]/50">
                        <th className="py-4 px-6 font-mono text-[#bac9cd] text-[11px] uppercase tracking-widest">
                          <input
                            type="checkbox"
                            onChange={handleSelectAll}
                            checked={
                              selectedUserIds.length > 0 &&
                              selectedUserIds.length === filteredUsers.length
                            }
                            className="rounded bg-[#201f1f] border-[#2a2a2a] text-[#00daf6] focus:ring-[#00daf6]"
                          />
                        </th>
                        <th className="py-4 px-6 font-mono text-[#bac9cd] text-[11px] uppercase tracking-widest">Name</th>
                        <th className="py-4 px-6 font-mono text-[#bac9cd] text-[11px] uppercase tracking-widest">Email</th>
                        <th className="py-4 px-6 font-mono text-[#bac9cd] text-[11px] uppercase tracking-widest">Role</th>
                        <th className="py-4 px-6 font-mono text-[#bac9cd] text-[11px] uppercase tracking-widest">Signup Date</th>
                        <th className="py-4 px-6 font-mono text-[#bac9cd] text-[11px] uppercase tracking-widest">Status</th>
                        <th className="py-4 px-6 font-mono text-[#bac9cd] text-[11px] uppercase tracking-widest text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#2a2a2a]/50">
                      {filteredUsers.map((u) => (
                        <tr key={u.id} className="hover:bg-[#00daf6]/5 transition-colors group">
                          <td className="py-4 px-6">
                            <input
                              type="checkbox"
                              checked={selectedUserIds.includes(u.id)}
                              onChange={() => handleSelectUser(u.id)}
                              className="rounded bg-[#201f1f] border-[#2a2a2a] text-[#00daf6] focus:ring-[#00daf6]"
                            />
                          </td>
                          <td className="py-4 px-6">
                            <div className="flex items-center gap-3">
                              <div className={`w-8 h-8 rounded-full bg-[#353534] border border-[#2a2a2a] overflow-hidden ${u.status === 'SUSPENDED' ? 'grayscale' : ''}`}>
                                <img src={u.avatar} alt={u.name} className="w-full h-full object-cover" />
                              </div>
                              <span className={`font-bold ${u.status === 'SUSPENDED' ? 'text-[#e5e2e1]/60' : 'text-[#e5e2e1]'}`}>
                                {u.name}
                              </span>
                            </div>
                          </td>
                          <td className="py-4 px-6 text-[#bac9cd] text-sm">{u.email}</td>
                          <td className="py-4 px-6">
                            {u.role === 'ARTIST' ? (
                              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded border border-[#FFD700]/30 bg-[#FFD700]/10 text-[#FFD700] font-mono text-[10px]">
                                <span className="material-symbols-outlined text-[12px]" style={{ fontVariationSettings: "'FILL' 1" }}>
                                  stars
                                </span>
                                ARTIST
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded border border-[#00daf6]/30 bg-[#00daf6]/10 text-[#00daf6] font-mono text-[10px]">
                                <span className="material-symbols-outlined text-[12px]">headphones</span>
                                LISTENER
                              </span>
                            )}
                          </td>
                          <td className="py-4 px-6 text-[#bac9cd] text-sm">{u.signupDate}</td>
                          <td className="py-4 px-6">
                            {u.status === 'ACTIVE' ? (
                              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded border border-[#a2efff]/30 bg-[#a2efff]/10 text-[#a2efff] font-mono text-[10px]">
                                <span className="w-1.5 h-1.5 rounded-full bg-[#a2efff] animate-pulse"></span>
                                ACTIVE
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded border border-[#ffb4ab]/30 bg-[#ffb4ab]/10 text-[#ffb4ab] font-mono text-[10px]">
                                <span className="w-1.5 h-1.5 rounded-full bg-[#ffb4ab]"></span>
                                SUSPENDED
                              </span>
                            )}
                          </td>
                          <td className="py-4 px-6 text-right">
                            <button
                              type="button"
                              onClick={() => setSelectedUserDetail(u)}
                              className="px-4 py-1.5 rounded-full border border-[#2a2a2a] text-xs font-bold hover:border-[#00daf6] hover:text-[#00daf6] transition-all group-hover:scale-105 cursor-pointer text-[#e5e2e1]"
                            >
                              View Detail
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Table Footer/Pagination */}
                <div className="p-6 border-t border-[#2a2a2a] flex items-center justify-between">
                  <p className="text-xs font-mono text-[#bac9cd]">Showing 1-10 of 1,248,302 users</p>
                  <div className="flex items-center gap-2">
                    <button type="button" className="w-8 h-8 rounded-lg bg-[#2a2a2a] border border-[#3b494c]/30 flex items-center justify-center text-[#bac9cd] hover:text-[#00daf6] transition-colors cursor-pointer">
                      <span className="material-symbols-outlined text-[18px]">chevron_left</span>
                    </button>
                    <button type="button" className="w-8 h-8 rounded-lg bg-[#00daf6] text-[#131313] font-bold text-xs">
                      1
                    </button>
                    <button type="button" className="w-8 h-8 rounded-lg bg-[#2a2a2a] border border-[#3b494c]/30 text-xs font-medium text-[#bac9cd] hover:text-[#e5e2e1] transition-colors cursor-pointer">
                      2
                    </button>
                    <button type="button" className="w-8 h-8 rounded-lg bg-[#2a2a2a] border border-[#3b494c]/30 text-xs font-medium text-[#bac9cd] hover:text-[#e5e2e1] transition-colors cursor-pointer">
                      3
                    </button>
                    <span className="text-[#bac9cd]">...</span>
                    <button type="button" className="w-8 h-8 rounded-lg bg-[#2a2a2a] border border-[#3b494c]/30 flex items-center justify-center text-[#bac9cd] hover:text-[#00daf6] transition-colors cursor-pointer">
                      <span className="material-symbols-outlined text-[18px]">chevron_right</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* User Detail Modal */}
      {selectedUserDetail && (
        <div className="fixed inset-0 z-[120] bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-[#201f1f] border border-[#2a2a2a] rounded-3xl p-6 max-w-lg w-full space-y-5 animate-scaleUp">
            <div className="flex items-center justify-between border-b border-[#2a2a2a] pb-4">
              <h3 className="text-xl font-bold text-[#e5e2e1]">User Profile Inspection</h3>
              <button
                type="button"
                onClick={() => setSelectedUserDetail(null)}
                className="text-[#bac9cd] hover:text-[#ffb4ab]"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div className="flex items-center gap-4">
              <img src={selectedUserDetail.avatar} alt={selectedUserDetail.name} className="w-16 h-16 rounded-full object-cover border-2 border-[#00daf6]" />
              <div>
                <h4 className="text-lg font-bold text-[#e5e2e1]">{selectedUserDetail.name}</h4>
                <p className="text-xs text-[#bac9cd] font-mono">{selectedUserDetail.email}</p>
                <span className="inline-block mt-1 px-2.5 py-0.5 rounded text-[10px] font-mono font-bold bg-[#00daf6]/10 text-[#00daf6] border border-[#00daf6]/30">
                  {selectedUserDetail.role}
                </span>
              </div>
            </div>
            <div className="p-4 bg-[#1c1b1b] rounded-xl border border-[#2a2a2a] space-y-2 text-xs font-mono">
              <div className="flex justify-between">
                <span className="text-[#bac9cd]">Account ID:</span>
                <span className="text-[#e5e2e1]">{selectedUserDetail.id}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#bac9cd]">Signup Date:</span>
                <span className="text-[#e5e2e1]">{selectedUserDetail.signupDate}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#bac9cd]">Current Status:</span>
                <span className={selectedUserDetail.status === 'ACTIVE' ? 'text-emerald-400 font-bold' : 'text-[#ffb4ab] font-bold'}>
                  {selectedUserDetail.status}
                </span>
              </div>
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  const newStatus = selectedUserDetail.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
                  setUsersList((prev) =>
                    prev.map((u) => (u.id === selectedUserDetail.id ? { ...u, status: newStatus } : u))
                  );
                  showToast(`User status updated to ${newStatus}`);
                  setSelectedUserDetail(null);
                }}
                className="px-4 py-2 bg-[#ffb4ab]/10 text-[#ffb4ab] hover:bg-[#ffb4ab]/20 border border-[#ffb4ab]/20 font-bold text-xs rounded-xl transition-all cursor-pointer"
              >
                {selectedUserDetail.status === 'ACTIVE' ? 'Suspend Account' : 'Restore Access'}
              </button>
              <button
                type="button"
                onClick={() => setSelectedUserDetail(null)}
                className="px-4 py-2 bg-[#00daf6] text-[#131313] font-bold text-xs rounded-xl hover:bg-[#00c4de] transition-all cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Contextual FAB (Shown on Select) */}
      {selectedUserIds.length > 0 && (
        <div className="fixed bottom-10 right-10 flex items-center gap-4 bg-[#00daf6] text-[#131313] px-6 py-4 rounded-2xl shadow-2xl z-[100] animate-bounce">
          <div className="flex items-center gap-3">
            <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>
              check_circle
            </span>
            <span className="font-bold">{selectedUserIds.length} Selected</span>
          </div>
          <div className="w-px h-6 bg-[#131313]/20"></div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleExportCSV}
              className="p-2 hover:bg-[#131313]/10 rounded-lg transition-colors cursor-pointer"
              title="Export Selected"
            >
              <span className="material-symbols-outlined">download</span>
            </button>
            <button
              type="button"
              onClick={handleBulkSuspend}
              className="p-2 hover:bg-[#131313]/10 rounded-lg transition-colors cursor-pointer text-[#ffb4ab]"
              title="Suspend Selected"
            >
              <span className="material-symbols-outlined">block</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
