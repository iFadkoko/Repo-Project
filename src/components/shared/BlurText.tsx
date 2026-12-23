'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, MotionConfig, type Transition } from 'motion/react';

export type BlurTextEffect = 'blur' | 'fade' | 'scale' | 'slide';
export type BlurTextAnimateBy = 'words' | 'letters';
export type BlurTextDirection = 'top' | 'bottom' | 'left' | 'right';
export type BlurTextStaggerFrom = 'start' | 'end' | 'center' | 'random';
export type BlurTextTrigger = 'inView' | 'load' | 'manual';

export interface BlurTextProps {
  text?: string;
  effect?: BlurTextEffect;
  animateBy?: BlurTextAnimateBy;
  direction?: BlurTextDirection;
  staggerFrom?: BlurTextStaggerFrom;
  trigger?: BlurTextTrigger;
  delay?: number;
  stepDuration?: number;
  loop?: boolean;
  loopDelay?: number;
  blur?: number;
  distance?: number;
  color?: string;
  fromColor?: string;
  focusOnHover?: boolean;
  threshold?: number;
  rootMargin?: string;
  animationFrom?: Record<string, string | number>;
  animationTo?: Array<Record<string, string | number>>;
  easing?: Transition['ease'];
  className?: string;
  onAnimationComplete?: () => void;
}

const buildKeyframes = (
  from: Record<string, string | number>,
  steps: Array<Record<string, string | number>>
): Record<string, Array<string | number>> => {
  const keys = new Set<string>([
    ...Object.keys(from),
    ...steps.flatMap((step) => Object.keys(step)),
  ]);

  const keyframes: Record<string, Array<string | number>> = {};
  keys.forEach((key) => {
    keyframes[key] = [from[key], ...steps.map((step) => step[key])];
  });
  return keyframes;
};

function computeStaggerOrder(
  count: number,
  staggerFrom: BlurTextStaggerFrom
): number[] {
  if (count <= 0) return [];
  const indices = Array.from({ length: count }, (_, i) => i);

  if (staggerFrom === 'start') {
    return indices;
  }
  if (staggerFrom === 'end') {
    return indices.map((i) => count - 1 - i);
  }
  if (staggerFrom === 'center') {
    const center = (count - 1) / 2;
    return indices.map((i) => Math.abs(i - center));
  }
  // Deterministic pseudo-random shuffle so SSR/hydration stays consistent
  const shuffled = [...indices];
  let seed = count * 2654435761;
  for (let i = shuffled.length - 1; i > 0; i--) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const j = seed % (i + 1);
    const tmp = shuffled[i];
    shuffled[i] = shuffled[j];
    shuffled[j] = tmp;
  }
  return shuffled;
}

