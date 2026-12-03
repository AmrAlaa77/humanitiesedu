import React, { useEffect, useState } from 'react';

/**
 * A cinematic on-load open: a full-screen black plate with the wordmark. The wordmark fades in,
 * beats twice like a pulse (glow + soft rings), then flares in a final brilliant pulse of light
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
    }, 3400);
    const tEnd = window.setTimeout(() => {
      setPhase('hidden');
      document.body.style.overflow = '';
    }, 5000);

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
          0%, 100% { transform: scale(1); text-shadow: 0 0 0 rgba(52,211,153,0); }
          15% { transform: scale(1.07); text-shadow: 0 0 28px rgba(52,211,153,0.75), 0 0 60px rgba(34,211,238,0.35); }
          30% { transform: scale(1); text-shadow: 0 0 6px rgba(52,211,153,0.25); }
          45% { transform: scale(1.04); text-shadow: 0 0 20px rgba(52,211,153,0.6), 0 0 44px rgba(34,211,238,0.25); }
          60% { transform: scale(1); text-shadow: 0 0 0 rgba(52,211,153,0); }
        }
        @keyframes hdBurst {
          0% { transform: scale(1); opacity: 1; filter: brightness(1) blur(0); text-shadow: 0 0 10px rgba(52,211,153,0.3); }
          35% { transform: scale(1.06); opacity: 1; filter: brightness(1.8) blur(0); text-shadow: 0 0 18px rgba(255,255,255,0.95), 0 0 48px rgba(52,211,153,0.95), 0 0 110px rgba(34,211,238,0.7); }
          100% { transform: scale(1.1); opacity: 0; filter: brightness(2.2) blur(5px); text-shadow: 0 0 30px rgba(255,255,255,0.9), 0 0 90px rgba(52,211,153,0.8), 0 0 160px rgba(34,211,238,0.6); }
        }
        @keyframes hdFlash {
          0% { transform: translate(-50%, -50%) scale(0.1); opacity: 0; }
          30% { opacity: 0.95; }
          100% { transform: translate(-50%, -50%) scale(4); opacity: 0; }
        }
        @keyframes hdRing {
          0% { transform: translate(-50%, -50%) scale(0.4); opacity: 0.55; }
          100% { transform: translate(-50%, -50%) scale(2.6); opacity: 0; }
        }
      `}</style>

      {/* Black plate: fades away while the wordmark zooms through it, so the visitor is pulled
          straight into the hero reel underneath. */}
      <div
        className="absolute inset-0 bg-black transition-opacity duration-[1300ms] ease-[cubic-bezier(0.65,0,0.35,1)]"
        style={{ opacity: isOut ? 0 : 1, transitionDelay: isOut ? '350ms' : '0ms' }}
      />

      {/* Pulse rings: a soft heartbeat glow radiating from the wordmark. */}
      {phase === 'in' && (
        <>
          <span
            className="pointer-events-none absolute left-1/2 top-1/2 h-[38vmin] w-[38vmin] rounded-full border border-emerald-400/40"
            style={{ animation: 'hdRing 1.1s ease-out 1.1s 2 both' }}
          />
          <span
            className="pointer-events-none absolute left-1/2 top-1/2 h-[38vmin] w-[38vmin] rounded-full bg-emerald-400/10 blur-2xl"
            style={{ animation: 'hdRing 1.1s ease-out 1.2s 2 both' }}
          />
        </>
      )}

      {isOut && (
        <span
          className="pointer-events-none absolute left-1/2 top-1/2 h-[60vmin] w-[60vmin] rounded-full"
          style={{
            background: 'radial-gradient(circle, rgba(255,255,255,0.95) 0%, rgba(167,243,208,0.7) 18%, rgba(52,211,153,0.45) 38%, rgba(34,211,238,0.18) 58%, transparent 72%)',
            animation: 'hdFlash 1.3s cubic-bezier(0.22,1,0.36,1) both',
          }}
        />
      )}

      <div className="absolute inset-0 flex flex-col items-center justify-center gap-4">
        {/* Exit: a final brilliant pulse -- the wordmark flares with light and dissolves while a
            burst of emerald light opens onto the hero reel. */}
        <div
          style={{ animation: isOut ? 'hdBurst 1.1s cubic-bezier(0.22,1,0.36,1) both' : 'none' }}
        >
          <span
            className="inline-block"
            style={{ animation: phase === 'in' ? 'hdPulse 1.1s ease-in-out 1.1s 2 both' : 'none' }}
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
          className="block h-px bg-gradient-to-r from-transparent via-emerald-400/80 to-transparent transition-all duration-[1700ms] ease-out"
          style={{ width: phase === 'in' ? '58vw' : phase === 'out' ? '100vw' : '0vw', opacity: isOut ? 0 : 1 }}
        />
      </div>
    </div>
  );
};

export default IntroSequence;
