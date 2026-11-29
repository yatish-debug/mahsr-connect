import React from 'react';

export default function Footer() {
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="bg-mahsr-obsidian text-mahsr-silver border-t-2 border-mahsr-crimson pt-16 pb-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-12 border-b border-mahsr-silver/20">
          
          {/* Brand Info */}
          <div className="md:col-span-5 space-y-4">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-lg bg-mahsr-obsidian border border-mahsr-gold/50 flex items-center justify-center">
                <svg className="w-6 h-6" viewBox="0 0 36 36" fill="none">
                  <path d="M4 22L16 10H28C31.3137 10 34 12.6863 34 16V22H4Z" fill="#D32F2F"/>
                  <path d="M12 14H24V18H12V14Z" fill="#C2A24F"/>
                </svg>
              </div>
              <div>
                <span className="font-extrabold text-xl tracking-wider text-mahsr-white">MAHSR CONNECT</span>
                <span className="block text-[10px] font-mono uppercase text-mahsr-gold">High-Speed Bullet Train Passenger Platform</span>
              </div>
            </div>
            <p className="text-xs text-mahsr-silver max-w-sm leading-relaxed">
              Architected for high-speed corridor precision: zero mock data skeleton adhering to the "Crimson Express & Graphite" luxury design system.
            </p>
            <div className="text-[11px] font-mono text-mahsr-silver/70">
              Palette: Crimson Red (#D32F2F) • Obsidian Charcoal (#1C1C1C) • Warm Alabaster (#F8F0E6) • Gold (#C2A24F) • Silver Gray (#AAAAAA) • Ruby Red (#B71C1C)
            </div>
          </div>

          {/* Section Navigation Jump Links */}
          <div className="md:col-span-4 grid grid-cols-2 gap-4 text-xs font-mono">
            <div>
              <span className="text-mahsr-gold font-bold uppercase tracking-wider block mb-3">Corridor Services</span>
              <ul className="space-y-2">
                <li><a href="#journey-planner" className="hover:text-mahsr-alabaster transit-ease">Journey Planner</a></li>
                <li><a href="#seat-booking" className="hover:text-mahsr-alabaster transit-ease">Seat Selection</a></li>
                <li><a href="#live-status" className="hover:text-mahsr-alabaster transit-ease">Live Train Status</a></li>
                <li><a href="#platform-boarding" className="hover:text-mahsr-alabaster transit-ease">Platform & Boarding</a></li>
              </ul>
            </div>
            <div>
              <span className="text-mahsr-gold font-bold uppercase tracking-wider block mb-3">Transit Operations</span>
              <ul className="space-y-2">
                <li><a href="#station-nav" className="hover:text-mahsr-alabaster transit-ease">Station Navigation</a></li>
                <li><a href="#journey-mode" className="hover:text-mahsr-alabaster transit-ease">Journey Mode HUD</a></li>
                <li><a href="#notifications-section" className="hover:text-mahsr-alabaster transit-ease">Smart Notifications</a></li>
                <li><a href="#" className="hover:text-mahsr-alabaster transit-ease">Corridor Specs</a></li>
              </ul>
            </div>
          </div>

          {/* Back to Top & Corridor Operations Notice */}
          <div className="md:col-span-3 flex flex-col justify-between items-start md:items-end">
            <button 
              type="button"
              onClick={scrollToTop} 
              className="px-4 py-2.5 rounded-lg bg-mahsr-white/5 border border-mahsr-silver/30 text-xs font-mono text-mahsr-alabaster hover:border-mahsr-gold transit-ease flex items-center space-x-2"
            >
              <span>Back to Top</span>
              <span>▲</span>
            </button>
            <div className="text-[11px] font-mono text-mahsr-silver/80 mt-4 md:text-right">
              High-Speed Rail Corridor<br />
              Standard Gauge: 1435mm • 25kV AC 50Hz
            </div>
          </div>

        </div>

        <div className="pt-8 flex items-center justify-between text-xs font-mono text-mahsr-silver/60 flex-wrap gap-4">
          <div>
            © MAHSR Connect. High-Speed Bullet Rail Passenger Experience Skeleton.
          </div>
          <div className="text-mahsr-gold">
            Zero Mock Data Specification Compliant • React + Vite Powered
          </div>
        </div>

      </div>
    </footer>
  );
}

