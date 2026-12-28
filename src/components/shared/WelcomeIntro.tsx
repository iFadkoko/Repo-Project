'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import BlurText from '@/components/shared/BlurText';

const INTRO_DONE_EVENT = 'my-repo-intro-done';
const HOLD_AFTER_COMPLETE_MS = 1100;
const FADE_OUT_MS = 350;

declare global {
  interface Window {
    __myRepoIntroDone?: boolean;
  }
}

const WELCOME_MESSAGE =
  "Thank you for visiting my website. I truly appreciate your interest and the time you've taken to visit.";

export function WelcomeIntro() {
  const [mounted, setMounted] = useState(true);
  const [fadingOut, setFadingOut] = useState(false);
  const dismissedRef = useRef(false);
  const holdTimerRef = useRef<number | null>(null);
  const unmountTimerRef = useRef<number | null>(null);

  const dismiss = useCallback(() => {
    if (dismissedRef.current) return;
    dismissedRef.current = true;

    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }

    window.__myRepoIntroDone = true;
    window.dispatchEvent(new CustomEvent(INTRO_DONE_EVENT));
    setFadingOut(true);

    unmountTimerRef.current = window.setTimeout(() => {
      setMounted(false);
    }, FADE_OUT_MS);
  }, []);

  const handleAnimationComplete = useCallback(() => {
    if (dismissedRef.current) return;
    holdTimerRef.current = window.setTimeout(() => {
      dismiss();
    }, HOLD_AFTER_COMPLETE_MS);
  }, [dismiss]);

  useEffect(() => {
    if (window.__myRepoIntroDone) {
      setMounted(false);
      window.dispatchEvent(new CustomEvent(INTRO_DONE_EVENT));
      return;
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        dismiss();
      }
    };

    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      if (holdTimerRef.current !== null) {
        window.clearTimeout(holdTimerRef.current);
      }
      if (unmountTimerRef.current !== null) {
        window.clearTimeout(unmountTimerRef.current);
      }
    };
  }, [dismiss]);

  if (!mounted) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Welcome"
      onClick={dismiss}
      className={`fixed inset-0 z-[100] flex cursor-pointer items-center justify-center bg-black px-6 transition-opacity duration-[350ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${fadingOut ? 'pointer-events-none opacity-0' : 'opacity-100'
        }`}
    >
      <BlurText
        text={WELCOME_MESSAGE}
        effect="blur"
        animateBy="words"
        direction="top"
        staggerFrom="start"
        trigger="load"
        delay={95}
        stepDuration={0.35}
        blur={10}
        distance={36}
        onAnimationComplete={handleAnimationComplete}
        className="max-w-3xl justify-center text-center text-2xl font-medium leading-snug tracking-tight text-white sm:text-3xl md:text-4xl"
      />
    </div>
  );
}
