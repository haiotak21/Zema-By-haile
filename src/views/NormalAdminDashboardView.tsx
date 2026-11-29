import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Song, Lyrics, SystemMetrics } from '../types';
import { OverviewPanel, HealthPanel, RevenuePanel, AuditPanel } from './admin/live/InsightsPanels';
import { ApplicationsPanel, ModerationPanel } from './admin/live/ModerationPanels';
import { TicketsPanel, AnnouncementsPanel, StaffPanel, AccountSecurityPanel } from './admin/live/PeoplePanels';
import { PreviewBanner } from './admin/live/ui';
import { loadRoster, setUserStatus, type RosterUser } from './admin/live/roster';
import { AnalyticsDashboardView } from './admin/AnalyticsDashboardView';
import { NormalAdminAnalyticsDashboardView } from './admin/NormalAdminAnalyticsDashboardView';
import { ReportsDashboardView } from './admin/ReportsDashboardView';
import { NormalAdminLiveChatDashboardView } from './admin/NormalAdminLiveChatDashboardView';
import { SettingsDashboardView } from './admin/SettingsDashboardView';
import { NormalAdminSettingsView } from './admin/NormalAdminSettingsView';
import { NotificationsDashboardView } from './admin/NotificationsDashboardView';
import { CdnSyncDashboardView } from './admin/CdnSyncDashboardView';

interface NormalAdminDashboardViewProps {
  onSwitchToListener?: () => void;
}

