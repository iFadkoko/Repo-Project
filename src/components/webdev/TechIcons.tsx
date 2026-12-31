'use client';

import type { SimpleIcon } from 'simple-icons';
import {
  siAndroid,
  siAndroidstudio,
  siAngular,
  siArduino,
  siAstro,
  siAutocad,
  siBlender,
  siBootstrap,
  siBun,
  siC,
  siCapacitor,
  siChakraui,
  siCloudflare,
  siCloudflarepages,
  siCplusplus,
  siCss,
  siCypress,
  siDart,
  siDassaultsystemes,
  siDeno,
  siDigitalocean,
  siDjango,
  siDocker,
  siDotnet,
  siDrizzle,
  siElectron,
  siElixir,
  siExpo,
  siExpress,
  siFastapi,
  siFastify,
  siFfmpeg,
  siFigma,
  siFirebase,
  siFlask,
  siFlutter,
  siFramer,
  siFreecad,
  siGit,
  siGithub,
  siGithubactions,
  siGo,
  siGooglecloud,
  siGooglegemini,
  siGraphql,
  siHono,
  siHtml5,
  siIntel,
  siIonic,
  siJavascript,
  siJenkins,
  siJest,
  siKotlin,
  siKubernetes,
  siLaravel,
  siLinux,
  siLucide,
  siMediapipe,
  siMongodb,
  siMqtt,
  siMui,
  siMysql,
  siNestjs,
  siNetlify,
  siNextdotjs,
  siNginx,
  siNodedotjs,
  siNumpy,
  siNuxt,
  siNvidia,
  siOnnx,
  siOpencv,
  siOpenjdk,
  siPhp,
  siPostgresql,
  siPrisma,
  siPython,
  siPytorch,
  siQwik,
  siRadixui,
  siRailway,
  siRaspberrypi,
  siReact,
  siRedis,
  siRedux,
  siRemix,
  siRender,
  siRos,
  siRuby,
  siRubyonrails,
  siRust,
  siSanity,
  siSass,
  siShadcnui,
  siSharp,
  siShopify,
  siSocketdotio,
  siSolid,
  siSpringboot,
  siSqlite,
  siStorybook,
  siStrapi,
  siStripe,
  siSupabase,
  siSvelte,
  siSwift,
  siTailwindcss,
  siTauri,
  siTensorflow,
  siTerraform,
  siThreedotjs,
  siTrpc,
  siTypescript,
  siUltralytics,
  siUnity,
  siUnrealengine,
  siVercel,
  siVite,
  siVitest,
  siVuedotjs,
  siWebgl,
  siWebpack,
  siWebrtc,
  siWordpress,
  siZig,
} from 'simple-icons';
import { cn } from '@/lib/utils';

interface TechMatcher {
  key: string;
  icon: SimpleIcon;
  /** Optional color override for dark surfaces where pure black logos would disappear */
  colorOverride?: string;
  patterns: RegExp[];
}

