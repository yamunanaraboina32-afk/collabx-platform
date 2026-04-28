import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';

/* ─── Background images ─────────────────────────────────────── */
const SLIDES = [
  {
    url: 'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?q=80&w=1920&auto=format&fit=crop',
    alt: 'Creators collaborating',
  },
  {
    url: 'https://images.unsplash.com/photo-1556761175-5973dc0f32e7?q=80&w=1920&auto=format&fit=crop',
    alt: 'Brand team working',
  },
  {
    url: 'https://images.unsplash.com/photo-1600880292203-757bb62b4baf?q=80&w=1920&auto=format&fit=crop',
    alt: 'Content creation studio',
  },
];

const INTERVAL_MS = 4000;
const FADE_MS = 900;

const Hero = () => {
  const [active, setActive] = useState(0);
  const [fading, setFading] = useState(false);

  // Advance to next slide with a cross-fade (no black flash)
  const advance = useCallback(() => {
    setFading(true);
    setTimeout(() => {
      setActive((prev) => (prev + 1) % SLIDES.length);
      setFading(false);
    }, FADE_MS);
  }, []);

  useEffect(() => {
    const timer = setInterval(advance, INTERVAL_MS);
    return () => clearInterval(timer);
  }, [advance]);

  return (
    /* ── Outer shell: full-viewport, clips everything inside ── */
    <section className="relative w-full h-screen overflow-hidden">

      {/* ── Background image layer ─────────────────────────────
           All images sit stacked via z-index; only the active one
           is opacity-100. Transition is purely opacity — zero flash. */}
      <div className="absolute inset-0">
        {SLIDES.map((slide, i) => (
          <img
            key={slide.url}
            src={slide.url}
            alt={slide.alt}
            className="absolute inset-0 w-full h-full object-cover"
            style={{
              opacity: i === active ? 1 : 0,
              transition: `opacity ${FADE_MS}ms ease-in-out`,
              zIndex: i === active ? 1 : 0,
            }}
            // Preload all images so they're ready before they appear
            loading={i === 0 ? 'eager' : 'lazy'}
          />
        ))}
      </div>

      {/* ── Uniform dark overlay ───────────────────────────────
           Single overlay on top of ALL images (z-index: 2).
           Never moves → never flickers. */}
      <div
        className="absolute inset-0 bg-black/55"
        style={{ zIndex: 2 }}
      />

      {/* ── Hero content ───────────────────────────────────────
           z-index: 3 sits above overlay. */}
      <div
        className="relative flex flex-col justify-center h-full px-6 sm:px-12 lg:px-24 max-w-7xl mx-auto"
        style={{ zIndex: 3 }}
      >
        {/* Badge */}
        <span className="inline-flex items-center gap-2 mb-5 px-4 py-1.5 rounded-full bg-violet-600/30 border border-violet-400/40 text-violet-300 text-sm font-semibold w-fit">
          <span className="w-2 h-2 rounded-full bg-violet-400 animate-pulse" />
          Now in Open Beta
        </span>

        {/* Heading */}
        <h1 className="text-5xl sm:text-6xl lg:text-7xl font-extrabold text-white leading-tight tracking-tight max-w-3xl">
          Connect{' '}
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-violet-400 to-fuchsia-400">
            Brands
          </span>{' '}
          with{' '}
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-fuchsia-400 to-pink-400">
            Creators
          </span>
        </h1>

        {/* Subtext */}
        <p className="mt-6 text-lg sm:text-xl text-white/70 max-w-xl leading-relaxed">
          CollabX is the premier marketplace where brands find their perfect
          creator match — and creators land deals that fuel their growth.
        </p>

        {/* CTA Buttons */}
        <div className="mt-10 flex flex-wrap gap-4">
          <Link
            to="/signup"
            className="px-8 py-3.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-bold text-base shadow-lg shadow-violet-700/40 transition-all duration-200 hover:scale-105 active:scale-95"
          >
            Get Started — It's Free
          </Link>
          <Link
            to="/login"
            className="px-8 py-3.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white font-semibold text-base backdrop-blur-sm transition-all duration-200 hover:scale-105 active:scale-95"
          >
            Login
          </Link>
        </div>

        {/* Social proof strip */}
        <div className="mt-12 flex items-center gap-3 text-white/50 text-sm">
          <div className="flex -space-x-2">
            {['bg-violet-500', 'bg-fuchsia-500', 'bg-pink-500', 'bg-indigo-500'].map((c, i) => (
              <div key={i} className={`w-8 h-8 rounded-full ${c} border-2 border-black/40`} />
            ))}
          </div>
          <span>
            Join <span className="text-white font-semibold">12,000+</span> creators &amp; brands already on the platform
          </span>
        </div>
      </div>

      {/* ── Slide indicator dots ───────────────────────────────── */}
      <div
        className="absolute bottom-8 left-1/2 -translate-x-1/2 flex gap-2"
        style={{ zIndex: 3 }}
      >
        {SLIDES.map((_, i) => (
          <button
            key={i}
            onClick={() => setActive(i)}
            aria-label={`Go to slide ${i + 1}`}
            className={`h-1.5 rounded-full transition-all duration-300 ${
              i === active ? 'w-8 bg-violet-400' : 'w-3 bg-white/30 hover:bg-white/60'
            }`}
          />
        ))}
      </div>
    </section>
  );
};

export default Hero;
