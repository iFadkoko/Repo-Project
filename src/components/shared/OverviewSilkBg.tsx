'use client';

import { useEffect, useState } from 'react';
import Silk from '@/components/shared/Silk';

const INTRO_DONE_EVENT = 'my-repo-intro-done';
const FALLBACK_TIMEOUT_MS = 8000;

interface OverviewSilkBgProps {
  /** Extra dark scrim opacity in percent (0-100), e.g. 75 for 75% darker */
  dim?: number;
}

export function OverviewSilkBg({ dim = 0 }: OverviewSilkBgProps) {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (window.__myRepoIntroDone) {
      setReady(true);
      return;
    }

    const handleDone = () => {
      setReady(true);
    };

    window.addEventListener(INTRO_DONE_EVENT, handleDone, { once: true });
    const fallbackTimer = window.setTimeout(handleDone, FALLBACK_TIMEOUT_MS);

    return () => {
      window.removeEventListener(INTRO_DONE_EVENT, handleDone);
      window.clearTimeout(fallbackTimer);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-0 overflow-hidden bg-[#0A0814]"
    >
      {ready && (
        <Silk
          color="#5227FF"
          sheenColor="#ffffff"
          speed={5}
          scale={1}
          rotation={0}
          sheen={0.5}
          depth={0.5}
          glow={0.3}
          noiseIntensity={0}
          mouseInteraction
          clickRipple
          intro
          dpr={1}
          maxFps={36}
        />
      )}
      {/* Subtle bottom-left vignette for crisp text readability */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/65 via-black/15 to-black/20" />
      {dim > 0 && (
        <div
          className="pointer-events-none absolute inset-0 bg-black"
          style={{ opacity: Math.min(1, Math.max(0, dim / 100)) }}
        />
      )}
    </div>
  );
}
