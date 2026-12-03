import React, { useEffect, useState } from 'react';

/**
 * A cinematic on-load open: a full-screen black plate with the wordmark. The wordmark fades in,
 * beats once like a pulse (soft teal glow), then flares in a final dark-teal pulse of light
 * and dissolves while the plate fades onto the hero reel.
 *
 * Runs ONCE per browser session (sessionStorage), skipped entirely under prefers-reduced-motion,
 * locks scroll while up, and always self-clears even if a timer is missed.
 */
const SESSION_KEY = 'humantic_intro_shown';

// 'pre' = mounted at the from-state (so the CSS transition has a starting point to animate FROM),
// 'in' = resolved, 'out' = zooming/fading away, 'hidden' = unmounted.
type Phase = 'pre' | 'in' | 'out' | 'hidden';

const IntroSequence: React.FC = () => {
  const [phase, setPhase] = useState<Phase>('hidden');

  useEffect(() => {
    let shown = false;
    try {
      shown = sessionStorage.getItem(SESSION_KEY) === '1';
    } catch {
      shown = false;
    }
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (shown || reduced) return;

    try {
      sessionStorage.setItem(SESSION_KEY, '1');
    } catch {
      /* private mode — fine, it just plays again next visit */
    }

    document.body.style.overflow = 'hidden';
    // Lets the hero film wait for the doors to open before it starts (see FilmHero).
    (window as unknown as { __humanticIntroActive?: boolean }).__humanticIntroActive = true;
    setPhase('pre');

    // two rAFs so the browser paints the 'pre' from-state before we flip to 'in'
    let raf2 = 0;
    const raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => setPhase('in'));
    });

    const tOut = window.setTimeout(() => {
      setPhase('out');
      (window as unknown as { __humanticIntroActive?: boolean }).__humanticIntroActive = false;
      window.dispatchEvent(new Event('humantic-intro-done'));
    }, 2500);
    const tEnd = window.setTimeout(() => {
      setPhase('hidden');
      document.body.style.overflow = '';
    }, 4100);

    return () => {
      cancelAnimationFrame(raf1);
      if (raf2) cancelAnimationFrame(raf2);
      clearTimeout(tOut);
      clearTimeout(tEnd);
      document.body.style.overflow = '';
    };
  }, []);

  if (phase === 'hidden') return null;

  const resolved = phase === 'in' || phase === 'out';
  const isOut = phase === 'out';

  return (
    <div aria-hidden className="fixed inset-0 z-[200] overflow-hidden" style={{ pointerEvents: isOut ? 'none' : 'auto' }}>
      <style>{`
        @keyframes hdPulse {
          0%, 100% { transform: scale(1); text-shadow: 0 0 0 rgba(45,212,191,0); }
          40% { transform: scale(1.07); text-shadow: 0 0 26px rgba(45,212,191,0.7), 0 0 60px rgba(15,118,110,0.5); }
          75% { transform: scale(1); text-shadow: 0 0 4px rgba(45,212,191,0.2); }
        }
        @keyframes hdBurst {
          0% { transform: scale(1); opacity: 1; filter: brightness(1) blur(0); text-shadow: 0 0 10px rgba(45,212,191,0.3); }
          35% { transform: scale(1.06); opacity: 1; filter: brightness(1.3) blur(0); text-shadow: 0 0 18px rgba(45,212,191,0.9), 0 0 48px rgba(15,118,110,0.9), 0 0 110px rgba(17,94,89,0.75); }
          100% { transform: scale(1.1); opacity: 0; filter: brightness(1.5) blur(5px); text-shadow: 0 0 30px rgba(45,212,191,0.8), 0 0 90px rgba(15,118,110,0.8), 0 0 160px rgba(17,94,89,0.6); }
        }
        @keyframes hdFlash {
          0% { transform: translate(-50%, -50%) scale(0.1); opacity: 0; }
          30% { opacity: 0.95; }
          100% { transform: translate(-50%, -50%) scale(4); opacity: 0; }
        }
      `}</style>

      {/* Black plate: fades away while the wordmark zooms through it, so the visitor is pulled
          straight into the hero reel underneath. */}
      <div
        className="absolute inset-0 bg-black transition-opacity duration-[1300ms] ease-[cubic-bezier(0.65,0,0.35,1)]"
        style={{ opacity: isOut ? 0 : 1, transitionDelay: isOut ? '350ms' : '0ms' }}
      />


      {isOut && (
        <span
          className="pointer-events-none absolute left-1/2 top-1/2 h-[60vmin] w-[60vmin] rounded-full"
          style={{
            background: 'radial-gradient(circle, rgba(20,184,166,0.75) 0%, rgba(15,118,110,0.6) 22%, rgba(17,94,89,0.4) 42%, rgba(19,78,74,0.18) 60%, transparent 74%)',
            animation: 'hdFlash 1.3s cubic-bezier(0.22,1,0.36,1) both',
          }}
        />
      )}

      <div className="absolute inset-0 flex flex-col items-center justify-center gap-4">
        {/* Exit: a final brilliant pulse -- the wordmark flares with light and dissolves while a
            burst of teal light opens onto the hero reel. */}
        <div
          style={{ animation: isOut ? 'hdBurst 1.1s cubic-bezier(0.22,1,0.36,1) both' : 'none' }}
        >
          <span
            className="inline-block"
            style={{ animation: phase === 'in' ? 'hdPulse 1.2s ease-in-out 1.1s 1 both' : 'none' }}
          >
            <span
              className="inline-block font-serif text-3xl sm:text-5xl font-extrabold tracking-tight text-white transition-all duration-[1100ms] ease-out"
              style={{
                opacity: resolved ? 1 : 0,
                transform: resolved ? 'translateY(0)' : 'translateY(16px)',
                filter: resolved ? 'blur(0)' : 'blur(12px)',
              }}
            >
              HumanticDigital
            </span>
          </span>
        </div>
        <span
          className="block h-px bg-gradient-to-r from-transparent via-teal-400/80 to-transparent transition-all duration-[1700ms] ease-out"
          style={{ width: phase === 'in' ? '58vw' : phase === 'out' ? '100vw' : '0vw', opacity: isOut ? 0 : 1 }}
        />
      </div>
    </div>
  );
};

export default IntroSequence;