const TECH_MATCHERS: TechMatcher[] = [
  // Frontend Frameworks & Meta-frameworks
  { key: 'nextjs', icon: siNextdotjs, colorOverride: '#F0F2F5', patterns: [/\bnext(\.?js)?\b/i] },
  { key: 'nuxt', icon: siNuxt, patterns: [/\bnuxt(\.?js)?\b/i] },
  { key: 'remix', icon: siRemix, colorOverride: '#F0F2F5', patterns: [/\bremix\b/i] },
  { key: 'astro', icon: siAstro, patterns: [/\bastro\b/i] },
  { key: 'svelte', icon: siSvelte, patterns: [/\bsvelte(kit)?\b/i] },
  { key: 'angular', icon: siAngular, patterns: [/\bangular\b/i] },
  { key: 'vue', icon: siVuedotjs, patterns: [/\bvue(\.?js)?\b/i] },
  { key: 'solid', icon: siSolid, patterns: [/\bsolid(js)?\b/i] },
  { key: 'qwik', icon: siQwik, patterns: [/\bqwik\b/i] },
  { key: 'react', icon: siReact, patterns: [/\breact(\s*native)?\b/i] },

  // Mobile & Desktop Frameworks
  { key: 'flutter', icon: siFlutter, patterns: [/\bflutter\b/i] },
  { key: 'dart', icon: siDart, patterns: [/\bdart\b/i] },
  { key: 'expo', icon: siExpo, colorOverride: '#F0F2F5', patterns: [/\bexpo\b/i] },
  { key: 'electron', icon: siElectron, patterns: [/\belectron\b/i] },
  { key: 'tauri', icon: siTauri, patterns: [/\btauri\b/i] },
  { key: 'ionic', icon: siIonic, patterns: [/\bionic\b/i] },
  { key: 'capacitor', icon: siCapacitor, patterns: [/\bcapacitor\b/i] },
  { key: 'androidstudio', icon: siAndroidstudio, patterns: [/android\s*studio/i] },
  { key: 'android', icon: siAndroid, patterns: [/\bandroid\b/i] },

  // AI / Computer Vision / ML
  { key: 'yolo', icon: siUltralytics, colorOverride: '#60A5FA', patterns: [/\byolo/i, /\bultralytics\b/i] },
  { key: 'onnx', icon: siOnnx, colorOverride: '#F0F2F5', patterns: [/\bonnx/i, /directml/i] },
  { key: 'openvino', icon: siIntel, patterns: [/openvino/i, /\bintel\b/i] },
  { key: 'tensorrt', icon: siNvidia, patterns: [/tensorrt/i, /\bnvidia\b/i, /\bcuda\b/i] },
  { key: 'opencv', icon: siOpencv, patterns: [/opencv/i] },
  { key: 'mediapipe', icon: siMediapipe, patterns: [/mediapipe/i] },
  { key: 'numpy', icon: siNumpy, patterns: [/\bnumpy\b/i] },
  { key: 'pytorch', icon: siPytorch, patterns: [/pytorch/i, /\btorch\b/i] },
  { key: 'tensorflow', icon: siTensorflow, patterns: [/tensorflow/i, /\bkeras\b/i] },
  { key: 'gemini', icon: siGooglegemini, patterns: [/\bgemini\b/i] },

  // Backend Frameworks
  { key: 'laravel', icon: siLaravel, patterns: [/\blaravel\b/i] },
  { key: 'nestjs', icon: siNestjs, patterns: [/\bnest(\.?js)?\b/i] },
  { key: 'express', icon: siExpress, colorOverride: '#F0F2F5', patterns: [/\bexpress(\.?js)?\b/i] },
  { key: 'fastify', icon: siFastify, colorOverride: '#F0F2F5', patterns: [/\bfastify\b/i] },
  { key: 'hono', icon: siHono, patterns: [/\bhono\b/i] },
  { key: 'fastapi', icon: siFastapi, patterns: [/fastapi/i] },
  { key: 'django', icon: siDjango, colorOverride: '#44B78B', patterns: [/\bdjango\b/i] },
  { key: 'flask', icon: siFlask, colorOverride: '#F0F2F5', patterns: [/\bflask\b/i] },
  { key: 'springboot', icon: siSpringboot, patterns: [/spring\s*boot/i, /\bspring\b/i] },
  { key: 'rails', icon: siRubyonrails, patterns: [/\brails\b/i, /ruby\s*on\s*rails/i] },
  { key: 'dotnet', icon: siDotnet, colorOverride: '#A78BFA', patterns: [/\.net/i, /\bdotnet\b/i, /\bwpf\b/i, /\bc#/i, /\bcsharp\b/i, /\basp\.?net\b/i] },

  // Programming Languages
  { key: 'typescript', icon: siTypescript, patterns: [/\btypescript\b/i, /^ts$/i] },
  { key: 'javascript', icon: siJavascript, patterns: [/\bjavascript\b/i, /^js$/i, /\bes6\b/i] },
  { key: 'python', icon: siPython, patterns: [/\bpython\b/i, /^py$/i] },
  { key: 'rust', icon: siRust, colorOverride: '#F0F2F5', patterns: [/\brust\b/i] },
  { key: 'go', icon: siGo, patterns: [/\bgolang\b/i, /^go$/i] },
  { key: 'php', icon: siPhp, patterns: [/\bphp\b/i] },
  { key: 'java', icon: siOpenjdk, colorOverride: '#F0F2F5', patterns: [/\bjava\b/i, /\bjdk\b/i] },
  { key: 'kotlin', icon: siKotlin, patterns: [/\bkotlin\b/i] },
  { key: 'swift', icon: siSwift, patterns: [/\bswift\b/i] },
  { key: 'cplusplus', icon: siCplusplus, patterns: [/c\+\+/i, /\bcpp\b/i] },
  { key: 'c', icon: siC, patterns: [/^c$/i, /\bc\s*lang\b/i] },
  { key: 'ruby', icon: siRuby, patterns: [/\bruby\b/i] },
  { key: 'elixir', icon: siElixir, patterns: [/\belixir\b/i] },
  { key: 'zig', icon: siZig, patterns: [/\bzig\b/i] },

  // Styling & UI Libraries
  { key: 'tailwind', icon: siTailwindcss, patterns: [/tailwind/i] },
  { key: 'shadcn', icon: siShadcnui, colorOverride: '#F0F2F5', patterns: [/shadcn/i] },
  { key: 'radix', icon: siRadixui, colorOverride: '#F0F2F5', patterns: [/radix/i] },
  { key: 'mui', icon: siMui, patterns: [/\bmui\b/i, /material\s*ui/i] },
  { key: 'chakra', icon: siChakraui, patterns: [/chakra/i] },
  { key: 'bootstrap', icon: siBootstrap, patterns: [/bootstrap/i] },
  { key: 'sass', icon: siSass, patterns: [/\bsass\b/i, /\bscss\b/i] },
  { key: 'framer', icon: siFramer, colorOverride: '#F0F2F5', patterns: [/framer/i, /\bmotion\b/i] },
  { key: 'lucide', icon: siLucide, patterns: [/lucide/i] },
  { key: 'html5', icon: siHtml5, patterns: [/\bhtml5?\b/i] },
  { key: 'css3', icon: siCss, patterns: [/\bcss3?\b/i] },

  // Runtimes, Build Tools & State
  { key: 'nodejs', icon: siNodedotjs, patterns: [/\bnode(\.?js)?\b/i] },
  { key: 'bun', icon: siBun, patterns: [/\bbun\b/i] },
  { key: 'deno', icon: siDeno, colorOverride: '#F0F2F5', patterns: [/\bdeno\b/i] },
  { key: 'vite', icon: siVite, patterns: [/\bvite\b/i] },
  { key: 'webpack', icon: siWebpack, patterns: [/webpack/i] },
  { key: 'redux', icon: siRedux, patterns: [/\bredux\b/i] },
  { key: 'trpc', icon: siTrpc, patterns: [/\btrpc\b/i] },
  { key: 'graphql', icon: siGraphql, patterns: [/graphql/i] },
  { key: 'socket', icon: siSocketdotio, colorOverride: '#F0F2F5', patterns: [/socket/i, /\btcp\b/i, /websocket/i] },
  { key: 'webrtc', icon: siWebrtc, patterns: [/webrtc/i] },
  { key: 'mqtt', icon: siMqtt, patterns: [/\bmqtt\b/i] },

  // Databases & ORMs
  { key: 'supabase', icon: siSupabase, patterns: [/supabase/i] },
  { key: 'postgresql', icon: siPostgresql, patterns: [/postgres/i, /\bpsql\b/i] },
  { key: 'sqlite', icon: siSqlite, patterns: [/sqlite/i] },
  { key: 'mysql', icon: siMysql, patterns: [/mysql/i, /mariadb/i] },
  { key: 'mongodb', icon: siMongodb, patterns: [/mongo/i] },
  { key: 'redis', icon: siRedis, patterns: [/\bredis\b/i] },
  { key: 'firebase', icon: siFirebase, patterns: [/firebase/i] },
  { key: 'prisma', icon: siPrisma, colorOverride: '#F0F2F5', patterns: [/\bprisma\b/i] },
  { key: 'drizzle', icon: siDrizzle, patterns: [/drizzle/i] },

  // 3D, Graphics, Game & CAD
  { key: 'threejs', icon: siThreedotjs, colorOverride: '#F0F2F5', patterns: [/three(\.?js)?/i] },
  { key: 'webgl', icon: siWebgl, patterns: [/webgl/i, /\bglsl\b/i] },
  { key: 'blender', icon: siBlender, patterns: [/blender/i] },
  { key: 'unity', icon: siUnity, colorOverride: '#F0F2F5', patterns: [/\bunity\b/i] },
  { key: 'unreal', icon: siUnrealengine, colorOverride: '#F0F2F5', patterns: [/unreal/i] },
  { key: 'autocad', icon: siAutocad, patterns: [/autocad/i] },
  { key: 'solidworks', icon: siDassaultsystemes, patterns: [/solidworks/i, /solidcraft/i, /catia/i] },
  { key: 'freecad', icon: siFreecad, patterns: [/freecad/i] },
  { key: 'figma', icon: siFigma, patterns: [/figma/i, /figcraft/i] },

  // Cloud, Hosting, DevOps & Testing
  { key: 'githubactions', icon: siGithubactions, patterns: [/github\s*actions/i] },
  { key: 'github', icon: siGithub, colorOverride: '#F0F2F5', patterns: [/github/i] },
  { key: 'git', icon: siGit, patterns: [/\bgit\b/i] },
  { key: 'netlify', icon: siNetlify, patterns: [/netlify/i] },
  { key: 'vercel', icon: siVercel, colorOverride: '#F0F2F5', patterns: [/vercel/i] },
  { key: 'cloudflarepages', icon: siCloudflarepages, patterns: [/cloudflare\s*pages/i] },
  { key: 'cloudflare', icon: siCloudflare, patterns: [/cloudflare/i] },
  { key: 'googlecloud', icon: siGooglecloud, patterns: [/google\s*cloud/i, /\bgcp\b/i] },
  { key: 'digitalocean', icon: siDigitalocean, patterns: [/digitalocean/i] },
  { key: 'railway', icon: siRailway, colorOverride: '#F0F2F5', patterns: [/\brailway\b/i] },
  { key: 'render', icon: siRender, colorOverride: '#F0F2F5', patterns: [/\brender\b/i] },
  { key: 'docker', icon: siDocker, patterns: [/docker/i] },
  { key: 'kubernetes', icon: siKubernetes, patterns: [/kubernetes/i, /\bk8s\b/i] },
  { key: 'terraform', icon: siTerraform, patterns: [/terraform/i] },
  { key: 'nginx', icon: siNginx, patterns: [/nginx/i] },
  { key: 'jenkins', icon: siJenkins, patterns: [/jenkins/i] },
  { key: 'linux', icon: siLinux, patterns: [/\blinux\b/i, /\bubuntu\b/i] },
  { key: 'jest', icon: siJest, patterns: [/\bjest\b/i] },
  { key: 'vitest', icon: siVitest, patterns: [/vitest/i] },
  { key: 'cypress', icon: siCypress, colorOverride: '#69D3A7', patterns: [/cypress/i] },
  { key: 'storybook', icon: siStorybook, patterns: [/storybook/i] },

  // CMS, Payments, Media & Hardware
  { key: 'wordpress', icon: siWordpress, patterns: [/wordpress/i] },
  { key: 'shopify', icon: siShopify, patterns: [/shopify/i] },
  { key: 'sanity', icon: siSanity, patterns: [/\bsanity\b/i] },
  { key: 'strapi', icon: siStrapi, patterns: [/strapi/i] },
  { key: 'stripe', icon: siStripe, patterns: [/stripe/i] },
  { key: 'ffmpeg', icon: siFfmpeg, patterns: [/ffmpeg/i] },
  { key: 'sharp', icon: siSharp, patterns: [/\bsharp\b/i] },
  { key: 'arduino', icon: siArduino, patterns: [/arduino/i] },
  { key: 'raspberrypi', icon: siRaspberrypi, patterns: [/raspberry/i] },
  { key: 'ros', icon: siRos, colorOverride: '#F0F2F5', patterns: [/\bros2?\b/i] },
];

function isVeryDarkHex(hex: string): boolean {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return luminance < 58;
}

export function resolveTechKey(rawName: string): string {
  const trimmed = rawName.trim();
  for (const matcher of TECH_MATCHERS) {
    if (matcher.patterns.some((re) => re.test(trimmed))) {
      return matcher.key;
    }
  }
  return 'fallback';
}

function resolveTechMatcher(rawName: string): TechMatcher | null {
  const trimmed = rawName.trim();
  for (const matcher of TECH_MATCHERS) {
    if (matcher.patterns.some((re) => re.test(trimmed))) {
      return matcher;
    }
  }
  return null;
}

interface TechIconProps {
  name: string;
  size?: number;
  className?: string;
  monochrome?: boolean;
}

export function TechIcon({
  name,
  size = 16,
  className,
  monochrome = false,
}: TechIconProps) {
  const matched = resolveTechMatcher(name);

  if (matched) {
    const rawHex = `#${matched.icon.hex}`;
    const fillColor = monochrome
      ? 'currentColor'
      : (matched.colorOverride ?? (isVeryDarkHex(rawHex) ? '#F0F2F5' : rawHex));

    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={cn('shrink-0', className)}
        aria-hidden="true"
      >
        <path d={matched.icon.path} fill={fillColor} />
      </svg>
    );
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn('shrink-0', className)}
      aria-hidden="true"
    >
      <rect
        x="3"
        y="4.5"
        width="18"
        height="15"
        rx="2.5"
        stroke="currentColor"
        strokeWidth="1.5"
        fill="none"
      />
      <path
        d="M8.5 9.5L6.2 12L8.5 14.5M15.5 9.5L17.8 12L15.5 14.5M13 8.5L11 15.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

interface TechBadgeProps {
  name: string;
  size?: 'sm' | 'md';
  className?: string;
  monochrome?: boolean;
}

export function TechBadge({
  name,
  size = 'md',
  className,
  monochrome = false,
}: TechBadgeProps) {
  const iconSize = size === 'sm' ? 14 : 16;

  return (
    <span
      className={cn(
        'inline-flex items-center gap-2 rounded-[6px] border border-[rgba(255,255,255,0.10)] bg-[#000000] font-mono text-[12px] leading-[16px] text-[#EDEDED] transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)]',
        size === 'sm' ? 'px-2 py-1' : 'px-3 py-1',
        className
      )}
    >
      <TechIcon name={name} size={iconSize} monochrome={monochrome} />
      <span>{name}</span>
    </span>
  );
}
