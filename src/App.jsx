import React from 'react';
import { JourneyProvider } from './context/JourneyContext';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import JourneyPlanner from './components/JourneyPlanner';
import SeatBooking from './components/SeatBooking';
import LiveTrainStatus from './components/LiveTrainStatus';
import PlatformBoarding from './components/PlatformBoarding';
import StationNavigation from './components/StationNavigation';
import JourneyMode from './components/JourneyMode';
import NotificationsDrawer from './components/NotificationsDrawer';
import JudgeSimulatorDrawer from './components/JudgeSimulatorDrawer';
import Footer from './components/Footer';

export default function App() {
  return (
    <JourneyProvider>
      <div className="min-h-screen bg-mahsr-alabaster text-mahsr-obsidian font-sans antialiased selection:bg-mahsr-crimson selection:text-mahsr-white">

        {/* Sticky Top Navbar (Strict PRD Alignment - Clean & Uncluttered) */}
        <Navbar />

        <main>
          {/* HERO BANNER & JOURNEY PLANNER EMBEDDED CARD */}
          <section className="relative bg-mahsr-obsidian text-mahsr-alabaster pt-12 pb-24 overflow-hidden border-b-2 border-mahsr-crimson">
            {/* Background Aerodynamic Hairline Grid */}
            <div className="absolute inset-0 hero-track-lines opacity-40 pointer-events-none"></div>

            <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <Hero />
              <JourneyPlanner />
            </div>
          </section>

          {/* MODULE B: TICKET & SEAT BOOKING */}
          <SeatBooking />

          {/* MODULE C: LIVE TRAIN STATUS */}
          <LiveTrainStatus />

          {/* MODULE D: PLATFORM & BOARDING INTELLIGENCE */}
          <PlatformBoarding />

          {/* MODULE E: STATION NAVIGATION & WAYFINDING */}
          <StationNavigation />

          {/* MODULE F: JOURNEY MODE COCKPIT HUD + STEP 09 ARRIVAL GUIDANCE */}
          <JourneyMode />

          {/* MODULE G: SMART NOTIFICATIONS FEED & SLIDE-OVER DRAWER */}
          <NotificationsDrawer />
        </main>

        {/* HACKATHON JUDGE SIMULATOR CONTROLLER (PRD SECTION 5 SPECIFICATION) */}
        <JudgeSimulatorDrawer />

        {/* FOOTER */}
        <Footer />

      </div>
    </JourneyProvider>
  );
}
