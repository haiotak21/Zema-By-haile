import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Song, LRCLine } from '../../types';
import { parseLRC } from '../../utils/lrcParser';
import { ArtistUploadView } from '../ArtistUploadView';

interface NotificationsModalOverlayProps {
  onClose: () => void;
  onMarkAllRead: () => void;
  onSelectNotification?: (item: any) => void;
  onViewAllNotifications?: () => void;
}

export const NotificationsModalOverlay: React.FC<NotificationsModalOverlayProps> = ({
  onClose,
  onMarkAllRead,
  onSelectNotification,
  onViewAllNotifications
}) => {
  const [notifications, setNotifications] = React.useState([
    {
      id: 'n1',
      type: 'milestone',
      badge: 'Milestone Reached',
      time: '2h ago',
      title: "'100K Total Streams' achieved",
      description: 'Congratulations! Your discography has surpassed the 100,000 streams mark globally.',
      icon: 'stars',
      badgeBg: 'bg-[#00ddfa]/20 text-[#00daf6]',
      iconBg: 'bg-[#00ddfa]/10 border-[#00ddfa]/30 text-[#00daf6]',
      unread: true
    },
    {
      id: 'n2',
      type: 'lyrics',
      badge: 'Lyric Approval',
      time: '5h ago',
      title: "'Ethereal Drift' lyrics are live",
      description: 'Verified lyrics have been synchronized across all major streaming platforms.',
      icon: 'lyrics',
      badgeBg: 'bg-[#4a4b53]/20 text-[#c6c5cf]',
      iconBg: 'bg-[#4a4b53]/10 border-[#4a4b53]/30 text-[#c6c5cf]',
      unread: true
    },
    {
      id: 'n3',
      type: 'system',
      badge: 'System Alert',
      time: '1d ago',
      title: "'Metadata Mismatch' for 'Neon Horizon'",
      description: 'ISRC conflict detected. Please review your metadata to prevent distribution delays.',
      icon: 'warning',
      badgeBg: 'bg-[#ffb4d5]/20 text-[#ffafd3]',
      iconBg: 'bg-[#ffb4d5]/10 border-[#ffb4d5]/30 text-[#ffafd3]',
      unread: true
    }
  ]);

  const handleMarkAllRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
    onMarkAllRead();
  };

  return (
    <div className="fixed inset-0 z-[120] bg-[#0e0e10]/60 backdrop-blur-md flex items-center justify-center p-4 animate-fadeIn font-body-md">
      {/* Background dismissal area */}
      <div className="absolute inset-0 -z-10 cursor-pointer" onClick={onClose} />

      {/* NOTIFICATION MODAL */}
      <div className="glass-panel w-full max-w-lg rounded-xl glow-cyan flex flex-col shadow-2xl max-h-[calc(100dvh-2rem)] overflow-y-auto bg-[#131315]/80 backdrop-blur-xl border border-white/10 animate-fadeIn">
        {/* Modal Header */}
        <div className="px-6 py-5 border-b border-[#3b494c] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="material-symbols-outlined text-[#00daf6]">notifications</span>
            <h3 className="font-headline-md text-xl font-bold text-[#e5e1e4] tracking-tight">Notifications</h3>
          </div>
          <button
            type="button"
            onClick={handleMarkAllRead}
            className="font-mono text-xs text-[#aef0ff] hover:text-[#00ddfa] transition-colors tracking-widest uppercase px-3 py-1 bg-[#aef0ff]/5 rounded-full border border-[#aef0ff]/20 cursor-pointer"
          >
            Mark all as read
          </button>
        </div>

        {/* Notification List */}
        <div className="custom-scrollbar max-h-[614px] overflow-y-auto divide-y divide-[#3b494c]/40">
          {notifications.map((item) => (
            <div
              key={item.id}
              onClick={() => {
                setNotifications((prev) =>
                  prev.map((n) => (n.id === item.id ? { ...n, unread: false } : n))
                );
                if (onSelectNotification) onSelectNotification(item);
              }}
              className={`group p-6 hover:bg-[#353437]/40 transition-all duration-200 cursor-pointer flex items-start gap-4 ${
                item.unread ? 'bg-[#00ddfa]/5' : ''
              }`}
            >
              <div className={`w-10 h-10 rounded-lg flex items-center justify-center border shrink-0 ${item.iconBg}`}>
                <span
                  className="material-symbols-outlined text-lg"
                  style={{ fontVariationSettings: item.type === 'milestone' || item.type === 'system' ? "'FILL' 1" : "'FILL' 0" }}
                >
                  {item.icon}
                </span>
              </div>
              <div className="flex-1 space-y-1">
                <div className="flex justify-between items-start">
                  <span className={`font-mono text-xs px-2 py-0.5 rounded-full ${item.badgeBg}`}>
                    {item.badge}
                  </span>
                  <span className="font-mono text-xs text-[#bac9cd] opacity-60">{item.time}</span>
                </div>
                <h4 className="font-semibold text-base text-[#e5e1e4]">{item.title}</h4>
                <p className="text-[#bac9cd] text-sm">{item.description}</p>
              </div>
              <span className="material-symbols-outlined text-[#bac9cd] opacity-0 group-hover:opacity-100 transition-opacity">
                chevron_right
              </span>
            </div>
          ))}
        </div>

        {/* Modal Footer */}
        <div className="p-4 bg-[#201f22]/30 flex justify-center border-t border-[#3b494c]/40">
          <button
            type="button"
            onClick={() => {
              onClose();
              if (onViewAllNotifications) onViewAllNotifications();
            }}
            className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-lg bg-[#aef0ff] text-[#00363e] font-bold hover:brightness-110 active:scale-[0.98] transition-all cursor-pointer"
          >
            <span>View All Notifications</span>
            <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
          </button>
        </div>
      </div>
    </div>
  );
};
