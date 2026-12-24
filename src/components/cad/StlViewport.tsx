'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { STLLoader } from 'three/examples/jsm/loaders/STLLoader.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  Box,
  Grid3x3,
  Loader2,
  Maximize2,
  Minimize2,
  RotateCcw,
  TriangleAlert,
  Waypoints,
} from 'lucide-react';
import { cn } from '@/lib/utils';

export type CadRenderMode = 'shaded' | 'wireframe';

export interface StlViewportProps {
  stlUrl: string;
  title: string;
  software?: string;
  bodyCount?: number;
  triangleCount?: number;
  formatLabel?: 'GLB' | 'STL';
  renderMode?: CadRenderMode;
  onRenderModeChange?: (mode: CadRenderMode) => void;
  showGrid?: boolean;
  onShowGridChange?: (show: boolean) => void;
  resetTrigger?: number;
  hideBuiltInHud?: boolean;
  hideBuiltInToolbar?: boolean;
  className?: string;
}

function isGlbPath(url: string): boolean {
  return /\.(glb|gltf)(\?.*)?$/i.test(url);
}

export function StlViewport({
  stlUrl,
  title,
  software = 'SolidCraft',
  bodyCount,
  triangleCount,
  formatLabel,
  renderMode: controlledRenderMode,
  onRenderModeChange,
  showGrid: controlledShowGrid,
  onShowGridChange,
  resetTrigger = 0,
  hideBuiltInHud = false,
  hideBuiltInToolbar = false,
  className,
}: StlViewportProps) {
  const isGlb = isGlbPath(stlUrl);
  const activeFormat = formatLabel ?? (isGlb ? 'GLB' : 'STL');
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasHostRef = useRef<HTMLDivElement>(null);

  const [internalRenderMode, setInternalRenderMode] =
    useState<CadRenderMode>('shaded');
  const [internalShowGrid, setInternalShowGrid] = useState<boolean>(true);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState<number>(0);

  const renderMode = controlledRenderMode ?? internalRenderMode;
  const showGrid = controlledShowGrid ?? internalShowGrid;

  const setRenderMode = useCallback(
    (mode: CadRenderMode) => {
      if (onRenderModeChange) {
        onRenderModeChange(mode);
      } else {
        setInternalRenderMode(mode);
      }
    },
    [onRenderModeChange]
  );

  const toggleGrid = useCallback(() => {
    if (onShowGridChange) {
      onShowGridChange(!showGrid);
    } else {
      setInternalShowGrid((prev) => !prev);
    }
  }, [onShowGridChange, showGrid]);

  // Refs to live Three.js objects for interactive controls
  const materialsRef = useRef<THREE.Material[]>([]);
  const gridRef = useRef<THREE.GridHelper | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const isoPosRef = useRef<THREE.Vector3>(new THREE.Vector3(120, 90, 130));

  // Keep latest renderMode & showGrid accessible inside loader callback
  const renderModeRef = useRef<CadRenderMode>(renderMode);
  const showGridRef = useRef<boolean>(showGrid);
  renderModeRef.current = renderMode;
  showGridRef.current = showGrid;

  const handleResetView = useCallback(() => {
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    if (!camera || !controls) return;
    camera.position.copy(isoPosRef.current);
    controls.target.set(0, 0, 0);
    controls.update();
  }, []);

  // Allow parent workspace to trigger ISO reset cleanly
  useEffect(() => {
    if (resetTrigger > 0) {
      handleResetView();
    }
  }, [resetTrigger, handleResetView]);

  const handleToggleFullscreen = useCallback(async () => {
    const el = containerRef.current;
    if (!el) return;
    try {
      if (!document.fullscreenElement) {
        await el.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore fullscreen rejection on unsupported browsers
    }
  }, []);

  useEffect(() => {
    const onFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', onFullscreenChange);
    };
  }, []);

  // Sync renderMode with live materials (supports both single STL and multi-part GLB)
  useEffect(() => {
    for (const mat of materialsRef.current) {
      if ('wireframe' in mat) {
        (mat as THREE.MeshStandardMaterial).wireframe =
          renderMode === 'wireframe';
        mat.needsUpdate = true;
      }
    }
  }, [renderMode]);

  // Sync grid visibility
  useEffect(() => {
    if (gridRef.current) {
      gridRef.current.visible = showGrid;
    }
  }, [showGrid]);

  // Initialize Three.js scene and load GLB/STL whenever stlUrl or retryKey changes
  useEffect(() => {
    const host = canvasHostRef.current;
    if (!host) return;

    let cancelled = false;
    let animFrameId = 0;

    setLoading(true);
    setProgress(null);
    setError(null);

    const width = host.clientWidth || 800;
    const height = host.clientHeight || 600;

    // Scene — transparent over the Stitch violet-obsidian gradient stage
    const scene = new THREE.Scene();

    // Camera
    const fov = 40;
    const camera = new THREE.PerspectiveCamera(fov, width / height, 0.1, 5000);
    camera.position.set(120, 90, 130);
    cameraRef.current = camera;

    // Renderer
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setLoading(false);
      setError('WebGL is not available in this browser.');
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.setClearColor(0x0e0d17, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.outline = 'none';
    host.innerHTML = '';
    host.appendChild(renderer.domElement);

    // Controls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.enablePan = true;
    controls.rotateSpeed = 0.78;
    controls.zoomSpeed = 0.95;
    controls.panSpeed = 0.75;
    controls.target.set(0, 0, 0);
    controlsRef.current = controls;

    // Dual-Side Studio Lighting Rig (balanced Left + Right side lamps + dual rim + overhead soft key)
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.42);
    scene.add(ambientLight);

    const hemiLight = new THREE.HemisphereLight(0xf6f4ff, 0x1c1a24, 0.85);
    scene.add(hemiLight);

    const topLight = new THREE.DirectionalLight(0xffffff, 0.95);
    topLight.position.set(0.0, 2.5, 0.8);
    scene.add(topLight);

    // Left Studio Lamp (crisp soft lavender-white)
    const leftSideLight = new THREE.DirectionalLight(0xe0d7ff, 1.55);
    leftSideLight.position.set(-2.4, 0.9, 1.1);
    scene.add(leftSideLight);

    // Right Studio Lamp (crisp warm-white)
    const rightSideLight = new THREE.DirectionalLight(0xfff4e6, 1.55);
    rightSideLight.position.set(2.4, 0.9, 1.1);
    scene.add(rightSideLight);

    // Dual Rear Rim Lights (sculpts both left & right silhouettes on 360° orbit)
    const leftRimLight = new THREE.DirectionalLight(0xc9bfff, 0.85);
    leftRimLight.position.set(-2.0, 1.3, -1.6);
    scene.add(leftRimLight);

    const rightRimLight = new THREE.DirectionalLight(0xd8ecff, 0.85);
    rightRimLight.position.set(2.0, 1.3, -1.6);
    scene.add(rightRimLight);

    // Track disposable assets
    let loadedRoot: THREE.Object3D | null = null;
    let gridHelper: THREE.GridHelper | null = null;

    const finalizeObject = (object: THREE.Object3D) => {
      loadedRoot = object;
      scene.add(object);

      // Center object cleanly at origin
      const rawBox = new THREE.Box3().setFromObject(object);
      const center = rawBox.getCenter(new THREE.Vector3());
      object.position.sub(center);

      const box = new THREE.Box3().setFromObject(object);
      const sphere = box.getBoundingSphere(new THREE.Sphere());
      const radius = sphere.radius > 0 ? sphere.radius : 50;

      // Collect all materials for shaded/wireframe switching
      const mats: THREE.Material[] = [];
      object.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          const mesh = child as THREE.Mesh;
          const list = Array.isArray(mesh.material)
            ? mesh.material
            : [mesh.material];
          for (const m of list) {
            if (!m) continue;
            if ('wireframe' in m) {
              (m as THREE.MeshStandardMaterial).wireframe =
                renderModeRef.current === 'wireframe';
            }
            mats.push(m);
          }
        }
      });
      materialsRef.current = mats;

      // Place ground grid cleanly underneath the model (violet-obsidian tones)
      const gridSize = Math.max(Math.ceil(radius * 4.2), 20);
      const gridDivisions = 24;
      gridHelper = new THREE.GridHelper(
        gridSize,
        gridDivisions,
        0x484556,
        0x201e29
      );
      const gridY = Number.isFinite(box.min.y)
        ? box.min.y - radius * 0.004
        : -radius * 0.5;
      gridHelper.position.y = gridY;
      gridHelper.visible = showGridRef.current;
      gridRef.current = gridHelper;
      scene.add(gridHelper);

      // Auto-fit camera distance to bounding sphere
      const halfFovRad = THREE.MathUtils.degToRad(fov / 2);
      const fitDist = (radius / Math.sin(halfFovRad)) * 1.18;

      const isoDir = new THREE.Vector3(0.68, 0.46, 0.72).normalize();
      const isoPos = isoDir.multiplyScalar(fitDist);
      isoPosRef.current.copy(isoPos);

      camera.near = Math.max(0.01, radius * 0.005);
      camera.far = Math.max(2000, radius * 40);
      camera.position.copy(isoPos);
      camera.updateProjectionMatrix();

      controls.target.set(0, 0, 0);
      controls.minDistance = radius * 0.38;
      controls.maxDistance = radius * 10;
      controls.update();

      setLoading(false);
      setProgress(100);
    };

    const onProgress = (xhr: ProgressEvent<EventTarget>) => {
      if (cancelled) return;
      if (xhr.lengthComputable && xhr.total > 0) {
        setProgress(Math.min(99, Math.round((xhr.loaded / xhr.total) * 100)));
      }
    };

    if (isGlbPath(stlUrl)) {
      const gltfLoader = new GLTFLoader();
      gltfLoader.load(
        stlUrl,
        (gltf) => {
          if (cancelled) return;
          finalizeObject(gltf.scene);
        },
        onProgress,
        () => {
          if (cancelled) return;
          setLoading(false);
          setError('Failed to load 3D model (.glb).');
        }
      );
    } else {
      const stlLoader = new STLLoader();
      stlLoader.load(
        stlUrl,
        (geometry) => {
          if (cancelled) {
            geometry.dispose();
            return;
          }
          // SolidCraft STL exports Z-up -> rotate -90 deg on X to sit upright in Three.js Y-up
          geometry.rotateX(-Math.PI / 2);
          geometry.computeVertexNormals();
          const material = new THREE.MeshStandardMaterial({
            color: 0xd9d4e8,
            metalness: 0.35,
            roughness: 0.42,
            wireframe: renderModeRef.current === 'wireframe',
          });
          const mesh = new THREE.Mesh(geometry, material);
          finalizeObject(mesh);
        },
        onProgress,
        () => {
          if (cancelled) return;
          setLoading(false);
          setError('Failed to load 3D model (.stl).');
        }
      );
    }

    // ResizeObserver for crisp responsive viewport
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(1, Math.floor(entry.contentRect.width));
        const h = Math.max(1, Math.floor(entry.contentRect.height));
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h, false);
      }
    });
    resizeObserver.observe(host);

    // Render loop
    const animate = () => {
      if (cancelled) return;
      animFrameId = window.requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    // Strict cleanup — zero WebGL memory leaks
    return () => {
      cancelled = true;
      window.cancelAnimationFrame(animFrameId);
      resizeObserver.disconnect();
      controls.dispose();
      controlsRef.current = null;
      cameraRef.current = null;
      materialsRef.current = [];
      gridRef.current = null;

      if (loadedRoot) {
        loadedRoot.traverse((child) => {
          if ((child as THREE.Mesh).isMesh) {
            const mesh = child as THREE.Mesh;
            mesh.geometry?.dispose();
            const list = Array.isArray(mesh.material)
              ? mesh.material
              : [mesh.material];
            list.forEach((m) => m?.dispose());
          }
        });
      }
      if (gridHelper) {
        gridHelper.geometry.dispose();
        if (Array.isArray(gridHelper.material)) {
          gridHelper.material.forEach((m) => m.dispose());
        } else {
          gridHelper.material.dispose();
        }
      }

      renderer.dispose();
      if (renderer.domElement.parentNode === host) {
        host.removeChild(renderer.domElement);
      }
    };
  }, [stlUrl, retryKey]);

  const bodyLabel =
    typeof bodyCount === 'number'
      ? `${bodyCount} ${bodyCount === 1 ? 'BODY' : 'BODIES'}`
      : 'SOLID MESH';

  const softwareLabel = software.replace(/\s*3D$/i, '').trim() || 'SolidCraft';

  return (
    <div
      ref={containerRef}
      className={cn(
        'relative h-full w-full select-none overflow-hidden bg-[#0E0D17]',
        className
      )}
    >
      {/* Subtle Violet-Obsidian Atmospheric CAD Stage Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#302174]/30 via-[#0E0D17]/95 to-[#6D4AFF]/15"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(201,191,255,0.06)_0%,transparent_65%)]"
      />

      {/* WebGL Canvas Host */}
      <div
        ref={canvasHostRef}
        className="relative z-10 h-full w-full cursor-grab active:cursor-grabbing"
        aria-label={`Interactive 3D viewport for ${title}`}
      />

      {/* Loading Overlay */}
      {loading && !error && (
        <div className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#0E0D17]/75 backdrop-blur-sm">
          <div className="flex flex-col items-center gap-3 rounded-2xl border border-[#484556]/45 bg-[#201E29]/85 px-6 py-5 shadow-xl backdrop-blur-md">
            <Loader2 className="h-5 w-5 animate-spin text-[#C9BFFF]" />
            <div className="flex flex-col items-center gap-1">
              <span className="text-[13px] font-medium text-[#E5E0EF]">
                Loading 3D geometry...
              </span>
              <span className="font-mono text-[11px] text-[#938EA2]">
                {progress !== null
                  ? `${progress}%`
                  : `Fetching .${activeFormat}`}
              </span>
            </div>
            {progress !== null && (
              <div className="h-1 w-36 overflow-hidden rounded-full bg-[#36333E]">
                <div
                  className="h-full rounded-full bg-[#C9BFFF] transition-all duration-150"
                  style={{ width: `${progress}%` }}
                />
              </div>
            )}
          </div>
        </div>
      )}

      {/* Error Overlay */}
      {error && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#0E0D17]/85 p-6 text-center backdrop-blur-sm">
          <div className="flex max-w-xs flex-col items-center gap-2.5 rounded-2xl border border-[#484556]/45 bg-[#201E29]/90 p-5 backdrop-blur-md">
            <TriangleAlert className="h-6 w-6 text-[#FFB4AB]" />
            <p className="text-[13px] font-medium text-[#E5E0EF]">{error}</p>
            <p className="break-all font-mono text-[11px] text-[#938EA2]">
              {stlUrl}
            </p>
            <button
              type="button"
              onClick={() => setRetryKey((k) => k + 1)}
              className="mt-1 rounded-full bg-white px-4 py-1.5 text-[12px] font-medium text-[#0E0D17] transition-opacity hover:opacity-90"
            >
              Retry
            </button>
          </div>
        </div>
      )}

      {/* Built-in HUD (when used standalone) */}
      {!hideBuiltInHud && (
        <>
          <div className="pointer-events-none absolute left-6 top-5 z-10 max-w-[calc(100%-120px)]">
            <h1 className="truncate font-display text-[24px] leading-tight tracking-[-0.02em] text-[#E5E0EF] sm:text-[32px]">
              {title}
            </h1>
            <p className="mt-0.5 truncate font-mono text-[12px] uppercase tracking-[0.04em] text-[#938EA2]">
              {activeFormat} · {bodyLabel} · {softwareLabel} · DRAG TO ORBIT
            </p>
          </div>

          <button
            type="button"
            onClick={handleResetView}
            title="Reset to ISO view"
            aria-label="Reset camera to ISO view"
            className="group absolute right-6 top-5 z-10 flex h-[54px] w-[54px] flex-col items-center justify-center rounded-2xl border border-[#484556]/45 bg-[#201E29]/75 backdrop-blur-md transition-colors hover:border-[#C9BFFF]/60 hover:bg-[#2B2933]"
          >
            <svg
              viewBox="0 0 36 30"
              className="h-6 w-7"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
            >
              <line
                x1="18"
                y1="17"
                x2="18"
                y2="5"
                stroke="#C9BFFF"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
              <text
                x="18"
                y="4"
                textAnchor="middle"
                fill="#C9BFFF"
                fontSize="5.5"
                fontFamily="monospace"
                fontWeight="700"
              >
                Z
              </text>
              <line
                x1="18"
                y1="17"
                x2="28"
                y2="23"
                stroke="#F87171"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
              <text
                x="31"
                y="26"
                textAnchor="middle"
                fill="#F87171"
                fontSize="5.5"
                fontFamily="monospace"
                fontWeight="700"
              >
                X
              </text>
              <line
                x1="18"
                y1="17"
                x2="8"
                y2="23"
                stroke="#34D399"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
              <text
                x="5"
                y="26"
                textAnchor="middle"
                fill="#34D399"
                fontSize="5.5"
                fontFamily="monospace"
                fontWeight="700"
              >
                Y
              </text>
              <circle cx="18" cy="17" r="1.6" fill="#E5E0EF" />
            </svg>
            <span className="font-mono text-[9px] font-medium tracking-[0.12em] text-[#C9C4D9] group-hover:text-[#E5E0EF]">
              ISO
            </span>
          </button>

          <div className="pointer-events-none absolute bottom-5 left-6 z-10 hidden sm:block">
            <div className="font-mono text-[11px] tracking-[0.04em] text-[#938EA2]">
              {activeFormat} {isGlb ? 'COLOR PBR' : 'MESH'} · {bodyLabel}
              {typeof triangleCount === 'number'
                ? ` · ${triangleCount.toLocaleString('en-US')} TRIS`
                : ''}{' '}
              · MM
            </div>
          </div>
        </>
      )}

      {/* Built-in Floating Pill Toolbar (when used standalone) */}
      {!hideBuiltInToolbar && (
        <div className="absolute bottom-5 left-1/2 z-10 -translate-x-1/2">
          <div
            role="toolbar"
            aria-label="Viewport controls"
            className="flex items-center gap-1 rounded-full border border-[#484556]/45 bg-[#201E29]/80 p-1 shadow-xl backdrop-blur-md"
          >
            <button
              type="button"
              onClick={() => setRenderMode('shaded')}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-medium transition-colors',
                renderMode === 'shaded'
                  ? 'bg-[#36333E] text-[#E5E0EF]'
                  : 'text-[#C9C4D9] hover:text-[#E5E0EF]'
              )}
              title="Shaded mode"
            >
              <Box
                className={cn(
                  'h-3.5 w-3.5',
                  renderMode === 'shaded' ? 'text-[#C9BFFF]' : 'text-current'
                )}
              />
              <span className="hidden sm:inline">Shaded</span>
            </button>

            <button
              type="button"
              onClick={() => setRenderMode('wireframe')}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-medium transition-colors',
                renderMode === 'wireframe'
                  ? 'bg-[#36333E] text-[#E5E0EF]'
                  : 'text-[#C9C4D9] hover:text-[#E5E0EF]'
              )}
              title="Wireframe mode"
            >
              <Waypoints
                className={cn(
                  'h-3.5 w-3.5',
                  renderMode === 'wireframe' ? 'text-[#C9BFFF]' : 'text-current'
                )}
              />
              <span className="hidden sm:inline">Wireframe</span>
            </button>

            <span
              className="mx-0.5 h-4 w-px bg-[#484556]/50"
              aria-hidden="true"
            />

            <button
              type="button"
              onClick={toggleGrid}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-medium transition-colors',
                showGrid
                  ? 'bg-[#36333E]/70 text-[#E5E0EF]'
                  : 'text-[#C9C4D9] hover:text-[#E5E0EF]'
              )}
              title="Toggle grid"
            >
              <Grid3x3
                className={cn(
                  'h-3.5 w-3.5',
                  showGrid ? 'text-[#C9BFFF]' : 'text-current'
                )}
              />
              <span className="hidden sm:inline">Grid</span>
            </button>

            <button
              type="button"
              onClick={handleResetView}
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-medium text-[#C9C4D9] transition-colors hover:text-[#E5E0EF]"
              title="Reset view"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Reset</span>
            </button>

            <button
              type="button"
              onClick={handleToggleFullscreen}
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-medium text-[#C9C4D9] transition-colors hover:text-[#E5E0EF]"
              title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
            >
              {isFullscreen ? (
                <Minimize2 className="h-3.5 w-3.5 text-[#C9BFFF]" />
              ) : (
                <Maximize2 className="h-3.5 w-3.5" />
              )}
              <span className="hidden md:inline">
                {isFullscreen ? 'Exit' : 'Fullscreen'}
              </span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
