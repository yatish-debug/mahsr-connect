import React, { useState } from 'react';
import { useJourney } from '../context/JourneyContext';

export default function Navbar() {
  const {
    journeyModeActive,
    toggleJourneyMode,
    toggleNotificationsDrawer,
    notifications,
    unreadNotificationsCount,
    isSSEConnected,
  } = useJourney();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 bg-[#1C1C1C] border-b border-[#AAAAAA]/20 shadow-xl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">

          {/* Brand Logo - Boxed with border strictly aligned with reference */}
          <a href="#" className="flex items-center space-x-3 px-3 py-2 rounded-lg bg-[#1C1C1C] border border-[#C2A24F]/50 hover:border-[#D32F2F] transit-ease">
            <div className="w-8 h-8 flex items-center justify-center">
              <svg className="w-7 h-7" viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M4 22L16 10H28C31.3137 10 34 12.6863 34 16V22H4Z" fill="#D32F2F" />
                <path d="M4 22H34V26H4V22Z" fill="#1C1C1C" />
                <path d="M12 14H24V18H12V14Z" fill="#C2A24F" />
                <circle cx="28" cy="18" r="1.5" fill="#F8F0E6" />
                <line x1="2" y1="28" x2="34" y2="28" stroke="#C2A24F" strokeWidth="2" strokeLinecap="round" />
                <line x1="6" y1="31" x2="30" y2="31" stroke="#AAAAAA" strokeWidth="1.5" strokeDasharray="2 3" />
              </svg>
            </div>
            <div className="flex flex-col">
              <div className="flex items-center space-x-1.5 font-mono">
                <span className="font-extrabold text-base tracking-wider text-white font-sans">MAHSR</span>
                <span className="font-light text-base tracking-widest text-[#C2A24F] uppercase">CONNECT</span>
              </div>
              <span className="text-[9px] uppercase font-mono tracking-widest text-[#AAAAAA]">HIGH-SPEED RAIL CORRIDOR</span>
            </div>
          </a>

          {/* Desktop Navigation Anchor Links (Strict PRD Modules A–F) */}
          <nav className="hidden xl:flex items-center space-x-4 lg:space-x-6 font-mono text-xs font-semibold uppercase tracking-wider">
            <a href="#journey-planner" className="text-[#F8F0E6]/90 hover:text-[#C2A24F] transit-ease">PLANNER</a>
            <a href="#seat-booking" className="text-[#F8F0E6]/90 hover:text-[#C2A24F] transit-ease">BOOKING</a>
            <a href="#live-status" className="text-[#F8F0E6]/90 hover:text-[#C2A24F] transit-ease text-center leading-tight">
              LIVE<br />STATUS
            </a>
            <a href="#platform-boarding" className="text-[#F8F0E6]/90 hover:text-[#C2A24F] transit-ease">PLATFORM</a>
            <a href="#station-nav" className="text-[#F8F0E6]/90 hover:text-[#C2A24F] transit-ease">WAYFINDING</a>
            <a href="#journey-mode" className="px-3 py-1.5 rounded border border-[#C2A24F]/50 text-[#C2A24F] hover:bg-[#C2A24F]/10 transit-ease text-center leading-tight">
              JOURNEY<br />MODE
            </a>
          </nav>

          {/* Right Side Utility Controls (Strict Reference Layout) */}
          <div className="flex items-center space-x-3 font-mono">

            {/* Live API / SSE Status Indicator Box */}
            <div id="backend-status-badge" className="hidden sm:flex items-center space-x-2 px-3 py-1.5 rounded-lg bg-[#1C1C1C] border border-[#C2A24F]/50 text-[#C2A24F] text-[10px] leading-tight">
              <span className={`w-1.5 h-3.5 rounded-[1px] ${isSSEConnected ? 'bg-[#C2A24F]' : 'bg-[#AAAAAA]/50'}`}></span>
              <div className="flex flex-col text-left">
                <span>FastAPI: SSE</span>
                <span>Live</span>
              </div>
            </div>

            {/* Mode Quick Toggle Button Box */}
            <button
              id="nav-mode-toggle"
              type="button"
              onClick={toggleJourneyMode}
              className="hidden md:flex items-center space-x-2 px-3 py-1.5 rounded-lg bg-[#1C1C1C] border border-[#C2A24F]/50 text-[#C2A24F] text-[10px] leading-tight hover:border-[#C2A24F] transit-ease"
            >
              <span className={`w-1.5 h-3.5 rounded-[1px] ${journeyModeActive ? 'bg-[#D32F2F]' : 'bg-[#C2A24F]'}`}></span>
              <div className="flex flex-col text-left">
                <span>Mode: {journeyModeActive ? 'In-' : 'Pre-'}</span>
                <span>{journeyModeActive ? 'Transit' : 'Boarding'}</span>
              </div>
            </button>

            {/* Notification Bell Icon (Triggers Module G Drawer) */}
            <button
              type="button"
              onClick={toggleNotificationsDrawer}
              aria-label="Open Notifications"
              className="relative p-2.5 rounded-lg bg-[#1C1C1C] text-[#F8F0E6] hover:text-[#C2A24F] border border-[#AAAAAA]/30 hover:border-[#C2A24F] transit-ease focus:outline-none"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
              </svg>
              {unreadNotificationsCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 bg-[#D32F2F] text-white text-[10px] font-mono font-bold rounded-full flex items-center justify-center border border-[#1C1C1C]">
                  {unreadNotificationsCount}
                </span>
              )}
            </button>

            {/* Mobile Hamburger Toggle */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(prev => !prev)}
              className="xl:hidden p-2 rounded-lg text-[#F8F0E6] border border-[#AAAAAA]/40 hover:text-[#C2A24F] focus:outline-none"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>

          </div>
        </div>

        {/* Mobile Dropdown Navigation */}
        {mobileMenuOpen && (
          <div id="mobile-menu" className="xl:hidden pb-4 pt-2 border-t border-[#AAAAAA]/20">
            <div className="grid grid-cols-2 gap-2">
              <a href="#journey-planner" onClick={() => setMobileMenuOpen(false)} className="px-3 py-2 text-xs font-medium uppercase text-[#F8F0E6] hover:bg-white/5 rounded-md">Planner</a>
              <a href="#seat-booking" onClick={() => setMobileMenuOpen(false)} className="px-3 py-2 text-xs font-medium uppercase text-[#F8F0E6] hover:bg-white/5 rounded-md">Booking</a>
              <a href="#live-status" onClick={() => setMobileMenuOpen(false)} className="px-3 py-2 text-xs font-medium uppercase text-[#F8F0E6] hover:bg-white/5 rounded-md">Live Status</a>
              <a href="#platform-boarding" onClick={() => setMobileMenuOpen(false)} className="px-3 py-2 text-xs font-medium uppercase text-[#F8F0E6] hover:bg-white/5 rounded-md">Platform</a>
              <a href="#station-nav" onClick={() => setMobileMenuOpen(false)} className="px-3 py-2 text-xs font-medium uppercase text-[#F8F0E6] hover:bg-white/5 rounded-md">Wayfinding</a>
              <a href="#journey-mode" onClick={() => setMobileMenuOpen(false)} className="px-3 py-2 text-xs font-medium uppercase text-[#C2A24F] hover:bg-white/5 rounded-md">Journey Mode</a>
            </div>
          </div>
        )}

      </div>
    </header>
  );
}