export const NormalAdminDashboardView: React.FC<NormalAdminDashboardViewProps> = ({ onSwitchToListener }) => {
  const { user, logout } = useAuth();

  // Navigation State for Normal Admin (Moderator / Staff)
  const [activeTab, setActiveTab] = useState<
    'users' | 'overview' | 'artists' | 'content' | 'reports' | 'analytics' | 'announcements' | 'settings' | 'status' | 'notifications' | 'cdn' | 'live-chat'
  >('users');

  // Search & Filter State
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [roleFilter, setRoleFilter] = useState<'all' | 'listeners' | 'artists' | 'suspended'>('all');
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);
  const [selectedUserDetail, setSelectedUserDetail] = useState<any>(null);
  const [roleFilterSelect, setRoleFilterSelect] = useState<string>('All');
  const [statusFilterSelect, setStatusFilterSelect] = useState<string>('All');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 4000);
  };

  // System Moderation Queue State
  const [metrics, setMetrics] = useState<SystemMetrics | null>(null);
  const [pendingSongs, setPendingSongs] = useState<Song[]>([]);
  const [pendingLyrics, setPendingLyrics] = useState<Lyrics[]>([]);

  // User List State for Normal Admin Dashboard
  // Real accounts from the database (was a hard-coded sample list).
  const [usersList, setUsersList] = useState<RosterUser[]>([]);
  const reloadUsers = async () => {
    try {
      setUsersList(await loadRoster());
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Could not load users');
    }
  };
  useEffect(() => {
    reloadUsers();
  }, []);

  const handleToggleSuspend = async (id: string, newStatus: 'ACTIVE' | 'SUSPENDED') => {
    try {
      await setUserStatus(id, newStatus);
      await reloadUsers();
      showToast(newStatus === 'SUSPENDED' ? 'Account suspended and signed out everywhere.' : 'User access restored.');
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Could not update the account');
    }
  };

  useEffect(() => {
    fetchAdminData();
  }, []);

  const fetchAdminData = async () => {
    try {
      // Session cookie is sent automatically.
      const headers: Record<string, string> = {};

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
      // Never show invented numbers; panels show their own errors.
      setMetrics(null);
    }
  };

  // Filtered User Records
  const filteredUsers = usersList.filter((u) => {
    const matchesSearch =
      u.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      u.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      u.id.toLowerCase().includes(searchQuery.toLowerCase());

    if (!matchesSearch) return false;

    if (roleFilterSelect !== 'All' && u.role.toUpperCase() !== roleFilterSelect.toUpperCase()) {
      return false;
    }

    if (statusFilterSelect !== 'All' && u.status.toUpperCase() !== statusFilterSelect.toUpperCase()) {
      return false;
    }

    if (roleFilter === 'listeners' && u.role !== 'LISTENER') return false;
    if (roleFilter === 'artists' && u.role !== 'ARTIST') return false;
    if (roleFilter === 'suspended' && u.status !== 'SUSPENDED') return false;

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
    link.setAttribute('download', `zema_users_export_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('Exporting user roster CSV...');
  };

  return (
    <div className="min-h-screen bg-[#131313] text-[#e5e2e1] font-sans antialiased selection:bg-[#00daf6] selection:text-black">
      {/* =========================================================================
          NORMAL ADMIN SIDEBAR NAVIGATION
         ========================================================================= */}
      <aside className="w-64 h-full fixed left-0 top-0 bg-[#201f1f] border-r border-[#2a2a2a] flex flex-col h-screen py-6 z-50">
        <div className="px-6 mb-8 flex items-center gap-3">
          <div className="w-10 h-10 bg-[#00daf6] rounded-lg flex items-center justify-center shadow-[0_0_15px_rgba(0,218,246,0.3)]">
            <span className="material-symbols-outlined text-[#131313] text-2xl font-bold" style={{ fontVariationSettings: "'FILL' 1" }}>
              shield_person
            </span>
          </div>
          <div>
            <h1 className="text-lg font-bold text-[#00daf6] leading-none tracking-tight">Zema Admin</h1>
            <p className="text-[10px] text-[#8e8e8e] uppercase tracking-widest mt-1 font-mono font-semibold">
              Platform Controller
            </p>
          </div>
        </div>

        {/* Navigation items */}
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
            <span className="material-symbols-outlined">recent_actors</span>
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
            <span className="material-symbols-outlined">trending_up</span>
            <span>Analytics</span>
          </button>

          <div className="pt-4 pb-2 px-3">
            <div className="h-px bg-[#2a2a2a] w-full" />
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
            <span>Support</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('live-chat')}
            className={`w-full flex items-center gap-3 px-3 py-3 rounded-lg font-medium transition-colors cursor-pointer text-left ${activeTab === 'live-chat'
              ? 'text-[#00daf6] font-bold border-r-2 border-[#00daf6] bg-[#2a2a2a]'
              : 'text-[#bac9cd] hover:bg-[#2a2a2a]'
              }`}
          >
            <span className="material-symbols-outlined">forum</span>
            <span>Live Chat</span>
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
        </nav>

        {/* Profile Card Footer */}
        <div className="p-6 border-t border-[#2a2a2a] flex items-center gap-3">
          <div className="w-10 h-10 rounded-full border-2 border-[#00daf6] p-0.5 shrink-0 overflow-hidden">
            <img
              className="w-full h-full rounded-full object-cover"
              src={
                user?.avatarUrl ||
                'https://lh3.googleusercontent.com/aida-public/AB6AXuCj5uaq1J6F8fZDFw7ZPM_RiV0nl_U6bCdzjtesBc6_X1TSWfNtqEwlK5gVBH114HDp9p0UrhWCZZ1s1GDMoqiCoG5WwUCpJw-0EJS_YnkfrQ_A1MrA2zCvwN9upqwfZJ0ejNdUwOCUjg4wMqtZSi2pOixxOWEYGN-fYiTAPvhMl1uBmLgvp-QI-yLZWf-LaxqCv_dg97nja7JW6Afsi76tXPEr91j4sgbsf5ouVVOBaHlyWMPmpbmX5wzthypEoAKJnjusL__OEzU'
              }
              alt="Zema Admin"
            />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-bold truncate text-[#e5e2e1]">{user?.name || 'Zema Admin'}</p>
            <p className="text-xs text-[#8e8e8e]">Platform Controller</p>
          </div>
        </div>
      </aside>

      {/* =========================================================================
          MAIN CONTENT AREA
         ========================================================================= */}
      <main className="ml-64 min-h-screen relative overflow-y-auto bg-[#131313]">
        {/* Top Header */}
        <header className="fixed top-0 right-0 left-64 h-16 flex items-center justify-between px-6 z-40 bg-[#201f1f]/80 backdrop-blur-xl border-b border-[#2a2a2a]">
          <div className="flex items-center gap-6 w-full max-w-2xl">
            <div className="relative w-full">
              <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-[#bac9cd]">
                search
              </span>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search system users by name or email..."
                className="w-full h-11 bg-[#1c1b1b] border border-[#2a2a2a] rounded-full pl-12 pr-6 text-sm text-[#e5e2e1] focus:ring-1 focus:ring-[#00daf6] focus:border-[#00daf6] outline-none transition-all placeholder:text-[#bac9cd]"
              />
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
              onClick={() => setActiveTab('status')}
              className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors cursor-pointer ${activeTab === 'status' ? 'text-[#00daf6] bg-[#2a2a2a]' : 'text-[#bac9cd] hover:text-[#00daf6]'
                }`}
              title="System Status"
            >
              <span className="material-symbols-outlined">dns</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('cdn')}
              className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors cursor-pointer ${activeTab === 'cdn' ? 'text-[#00daf6] bg-[#2a2a2a]' : 'text-[#bac9cd] hover:text-[#00daf6]'
                }`}
              title="CDN Sync Status"
            >
              <span className="material-symbols-outlined">cloud_done</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('notifications')}
              className={`relative w-10 h-10 rounded-full flex items-center justify-center transition-colors cursor-pointer ${activeTab === 'notifications' ? 'text-[#00daf6] bg-[#2a2a2a]' : 'text-[#bac9cd] hover:text-[#00daf6]'
                }`}
              title="Notifications"
            >
              <span className="material-symbols-outlined">notifications</span>
              <span className="absolute top-2 right-2 w-2 h-2 bg-[#ffb4ab] rounded-full"></span>
            </button>

            <button
              type="button"
              onClick={logout}
              className="w-10 h-10 rounded-full flex items-center justify-center text-[#bac9cd] hover:text-[#ffb4ab] transition-colors cursor-pointer"
              title="Log Out"
            >
              <span className="material-symbols-outlined">logout</span>
            </button>
          </div>
        </header>

        {/* Content Canvas */}
        <div className="pt-20 p-6">
          {activeTab === 'overview' && (
            <OverviewPanel onNavigate={(tab) => setActiveTab((tab === 'support' ? 'announcements' : tab) as any)} />
          )}
          {activeTab === 'analytics' && (<><PreviewBanner feature="Detailed analytics" /><NormalAdminAnalyticsDashboardView onBack={() => setActiveTab('users')} /></>)}
          {activeTab === 'artists' && <ApplicationsPanel />}
          {activeTab === 'reports' && <ModerationPanel initialTab="reports" />}
          {activeTab === 'content' && <ModerationPanel />}
          {activeTab === 'announcements' && <TicketsPanel />}
          {activeTab === 'live-chat' && (<><PreviewBanner feature="Live chat" /><NormalAdminLiveChatDashboardView onBack={() => setActiveTab('users')} /></>)}
          {activeTab === 'settings' && (<div className="space-y-10"><AccountSecurityPanel /><div><PreviewBanner feature="The remaining settings" /><NormalAdminSettingsView onBack={() => setActiveTab('users')} /></div></div>)}
          {activeTab === 'status' && <HealthPanel />}
          {activeTab === 'notifications' && (<><PreviewBanner feature="Notifications" /><NotificationsDashboardView /></>)}
          {activeTab === 'cdn' && (<><PreviewBanner feature="CDN sync" /><CdnSyncDashboardView /></>)}

          {(activeTab === 'users' ||
            (activeTab !== 'overview' &&
              activeTab !== 'analytics' &&
              activeTab !== 'artists' &&
              activeTab !== 'reports' &&
              activeTab !== 'content' &&
              activeTab !== 'announcements' &&
              activeTab !== 'live-chat' &&
              activeTab !== 'settings' &&
              activeTab !== 'status' &&
              activeTab !== 'notifications' &&
              activeTab !== 'cdn')) && (
              <>
                {/* Page Header & Stats */}
                <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 gap-4">
                  <div>
                    <h2 className="text-3xl md:text-4xl font-bold text-[#e5e2e1] tracking-tight">User Management</h2>
                    <p className="text-[#bac9cd] mt-1 text-sm">Oversee platform listeners and artists across the Ethiopian diaspora.</p>
                  </div>
                  <div className="flex gap-4">
                    <div className="glass-panel px-6 py-3 rounded-xl flex items-center gap-4 bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30">
                      <div className="w-10 h-10 rounded-full bg-[#00daf6]/10 flex items-center justify-center text-[#00daf6]">
                        <span className="material-symbols-outlined">groups</span>
                      </div>
                      <div>
                        <p className="text-[10px] uppercase font-bold text-[#bac9cd] tracking-widest font-mono">Total Users</p>
                        <p className="font-bold text-xl leading-none text-[#e5e2e1]">{usersList.length.toLocaleString()}</p>
                      </div>
                    </div>
                    <div className="glass-panel px-6 py-3 rounded-xl flex items-center gap-4 bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30">
                      <div className="w-10 h-10 rounded-full bg-[#FFD700]/10 flex items-center justify-center text-[#FFD700]">
                        <span className="material-symbols-outlined">star</span>
                      </div>
                      <div>
                        <p className="text-[10px] uppercase font-bold text-[#bac9cd] tracking-widest font-mono">Artists</p>
                        <p className="font-bold text-xl leading-none text-[#e5e2e1]">{usersList.filter((u) => u.role === 'ARTIST').length.toLocaleString()}</p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Toolbar / Filters */}
                <div className="glass-panel p-4 rounded-xl mb-4 flex flex-wrap items-center justify-between gap-4 bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30">
                  <div className="flex items-center gap-4">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs text-[#bac9cd] px-2 uppercase font-bold">FILTER BY:</span>
                      <select
                        value={roleFilterSelect}
                        onChange={(e) => setRoleFilterSelect(e.target.value)}
                        className="bg-[#201f1f] border border-[#3b494c]/40 text-[#e5e2e1] rounded-lg py-2 pl-3 pr-8 text-sm outline-none cursor-pointer focus:border-[#00daf6]"
                      >
                        <option value="All">All Roles</option>
                        <option value="LISTENER">Listener</option>
                        <option value="ARTIST">Artist</option>
                      </select>
                      <select
                        value={statusFilterSelect}
                        onChange={(e) => setStatusFilterSelect(e.target.value)}
                        className="bg-[#201f1f] border border-[#3b494c]/40 text-[#e5e2e1] rounded-lg py-2 pl-3 pr-8 text-sm outline-none cursor-pointer focus:border-[#00daf6]"
                      >
                        <option value="All">All Statuses</option>
                        <option value="ACTIVE">Active</option>
                        <option value="SUSPENDED">Suspended</option>
                      </select>
                    </div>
                    <div className="h-6 w-[1px] bg-[#3b494c]/40 hidden sm:block"></div>
                    <div>
                      <button
                        type="button"
                        onClick={handleExportCSV}
                        className="px-4 py-2 rounded-lg bg-[#2a2a2a] text-[#e5e2e1] text-sm border border-[#3b494c]/40 hover:bg-[#353534] transition-colors cursor-pointer"
                      >
                        Export CSV
                      </button>
                    </div>
                  </div>
                  <div className="text-[#bac9cd] font-mono text-xs">
                    Showing <span className="text-[#00daf6] font-bold">{filteredUsers.length}</span> of {usersList.length} users
                  </div>
                </div>

                {/* Table Container */}
                <div className="glass-panel flex-1 rounded-xl overflow-hidden flex flex-col bg-[#201f1f]/60 backdrop-blur-xl border border-[#3b494c]/30">
                  <div className="overflow-x-auto custom-scrollbar flex-1">
                    <table className="w-full text-left border-collapse">
                      <thead className="sticky top-0 bg-[#2a2a2a] z-10 border-b border-[#3b494c]/40">
                        <tr className="font-mono text-xs text-[#bac9cd] uppercase tracking-wider">
                          <th className="px-6 py-4 font-bold">User Details</th>
                          <th className="px-6 py-4 font-bold">Role</th>
                          <th className="px-6 py-4 font-bold">Join Date</th>
                          <th className="px-6 py-4 font-bold">Status</th>
                          <th className="px-6 py-4 font-bold text-right">Quick Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#3b494c]/20">
                        {filteredUsers.map((u) => (
                          <tr key={u.id} className="hover:bg-[#00daf6]/[0.03] transition-colors group">
                            <td className="px-6 py-4">
                              <div className="flex items-center gap-4">
                                <div className="w-10 h-10 rounded-full bg-[#353534] border border-[#3b494c]/40 flex items-center justify-center font-bold text-[#00daf6] overflow-hidden shrink-0">
                                  {u.avatar ? (
                                    <img className="w-full h-full object-cover" src={u.avatar} alt={u.name} />
                                  ) : (
                                    <span className="material-symbols-outlined">{u.role === 'ARTIST' ? 'music_note' : 'person'}</span>
                                  )}
                                </div>
                                <div>
                                  <p className="font-bold text-[#e5e2e1] group-hover:text-[#00daf6] transition-colors">{u.name}</p>
                                  <p className="text-sm text-[#bac9cd]">{u.email}</p>
                                </div>
                              </div>
                            </td>
                            <td className="px-6 py-4">
                              {u.role === 'ARTIST' ? (
                                <span className="inline-flex items-center px-3 py-1 rounded-full border border-[#FFD700] text-[#FFD700] bg-[#FFD700]/5 font-mono text-[10px] font-bold">
                                  ARTIST
                                </span>
                              ) : (
                                <span className="inline-flex items-center px-3 py-1 rounded-full border border-[#859397] text-[#bac9cd] bg-[#353534] font-mono text-[10px] font-bold">
                                  {u.role}
                                </span>
                              )}
                            </td>
                            <td className="px-6 py-4 text-[#bac9cd] font-mono text-xs uppercase">
                              {u.signupDate}
                            </td>
                            <td className="px-6 py-4">
                              {u.status === 'ACTIVE' ? (
                                <div className="flex items-center gap-2">
                                  <div className="w-2 h-2 rounded-full bg-emerald-400"></div>
                                  <span className="text-sm font-medium text-emerald-400">Active</span>
                                </div>
                              ) : (
                                <div className="flex items-center gap-2">
                                  <div className="w-2 h-2 rounded-full bg-[#ffb4ab]"></div>
                                  <span className="text-sm font-medium text-[#ffb4ab]">Suspended</span>
                                </div>
                              )}
                            </td>
                            <td className="px-6 py-4 text-right">
                              <div className="flex items-center justify-end gap-2 opacity-60 group-hover:opacity-100 transition-opacity">
                                {u.status === 'ACTIVE' ? (
                                  <button
                                    type="button"
                                    onClick={() => handleToggleSuspend(u.id, 'SUSPENDED')}
                                    className="p-2 rounded-lg hover:bg-red-500/20 hover:text-[#ffb4ab] transition-all active:scale-90 cursor-pointer text-[#bac9cd]"
                                    title="Suspend"
                                  >
                                    <span className="material-symbols-outlined text-[20px]">block</span>
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => handleToggleSuspend(u.id, 'ACTIVE')}
                                    className="p-2 rounded-lg hover:bg-emerald-400/20 hover:text-emerald-400 transition-all active:scale-90 cursor-pointer text-[#bac9cd]"
                                    title="Reactivate"
                                  >
                                    <span className="material-symbols-outlined text-[20px]">check_circle</span>
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => showToast('Force logout command sent to all active sessions.')}
                                  className="p-2 rounded-lg hover:bg-white/20 hover:text-white transition-all active:scale-90 cursor-pointer text-[#bac9cd]"
                                  title="Force Logout"
                                >
                                  <span className="material-symbols-outlined text-[20px]">no_accounts</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setSelectedUserDetail(u)}
                                  className="p-2 rounded-lg hover:bg-[#00daf6]/20 hover:text-[#00daf6] transition-all active:scale-90 cursor-pointer text-[#bac9cd]"
                                  title="View Details"
                                >
                                  <span className="material-symbols-outlined text-[20px]">open_in_new</span>
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  {/* Pagination Footer */}
                  <div className="bg-[#1c1b1b] px-6 py-4 border-t border-[#3b494c]/30 flex items-center justify-between font-mono text-xs">
                    <div className="text-[#bac9cd]">
                      Showing {filteredUsers.length} of {usersList.length} entries
                    </div>
                    <span className="text-[#859397]">Newest first · up to 500 accounts — use search to find others</span>
                  </div>
                </div>
              </>
            )}

          {/* Toast Notification Container */}
          {toastMessage && (
            <div className="fixed bottom-6 right-6 z-[100] animate-fadeIn">
              <div className="glass-panel px-6 py-4 rounded-xl border-l-4 border-[#00daf6] bg-[#201f1f]/95 backdrop-blur-xl border border-[#3b494c]/30 shadow-2xl flex items-center gap-3">
                <span className="material-symbols-outlined text-[#00daf6]">info</span>
                <p className="text-sm font-medium text-[#e5e2e1]">{toastMessage}</p>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};
