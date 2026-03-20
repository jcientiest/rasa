'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { authApi } from '@/lib/api';
import { Notification } from '@/types';
import Link from 'next/link';
import toast from 'react-hot-toast';

const ICONS: Record<string,string> = {
  follow:       '👤',
  like:         '♥',
  comment:      '💬',
  lowStock:     '⚠️',
  expiry:       '📅',
  dietReminder: '🥗',
  chefVerified: '✓',
};

export default function NotificationsPage() {
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['notifications'],
    queryFn:  authApi.notifications,
  });

  const markReadMutation = useMutation({
    mutationFn: authApi.markRead,
    onSuccess:  () => { qc.invalidateQueries({ queryKey: ['notifications'] }); toast.success('All marked as read.'); },
  });

  const notifications: Notification[] = data?.data?.data || [];
  const unread = notifications.filter(n => !n.isRead).length;

  const groupByDate = (notifs: Notification[]) => {
    const groups: Record<string, Notification[]> = {};
    notifs.forEach(n => {
      const d = new Date(n.createdAt);
      const today = new Date();
      const yesterday = new Date(today); yesterday.setDate(today.getDate()-1);
      let label = d.toLocaleDateString('en-US', { month: 'long', day: 'numeric' });
      if (d.toDateString() === today.toDateString())     label = 'Today';
      if (d.toDateString() === yesterday.toDateString()) label = 'Yesterday';
      if (!groups[label]) groups[label] = [];
      groups[label].push(n);
    });
    return groups;
  };

  const groups = groupByDate(notifications);

  return (
    <div className="pt-20 min-h-screen px-6 lg:px-12 max-w-2xl mx-auto">
      <div className="py-10 flex items-end justify-between">
        <div>
          <p className="section-label">Inbox</p>
          <h1 className="section-title text-5xl">Notifications</h1>
        </div>
        {unread > 0 && (
          <button onClick={() => markReadMutation.mutate()} className="btn-ghost text-xs">
            Mark all read ({unread})
          </button>
        )}
      </div>

      {isLoading ? (
        <div className="space-y-2">{Array.from({length:6}).map((_,i)=><div key={i} className="skeleton h-16"/>)}</div>
      ) : notifications.length === 0 ? (
        <div className="text-center py-20">
          <p className="font-serif text-4xl text-smoke/30 mb-3">All caught up</p>
          <p className="text-smoke text-sm">No notifications yet</p>
        </div>
      ) : (
        <div className="space-y-8">
          {Object.entries(groups).map(([date, items]) => (
            <div key={date}>
              <p className="text-xs tracking-widest uppercase text-smoke mb-3">{date}</p>
              <div className="space-y-0.5">
                {items.map(n => (
                  <div key={n._id}
                    className={`flex items-start gap-4 p-4 transition-colors ${!n.isRead ? 'bg-saffron/5 border-l-2 border-l-saffron' : 'bg-ash border-l-2 border-l-transparent'}`}>

                    {/* Icon */}
                    <div className={`w-9 h-9 flex items-center justify-center flex-shrink-0 text-sm ${!n.isRead ? 'bg-saffron/15 text-saffron' : 'bg-white/5 text-smoke'}`}>
                      {ICONS[n.type] || '🔔'}
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <p className={`text-sm leading-relaxed ${!n.isRead ? 'text-cream' : 'text-smoke'}`}>{n.message}</p>
                      <p className="text-xs text-smoke/50 mt-1">
                        {new Date(n.createdAt).toLocaleTimeString('en-US', { hour:'2-digit', minute:'2-digit' })}
                      </p>
                    </div>

                    {/* Link */}
                    {n.link && (
                      <Link href={n.link} className="text-xs text-saffron hover:underline flex-shrink-0 mt-1">View →</Link>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
