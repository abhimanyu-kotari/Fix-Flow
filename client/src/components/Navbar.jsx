import React, { useState, useEffect, useRef } from 'react';
import { useLanguage } from '../context/LanguageContext';

export default function Navbar({
  portal,
  shopToken,
  workspace,
  repairerProfile,
  customerToken,
  customerSession,
  onShopLogout,
  onCustomerLogout,
  onSwitchPortal
}) {
  const { language, setLanguage, t, supportedLanguages } = useLanguage();
  const [shopMenuOpen, setShopMenuOpen] = useState(false);
  const [custMenuOpen, setCustMenuOpen] = useState(false);
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const navActionsRef = useRef(null);

  useEffect(() => {
    const handleOutside = (e) => {
      if (navActionsRef.current && !navActionsRef.current.contains(e.target)) {
        setLangMenuOpen(false);
        setCustMenuOpen(false);
        setShopMenuOpen(false);
      }
    };
    const handleEsc = (e) => {
      if (e.key === 'Escape') {
        setLangMenuOpen(false);
        setCustMenuOpen(false);
        setShopMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, []);

  const isShopLoggedIn = portal === 'shop' && shopToken && workspace;
  const isCustLoggedIn = portal === 'track' && customerToken;
  const isLoggedIn = isShopLoggedIn || isCustLoggedIn;

  const headerBg = isShopLoggedIn
    ? 'bg-black/95 backdrop-blur-md border-b border-white/10 sticky top-0 z-40 shadow-sm transition-colors duration-300 ff-shop-header'
    : 'bg-black/95 backdrop-blur-md border-b border-white/10 sticky top-0 z-40 shadow-sm transition-colors duration-300';

  const brandTitle = isShopLoggedIn ? 'FixFlow' : (isCustLoggedIn ? 'FixFlow Track' : 'Fix Flow');

  const brandBadge = isShopLoggedIn
    ? { text: 'Shop Workspace', cls: 'text-[10px] font-bold px-2 py-0.5 rounded-full bg-sky-500/20 text-sky-300 border border-sky-400/30' }
    : (isCustLoggedIn
      ? { text: 'Customer Portal', cls: 'text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30' }
      : { text: 'SaaS', cls: 'text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/10 text-neutral-300 border border-white/20' });

  const brandSubtitle = isShopLoggedIn
    ? 'Active Repair Operations Center'
    : (isCustLoggedIn ? 'Real-time Repair Milestone Tracking' : t('brand_subtitle'));

  const currentLangObj = supportedLanguages.find(l => l.code === language) || supportedLanguages[0];

  return (
    <header id="main-header" className={headerBg}>
      <div className={`max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 ${isLoggedIn ? 'h-14' : 'h-16'} flex items-center justify-between`}>

        {/* Brand Logo — black squircle */}
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="flex items-center gap-3 group"
        >
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-zinc-900 to-black border border-white/20 flex items-center justify-center shadow-md shadow-black/30 text-white font-black text-xl tracking-tight transition-transform group-hover:scale-105">
            FF
          </div>
          <div id="header-brand-content">
            <div className="flex items-center gap-2">
              <span id="header-brand-title" className="text-xl font-extrabold tracking-tight text-white transition-colors">
                {brandTitle}
              </span>
              <span id="header-badge" className={brandBadge.cls}>
                {brandBadge.text}
              </span>
            </div>
            <p id="header-subtitle" className="text-[11px] text-neutral-400 -mt-0.5 font-medium">
              {brandSubtitle}
            </p>
          </div>
        </a>

        {/* Animated Appliance Stickers (Mixer, Grinder, Fridge, Fan) */}
        <div
          className="hidden lg:flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-zinc-900/90 border border-white/15 shadow-inner select-none"
          aria-hidden="true"
          title="Mixer • Grinder • Fridge • Fan"
        >
          {/* 1. Stand Mixer */}
          <span className="w-6 h-6 rounded-full bg-white/5 border border-white/10 flex items-center justify-center sticker-wiggle" title="Mixer">
            <svg className="w-3.5 h-3.5 text-white/90" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 19h14" />
              <path d="M7 19v-3a2 2 0 0 1 2-2h7a3 3 0 0 0 3-3V8a3 3 0 0 0-3-3H8a2 2 0 0 0-2 2v1h7" />
              <path d="M10 11v3" />
              <circle cx="10" cy="15.5" r="1.5" />
            </svg>
          </span>

          {/* 2. Grinder / Blender */}
          <span className="w-6 h-6 rounded-full bg-white/5 border border-white/10 flex items-center justify-center sticker-float" style={{ animationDelay: '0.4s' }} title="Grinder">
            <svg className="w-3.5 h-3.5 text-neutral-200" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 3h6l1 2H8l1-2z" />
              <path d="M8 5h8l-1 9H9L8 5z" />
              <path d="M7 14h10l1 5H6l1-5z" />
              <circle cx="12" cy="16.5" r="0.8" fill="currentColor" />
            </svg>
          </span>

          {/* 3. Fridge */}
          <span className="w-6 h-6 rounded-full bg-white/5 border border-white/10 flex items-center justify-center sticker-pulse-cool" title="Fridge">
            <svg className="w-3.5 h-3.5 text-white/90" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <rect x="6" y="3" width="12" height="18" rx="2" />
              <path d="M6 10h12" />
              <path d="M15 6v2" />
              <path d="M15 13v3" />
            </svg>
          </span>

          {/* 4. Fan (spinning blades) */}
          <span className="w-6 h-6 rounded-full bg-white/5 border border-white/10 flex items-center justify-center" title="Fan">
            <svg className="w-3.5 h-3.5 text-neutral-200 sticker-spin-slow" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="2" />
              <path d="M12 10c0-3 2-5 3.5-5S17 6.5 14 9.5" />
              <path d="M14 12c3 0 5 2 5 3.5S17.5 17 14.5 14" />
              <path d="M12 14c0 3-2 5-3.5 5S7 17.5 10 14.5" />
              <path d="M10 12c-3 0-5-2-5-3.5S6.5 7 9.5 10" />
            </svg>
          </span>
        </div>

        {/* Public Landing Navigation Links */}
        {!isLoggedIn && (
          <nav id="landing-nav-links" className="hidden md:flex items-center gap-6 text-xs font-semibold text-white/80">
            <a href="#features-section" className="hover:text-white transition">{t('nav_features')}</a>
            <a href="#showcase-section" className="hover:text-white transition">{t('nav_how_it_works')}</a>
            <a href="#pricing-section" className="hover:text-white transition">{t('nav_pricing')}</a>
          </nav>
        )}

        {/* Right Header Actions */}
        <div id="header-user-area" ref={navActionsRef} className="flex items-center gap-2.5 sm:gap-3">

          {/* Multilingual Selector Dropdown */}
          <div className="relative">
            <button
              id="lang-selector-btn"
              type="button"
              onClick={() => setLangMenuOpen(!langMenuOpen)}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-white text-xs font-medium transition cursor-pointer select-none"
              title={t('select_language')}
            >
              <span className="text-sm">🌐</span>
              <span className="hidden sm:inline font-semibold">{currentLangObj?.nativeName || 'English'}</span>
              <svg className={`w-3 h-3 text-slate-400 transition-transform ${langMenuOpen ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
              </svg>
            </button>

            {langMenuOpen && (
              <div
                id="lang-dropdown-menu"
                className="absolute right-0 mt-2 w-48 max-h-80 overflow-y-auto bg-zinc-900 border border-zinc-700/60 rounded-2xl shadow-2xl p-2 z-50 text-xs backdrop-blur-xl animate-in fade-in zoom-in-95 duration-150"
              >
                <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-neutral-400 border-b border-zinc-800 mb-1">
                  {t('select_language')}
                </div>
                {supportedLanguages.map((l) => (
                  <button
                    key={l.code}
                    type="button"
                    onClick={() => {
                      setLanguage(l.code);
                      setLangMenuOpen(false);
                    }}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-left transition cursor-pointer ${
                      language === l.code
                        ? 'bg-sky-500/20 text-sky-300 font-bold border border-sky-500/30'
                        : 'text-neutral-300 hover:bg-white/5 hover:text-white'
                    }`}
                  >
                    <span>{l.nativeName}</span>
                    <span className="text-[10px] text-neutral-400 font-normal">{l.name}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Not logged in — white Sign In button */}
          {!isLoggedIn && (
            <button
              onClick={() => {
                const el = document.getElementById('public-portal-gateway');
                if (el) el.scrollIntoView({ behavior: 'smooth' });
              }}
              className="bg-white hover:bg-slate-100 text-black font-bold text-xs px-5 py-2 rounded-xl shadow-md transition transform hover:-translate-y-0.5 cursor-pointer"
            >
              {t('nav_sign_in')}
            </button>
          )}
        </div>

      </div>
    </header>
  );
}
