import React from 'react';
import { useJourney } from '../context/JourneyContext';

export default function NotificationsDrawer() {
  const {
    isNotificationsDrawerOpen,
    toggleNotificationsDrawer,
    notifications,
    setNotifications,
    unreadNotificationsCount,
    markNotificationAsRead,
    markAllNotificationsAsRead,
    cleanupSeconds,
  } = useJourney();

  const handleDeepLink = (deepLink, notifId) => {
    if (notifId) {
      markNotificationAsRead(notifId);
    }
    if (isNotificationsDrawerOpen) {
      toggleNotificationsDrawer();
    }
    if (deepLink) {
      const target = document.querySelector(deepLink);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth' });
      }
    }
  };

  const getCategoryLabel = (category) => {
    switch (category) {
      case 'DEPARTURE_REMINDER':
        return 'Milestone 1 • Departure';
      case 'BOARDING_CALL':
        return 'Milestone 2 • Boarding Call';
      case 'PLATFORM_REASSIGNMENT':
        return 'Milestone 3 • Platform Override';
      case 'ARRIVAL_ALERT':
        return 'Milestone 4 • Arrival Guidance';
      case 'IN_TRANSIT':
      case 'BOARDING_COMPLETE':
        return 'In-Transit Telemetry';
      case 'SCHEDULE_VARIANCE':
        return 'Schedule Variance';
      default:
        return 'Corridor Advisory';
    }
  };

  const getDefaultDeepLink = (category) => {
    switch (category) {
      case 'DEPARTURE_REMINDER':
        return '#station-nav';
      case 'BOARDING_CALL':
      case 'PLATFORM_REASSIGNMENT':
        return '#platform-boarding';
      case 'ARRIVAL_ALERT':
      case 'IN_TRANSIT':
      case 'BOARDING_COMPLETE':
        return '#journey-mode';
      case 'SCHEDULE_VARIANCE':
        return '#live-status';
      default:
        return '#station-nav';
    }
  };

  const getActionLabel = (category) => {
    switch (category) {
      case 'DEPARTURE_REMINDER':
        return 'View Wayfinding';
      case 'BOARDING_CALL':
      case 'PLATFORM_REASSIGNMENT':
        return 'View Platform';
      case 'ARRIVAL_ALERT':
        return 'View Arrival HUD';
      case 'IN_TRANSIT':
      case 'BOARDING_COMPLETE':
        return 'Open Journey Mode';
      case 'SCHEDULE_VARIANCE':
        return 'Check Live Status';
      default:
        return 'Navigate';
    }
  };

  return (
    <>
      {/* SLIDE-OVER DRAWER MODAL ONLY (MODULE G) */}
      {isNotificationsDrawerOpen && (
        <div
          onClick={toggleNotificationsDrawer}
          className="fixed inset-0 bg-mahsr-obsidian/80 z-50 opacity-100 transition-opacity duration-300"
        />
      )}

      <div className={`fixed top-0 right-0 h-full w-full max-w-md bg-mahsr-obsidian text-mahsr-alabaster border-l-2 border-mahsr-gold z-50 transform ${
        isNotificationsDrawerOpen ? 'translate-x-0' : 'translate-x-full'
      } transition-transform duration-300 ease-in-out p-6 overflow-y-auto shadow-2xl flex flex-col justify-between`}>

        <div>
          {/* Drawer Top Bar */}
          <div className="flex items-center justify-between pb-4 mb-6 border-b border-mahsr-silver/30">
            <div className="flex items-center space-x-2">
              <span className="w-2.5 h-2.5 rounded-full bg-mahsr-crimson"></span>
              <div>
                <h3 className="font-bold text-base text-mahsr-white tracking-wide">Smart Notifications</h3>
                <span className="text-[10px] font-mono text-mahsr-gold">
                  {unreadNotificationsCount} unread • Synchronized with Corridor Telemetry
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={toggleNotificationsDrawer}
              className="p-1.5 rounded-lg border border-mahsr-silver/40 text-mahsr-silver hover:text-mahsr-white focus:outline-none"
            >
              ✕
            </button>
          </div>

          {/* Quick Action: Mark All Read */}
          {unreadNotificationsCount > 0 && (
            <div className="mb-4 flex justify-end">
              <button
                type="button"
                onClick={markAllNotificationsAsRead}
                className="text-[11px] font-mono text-mahsr-silver hover:text-mahsr-gold transition-colors underline"
              >
                Mark all as read
              </button>
            </div>
          )}

          {/* Drawer 60-Second Auto-Cleanup Notification Countdown Banner */}
          {cleanupSeconds !== null && cleanupSeconds > 0 && (
            <div className="mb-4 p-3 rounded-lg bg-mahsr-gold/10 border border-mahsr-gold text-mahsr-alabaster flex items-center justify-between text-xs font-mono">
              <div className="flex items-center space-x-2">
                <span className="w-2 h-2 rounded-full bg-mahsr-gold animate-pulse"></span>
                <span className="text-[11px] text-mahsr-gold">Auto-deleting in {cleanupSeconds}s</span>
              </div>
              <div className="w-16 bg-mahsr-white/20 h-1.5 rounded-full overflow-hidden">
                <div 
                  className="bg-mahsr-gold h-full transition-all duration-1000 ease-linear rounded-full"
                  style={{ width: `${(cleanupSeconds / 60) * 100}%` }}
                ></div>
              </div>
            </div>
          )}

          {/* Drawer Notification List */}
          <div className="space-y-3 font-mono">
            {notifications.length === 0 ? (
              <div className="p-6 rounded-xl bg-mahsr-white/5 border border-mahsr-silver/20 text-center text-xs text-mahsr-silver">
                No active notifications.
              </div>
            ) : (
              notifications.map((notif, idx) => {
                const borderAccent = notif.accent_color || (notif.category === 'PLATFORM_REASSIGNMENT' ? '#B71C1C' : '#C2A24F');
                const link = notif.metadata?.deep_link || getDefaultDeepLink(notif.category);

                return (
                  <div
                    key={notif.notification_id || idx}
                    onClick={() => handleDeepLink(link, notif.notification_id)}
                    className="p-4 rounded-xl bg-mahsr-white/5 hover:bg-mahsr-white/10 border-l-4 border-y border-r border-mahsr-silver/20 cursor-pointer transit-ease group"
                    style={{ borderLeftColor: borderAccent }}
                  >
                    <div className="flex items-center justify-between text-[10px] mb-1">
                      <div className="flex items-center space-x-1.5">
                        <span className="font-bold uppercase" style={{ color: borderAccent }}>
                          {getCategoryLabel(notif.category)}
                        </span>
                        {!notif.read && (
                          <span className="w-1.5 h-1.5 rounded-full bg-mahsr-crimson"></span>
                        )}
                      </div>
                      <span className="text-mahsr-silver tabular-nums">
                        {notif.timestamp ? new Date(notif.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Live'}
                      </span>
                    </div>

                    <div className="text-sm font-semibold text-mahsr-white group-hover:text-mahsr-gold transition-colors">
                      {notif.title ? `${notif.title}: ${notif.message}` : notif.message}
                    </div>

                    {notif.description && (
                      <div className="text-xs text-mahsr-silver mt-1 leading-normal font-sans">
                        {notif.description}
                      </div>
                    )}

                    <div className="mt-2.5 pt-2 border-t border-mahsr-silver/10 flex items-center justify-between text-[10px] text-mahsr-gold">
                      <span>Click to open screen</span>
                      <span>→</span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Drawer Bottom Actions */}
        <div className="pt-6 border-t border-mahsr-silver/20">
          <button
            type="button"
            onClick={toggleNotificationsDrawer}
            className="w-full py-2.5 bg-mahsr-crimson hover:bg-mahsr-ruby text-mahsr-white font-mono text-xs font-semibold uppercase tracking-wider rounded-lg transit-ease"
          >
            Close Notifications
          </button>
        </div>

      </div>
    </>
  );
}
