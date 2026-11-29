import React from 'react';
import { useJourney } from '../context/JourneyContext';

export default function Hero() {
  const { t, predictiveDelay } = useJourney();

  return (
    <div className="relative pt-12 pb-16 overflow-hidden">
      {/* Top Corridor Status Pill */}
      <div className="flex items-center justify-between flex-wrap gap-4 mb-8">
        <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-lg border border-mahsr-gold/40 bg-mahsr-obsidian text-mahsr-gold text-xs font-mono tracking-wider">
          <span className={`w-2 h-2 rounded-full ${predictiveDelay.status === 'NOMINAL' ? 'bg-mahsr-gold' : 'bg-mahsr-ruby'}`}></span>
          <span>{predictiveDelay.status === 'NOMINAL' ? t('corridorPill') : t('predictiveCongestionWarn')}</span>
        </div>
        <div className="flex items-center space-x-4 text-xs font-mono text-mahsr-silver">
          <span>{t('corridorLine')}</span>
        </div>
      </div>

      {/* Hero Header Typography */}
      <div className="max-w-4xl mb-12">
        <div className="flex items-center space-x-3 mb-3">
          <div className="h-0.5 w-12 bg-mahsr-crimson"></div>
          <span className="text-xs font-semibold tracking-wider text-mahsr-gold font-mono uppercase">{t('heroTag')}</span>
        </div>
        <h1 className="text-3xl sm:text-5xl lg:text-6xl font-bold text-mahsr-white tracking-tight leading-tight">
          {t('heroTitle1')} <br className="hidden sm:inline" />
          <span className="text-mahsr-alabaster">{t('heroTitle2')}</span>
        </h1>
        <p className="mt-4 text-base sm:text-lg text-mahsr-silver max-w-2xl font-normal leading-relaxed">
          {t('heroDesc')}
        </p>

        {/* Metric Badges Row */}
        <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="p-3.5 rounded-lg border border-mahsr-silver/20 bg-mahsr-white/5">
            <span className="block text-[10px] uppercase font-mono text-mahsr-silver">{t('designSpeed')}</span>
            <span className="text-base font-semibold font-mono tabular-nums text-mahsr-gold">320 km/h</span>
          </div>
          <div className="p-3.5 rounded-lg border border-mahsr-silver/20 bg-mahsr-white/5">
            <span className="block text-[10px] uppercase font-mono text-mahsr-silver">{t('voltage')}</span>
            <span className="text-base font-semibold font-mono tabular-nums text-mahsr-alabaster">25 kV AC</span>
          </div>
          <div className="p-3.5 rounded-lg border border-mahsr-silver/20 bg-mahsr-white/5">
            <span className="block text-[10px] uppercase font-mono text-mahsr-silver">{t('safetyTier')}</span>
            <span className="text-base font-semibold font-mono text-mahsr-gold">DS-ATC Dual</span>
          </div>
          <div className="p-3.5 rounded-lg border border-mahsr-silver/20 bg-mahsr-white/5">
            <span className="block text-[10px] uppercase font-mono text-mahsr-silver">{t('accessibility')}</span>
            <span className="text-base font-semibold font-mono text-mahsr-crimson">100% Step-Free</span>
          </div>
        </div>
      </div>
    </div>
  );
}
