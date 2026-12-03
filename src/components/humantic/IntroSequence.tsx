import React, { useEffect, useState } from 'react';

/**
 * A quiet, elegant on-load open: the wordmark's letters settle in one by one out of a soft blur,
 * a fine hairline draws beneath, then the word gently breathes outward and fades while the black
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

  const resolved = phase === 'in' || phase === 'out';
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
        {/* Letters settle in one by one out of a soft blur; on exit the word gently breathes
            outward (a touch of extra letter-spacing) and fades. No glow, no flash. */}
        <span
          className="font-serif text-3xl sm:text-5xl font-semibold text-white transition-all duration-[1100ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
          style={{
            letterSpacing: isOut ? '0.08em' : '-0.01em',
            opacity: isOut ? 0 : 1,
            transform: isOut ? 'translateY(-6px)' : 'translateY(0)',
          }}
        >
          {word.split('').map((ch, i) => (
            <span
              key={i}
              className="inline-block transition-all duration-[900ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
              style={{
                opacity: resolved ? 1 : 0,
                filter: resolved ? 'blur(0)' : 'blur(8px)',
                transform: resolved ? 'translateY(0)' : 'translateY(10px)',
                transitionDelay: isOut ? '0ms' : `${200 + i * 55}ms`,
              }}
            >
              {ch}
            </span>
          ))}
        </span>
        <span
          className="block h-px bg-gradient-to-r from-transparent via-white/40 to-transparent transition-all duration-[1400ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
          style={{
            width: resolved ? '22vw' : '0vw',
            opacity: isOut ? 0 : 1,
            transitionDelay: isOut ? '0ms' : '700ms',
          }}
        />
      </div>
    </div>
  );
};

export default IntroSequence;
