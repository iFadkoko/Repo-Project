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

    // Scene — transparent over the matte graphite stage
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
      setError('WebGL is not available in this browser');
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.setClearColor(0x141415, 0);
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

    const hemiLight = new THREE.HemisphereLight(0xf6f4ff, 0x19191b, 0.85);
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

      // Place ground grid cleanly underneath the model (matte graphite tones)
      const gridSize = Math.max(Math.ceil(radius * 4.2), 20);
      const gridDivisions = 24;
      gridHelper = new THREE.GridHelper(
        gridSize,
        gridDivisions,
        0x323236,
        0x1f1f22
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
          setError('Failed to load 3D model (.glb)');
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
            color: 0xd4d4d8,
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
          setError('Failed to load 3D model (.stl)');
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
      ? `${bodyCount} ${bodyCount === 1 ? 'body' : 'bodies'}`
      : 'Solid mesh';

  const softwareLabel = software.replace(/\s*3D$/i, '').trim() || 'SolidCraft';

  return (
    <div
      ref={containerRef}
      className={cn(
        'relative h-full w-full select-none overflow-hidden bg-[#141415]',
        className
      )}
    >
      {/* Calm Single-Neutral Matte Graphite Stage Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,#18181A_0%,#141415_70%)]"
      />

      {/* WebGL Canvas Host */}
      <div
        ref={canvasHostRef}
        className="relative z-10 h-full w-full cursor-grab active:cursor-grabbing"
        aria-label={`Interactive 3D viewport for ${title}`}
      />

      {/* Loading Overlay */}
      {loading && !error && (
        <div className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#141415]/80">
          <div className="flex flex-col items-center gap-3 rounded-[16px] border border-[rgba(237,237,237,0.08)] bg-[#19191B]/95 px-6 py-5">
            <Loader2
              className="h-4 w-4 animate-spin text-[#A1A1A6]"
              strokeWidth={1.5}
            />
            <div className="flex flex-col items-center gap-1">
              <span className="text-[13px] font-medium leading-5 text-[#EDEDED]">
                Loading 3D geometry
              </span>
              <span className="font-mono text-[12px] leading-4 tabular-nums text-[#85858B]">
                {progress !== null
                  ? `${progress}%`
                  : `Fetching .${activeFormat}`}
              </span>
            </div>
            {progress !== null && (
              <div className="h-1 w-36 overflow-hidden rounded-[4px] bg-[#232325]">
                <div
                  className="h-full w-full origin-left rounded-[4px] bg-[#C9BFFF] transition-transform duration-150 ease-[cubic-bezier(0.22,1,0.36,1)]"
                  style={{ transform: `scaleX(${progress / 100})` }}
                />
              </div>
            )}
          </div>
        </div>
      )}

      {/* Error Overlay */}
      {error && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#141415]/85 p-6 text-center">
          <div className="flex max-w-xs flex-col items-center gap-3 rounded-[16px] border border-[rgba(237,237,237,0.08)] bg-[#19191B]/95 p-6">
            <div className="flex h-10 w-10 items-center justify-center rounded-[8px] border border-[rgba(237,237,237,0.08)] bg-[#232325]">
              <TriangleAlert
                className="h-4 w-4 text-[#E5484D]"
                strokeWidth={1.5}
              />
            </div>
            <p className="text-[14px] font-medium leading-5 text-[#EDEDED]">
              {error}
            </p>
            <p className="break-all font-mono text-[12px] leading-4 text-[#85858B]">
              {stlUrl}
            </p>
            <button
              type="button"
              onClick={() => setRetryKey((k) => k + 1)}
              className="mt-1 rounded-[8px] bg-[#EDEDED] px-4 py-2 text-[12px] font-medium leading-4 text-[#141415] transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-[#DCDCE0] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9BFFF]"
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
            <h1 className="truncate font-sans text-[24px] font-medium leading-[1.15] tracking-[-0.02em] text-[#EDEDED] sm:text-[32px]">
              {title}
            </h1>
            <p className="mt-1 truncate font-mono text-[12px] leading-4 tracking-normal tabular-nums text-[#85858B]">
              {activeFormat} · {bodyLabel} · {softwareLabel} · Drag to orbit
            </p>
          </div>

          <button
            type="button"
            onClick={handleResetView}
            title="Reset to ISO view"
            aria-label="Reset camera to ISO view"
            className="group absolute right-6 top-5 z-10 flex h-12 w-12 flex-col items-center justify-center rounded-[8px] border border-[rgba(237,237,237,0.08)] bg-[#19191B]/95 transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-[rgba(237,237,237,0.16)] hover:bg-[#232325] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9BFFF]"
          >
            <svg
              viewBox="0 0 36 30"
              className="h-5 w-6"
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
                fill="#A1A1A6"
                fontSize="5.5"
                fontFamily="monospace"
                fontWeight="500"
              >
                Z
              </text>
              <line
                x1="18"
                y1="17"
                x2="28"
                y2="23"
                stroke="#E5484D"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
              <text
                x="31"
                y="26"
                textAnchor="middle"
                fill="#A1A1A6"
                fontSize="5.5"
                fontFamily="monospace"
                fontWeight="500"
              >
                X
              </text>
              <line
                x1="18"
                y1="17"
                x2="8"
                y2="23"
                stroke="#4CC38A"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
              <text
                x="5"
                y="26"
                textAnchor="middle"
                fill="#A1A1A6"
                fontSize="5.5"
                fontFamily="monospace"
                fontWeight="500"
              >
                Y
              </text>
              <circle cx="18" cy="17" r="1.6" fill="#EDEDED" />
            </svg>
            <span className="font-mono text-[12px] font-medium leading-4 text-[#A1A1A6] group-hover:text-[#EDEDED]">
              ISO
            </span>
          </button>

          <div className="pointer-events-none absolute bottom-6 left-6 z-10 hidden sm:block">
            <div className="font-mono text-[12px] leading-4 tracking-normal tabular-nums text-[#85858B]">
              {activeFormat} {isGlb ? 'color PBR' : 'mesh'} · {bodyLabel}
              {typeof triangleCount === 'number'
                ? ` · ${triangleCount.toLocaleString('en-US')} tris`
                : ''}{' '}
              · mm
            </div>
          </div>
        </>
      )}

      {/* Built-in Floating Toolbar (when used standalone) */}
      {!hideBuiltInToolbar && (
        <div className="absolute bottom-6 left-1/2 z-10 -translate-x-1/2">
          <div
            role="toolbar"
            aria-label="Viewport controls"
            className="flex items-center gap-1 rounded-[12px] border border-[rgba(237,237,237,0.08)] bg-[#19191B]/95 p-1"
          >
            <button
              type="button"
              onClick={() => setRenderMode('shaded')}
              aria-pressed={renderMode === 'shaded'}
              className={cn(
                'inline-flex items-center gap-2 rounded-[8px] border px-3 py-2 text-[12px] font-medium leading-4 transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9BFFF]',
                renderMode === 'shaded'
                  ? 'border-[#C9BFFF]/60 bg-[#232325] text-[#EDEDED]'
                  : 'border-transparent text-[#A1A1A6] hover:bg-[#232325]/60 hover:text-[#EDEDED]'
              )}
              title="Shaded mode"
            >
              <Box className="h-4 w-4 text-current" strokeWidth={1.5} />
              <span className="hidden sm:inline">Shaded</span>
            </button>

            <button
              type="button"
              onClick={() => setRenderMode('wireframe')}
              aria-pressed={renderMode === 'wireframe'}
              className={cn(
                'inline-flex items-center gap-2 rounded-[8px] border px-3 py-2 text-[12px] font-medium leading-4 transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9BFFF]',
                renderMode === 'wireframe'
                  ? 'border-[#C9BFFF]/60 bg-[#232325] text-[#EDEDED]'
                  : 'border-transparent text-[#A1A1A6] hover:bg-[#232325]/60 hover:text-[#EDEDED]'
              )}
              title="Wireframe mode"
            >
              <Waypoints className="h-4 w-4 text-current" strokeWidth={1.5} />
              <span className="hidden sm:inline">Wireframe</span>
            </button>

            <span
              className="mx-1 h-4 w-px bg-[rgba(237,237,237,0.08)]"
              aria-hidden="true"
            />

            <button
              type="button"
              onClick={toggleGrid}
              aria-pressed={showGrid}
              className={cn(
                'inline-flex items-center gap-2 rounded-[8px] border px-3 py-2 text-[12px] font-medium leading-4 transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9BFFF]',
                showGrid
                  ? 'border-[#C9BFFF]/60 bg-[#232325] text-[#EDEDED]'
                  : 'border-transparent text-[#A1A1A6] hover:bg-[#232325]/60 hover:text-[#EDEDED]'
              )}
              title="Toggle grid"
            >
              <Grid3x3 className="h-4 w-4 text-current" strokeWidth={1.5} />
              <span className="hidden sm:inline">Grid</span>
            </button>

            <button
              type="button"
              onClick={handleResetView}
              className="inline-flex items-center gap-2 rounded-[8px] border border-transparent px-3 py-2 text-[12px] font-medium leading-4 text-[#A1A1A6] transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-[#232325]/60 hover:text-[#EDEDED] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9BFFF]"
              title="Reset view"
            >
              <RotateCcw className="h-4 w-4 text-current" strokeWidth={1.5} />
              <span className="hidden md:inline">Reset</span>
            </button>

            <button
              type="button"
              onClick={handleToggleFullscreen}
              className="inline-flex items-center gap-2 rounded-[8px] border border-transparent px-3 py-2 text-[12px] font-medium leading-4 text-[#A1A1A6] transition-colors duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-[#232325]/60 hover:text-[#EDEDED] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9BFFF]"
              title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
            >
              {isFullscreen ? (
                <Minimize2 className="h-4 w-4 text-current" strokeWidth={1.5} />
              ) : (
                <Maximize2 className="h-4 w-4 text-current" strokeWidth={1.5} />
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