export default function BlurText({
  text = '',
  effect = 'blur',
  animateBy = 'words',
  direction = 'top',
  staggerFrom = 'start',
  trigger = 'inView',
  delay = 200,
  stepDuration = 0.35,
  loop = false,
  loopDelay = 2000,
  blur = 10,
  distance = 50,
  color,
  fromColor,
  focusOnHover = false,
  threshold = 0.1,
  rootMargin = '0px',
  animationFrom,
  animationTo,
  easing = [0.25, 0.1, 0.25, 1],
  className = '',
  onAnimationComplete,
}: BlurTextProps) {
  const elements = useMemo(
    () => (animateBy === 'words' ? text.split(' ') : Array.from(text)),
    [text, animateBy]
  );

  const [inView, setInView] = useState(trigger === 'load');
  const [cycle, setCycle] = useState(0);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const ref = useRef<HTMLParagraphElement | null>(null);
  const loopTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (trigger === 'load') {
      setInView(true);
      return;
    }
    if (trigger === 'manual') {
      return;
    }

    const node = ref.current;
    if (!node) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          observer.unobserve(node);
        }
      },
      { threshold, rootMargin }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [trigger, threshold, rootMargin]);

  useEffect(() => {
    return () => {
      if (loopTimerRef.current !== null) {
        window.clearTimeout(loopTimerRef.current);
      }
    };
  }, []);

  const defaultFrom = useMemo<Record<string, string | number>>(() => {
    const axis: Record<string, string | number> =
      direction === 'top'
        ? { y: -distance }
        : direction === 'bottom'
        ? { y: distance }
        : direction === 'left'
        ? { x: -distance }
        : { x: distance };

    const base: Record<string, string | number> = {
      opacity: 0,
      ...(fromColor ? { color: fromColor } : color ? { color } : {}),
    };

    if (effect === 'blur') {
      return {
        ...base,
        filter: `blur(${blur}px)`,
        ...axis,
      };
    }
    if (effect === 'scale') {
      return {
        ...base,
        filter: `blur(${Math.round(blur * 0.6)}px)`,
        scale: 0.82,
        ...axis,
      };
    }
    if (effect === 'slide') {
      return {
        ...base,
        ...axis,
      };
    }
    // 'fade'
    return base;
  }, [effect, direction, blur, distance, color, fromColor]);

  const defaultTo = useMemo<Array<Record<string, string | number>>>(() => {
    const midOffset: Record<string, string | number> =
      direction === 'top'
        ? { y: Math.round(distance * 0.12) }
        : direction === 'bottom'
        ? { y: -Math.round(distance * 0.12) }
        : direction === 'left'
        ? { x: Math.round(distance * 0.12) }
        : { x: -Math.round(distance * 0.12) };

    const settledAxis: Record<string, string | number> =
      direction === 'top' || direction === 'bottom' ? { y: 0 } : { x: 0 };

    const colorStep: Record<string, string | number> = color ? { color } : {};

    if (effect === 'blur') {
      return [
        {
          filter: `blur(${Math.max(1, Math.round(blur * 0.45))}px)`,
          opacity: 0.55,
          ...midOffset,
          ...colorStep,
        },
        {
          filter: 'blur(0px)',
          opacity: 1,
          ...settledAxis,
          ...colorStep,
        },
      ];
    }
    if (effect === 'scale') {
      return [
        {
          filter: 'blur(0px)',
          opacity: 1,
          scale: 1,
          ...settledAxis,
          ...colorStep,
        },
      ];
    }
    if (effect === 'slide') {
      return [
        {
          opacity: 1,
          ...settledAxis,
          ...colorStep,
        },
      ];
    }
    return [{ opacity: 1, ...colorStep }];
  }, [effect, direction, blur, distance, color]);

  const fromSnapshot = animationFrom ?? defaultFrom;
  const toSnapshots = animationTo ?? defaultTo;

  const stepCount = toSnapshots.length + 1;
  const totalDuration = stepDuration * (stepCount - 1);
  const times = useMemo(
    () =>
      Array.from({ length: stepCount }, (_, i) =>
        stepCount === 1 ? 0 : i / (stepCount - 1)
      ),
    [stepCount]
  );

  const animateKeyframes = useMemo(
    () => buildKeyframes(fromSnapshot, toSnapshots),
    [fromSnapshot, toSnapshots]
  );

  const staggerOrders = useMemo(
    () => computeStaggerOrder(elements.length, staggerFrom),
    [elements.length, staggerFrom]
  );

  const lastSegmentIndex = useMemo(() => {
    if (staggerOrders.length === 0) return -1;
    let maxOrder = -1;
    let maxIdx = 0;
    for (let i = 0; i < staggerOrders.length; i++) {
      if (staggerOrders[i] >= maxOrder) {
        maxOrder = staggerOrders[i];
        maxIdx = i;
      }
    }
    return maxIdx;
  }, [staggerOrders]);

  const handleLastComplete = () => {
    onAnimationComplete?.();
    if (loop) {
      loopTimerRef.current = window.setTimeout(() => {
        setCycle((c) => c + 1);
      }, loopDelay);
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      <p
        ref={ref}
        className={`flex flex-wrap ${className}`.trim()}
        style={color ? { color } : undefined}
        onMouseLeave={() => {
          if (focusOnHover) setHoveredIndex(null);
        }}
      >
        {elements.map((segment, index) => {
          const spanTransition: Transition = {
            duration: totalDuration,
            times,
            delay: ((staggerOrders[index] ?? index) * delay) / 1000,
            ease: easing,
          };

          const isDimmedByHover =
            focusOnHover && hoveredIndex !== null && hoveredIndex !== index;

          return (
            <motion.span
              key={`${cycle}-${index}`}
              initial={fromSnapshot}
              animate={inView ? animateKeyframes : fromSnapshot}
              transition={spanTransition}
              onAnimationComplete={
                index === lastSegmentIndex ? handleLastComplete : undefined
              }
              onMouseEnter={() => {
                if (focusOnHover) setHoveredIndex(index);
              }}
              style={{
                display: 'inline-block',
                willChange: 'transform, filter, opacity',
                transition: focusOnHover
                  ? 'filter 200ms ease, opacity 200ms ease'
                  : undefined,
                ...(isDimmedByHover
                  ? { filter: 'blur(3px)', opacity: 0.45 }
                  : {}),
              }}
            >
              {segment === ' ' ? '\u00A0' : segment}
              {animateBy === 'words' && index < elements.length - 1
                ? '\u00A0'
                : ''}
            </motion.span>
          );
        })}
      </p>
    </MotionConfig>
  );
}
