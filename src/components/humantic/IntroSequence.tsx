import React, { useEffect, useState } from 'react';

/**
 * A quiet on-load open: the wordmark fades in softly as one, holds, then fades while the black
 * plate dissolves onto the hero reel.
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
    }, 2700);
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

  const isOut = phase === 'out';
  const word = 'HumanticDigital';

  return (
    <div aria-hidden className="fixed inset-0 z-[200] overflow-hidden" style={{ pointerEvents: isOut ? 'none' : 'auto' }}>
      {/* Quiet black plate that dissolves onto the hero reel. */}
      <div
        className="absolute inset-0 bg-black transition-opacity duration-[1300ms] ease-[cubic-bezier(0.65,0,0.35,1)]"
        style={{ opacity: isOut ? 0 : 1, transitionDelay: isOut ? '250ms' : '0ms' }}
      />

      <div className="absolute inset-0 flex flex-col items-center justify-center gap-5">
        {/* The whole word fades in calmly as one, holds, then fades onto the hero. */}
        <span
          className="font-serif text-3xl sm:text-5xl font-semibold tracking-tight text-white transition-opacity duration-[1200ms] ease-in-out"
          style={{ opacity: phase === 'in' ? 1 : 0 }}
        >
          {word}
        </span>
        <span
          className="block h-px w-[22vw] bg-gradient-to-r from-transparent via-white/30 to-transparent transition-opacity duration-[1200ms] ease-in-out"
          style={{ opacity: phase === 'in' ? 1 : 0 }}
        />
      </div>
    </div>
  );
};

export default IntroSequence;
