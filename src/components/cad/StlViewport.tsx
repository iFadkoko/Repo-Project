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

export interface StlViewportProps {
  stlUrl: string;
  title: string;
  software?: string;
  bodyCount?: number;
  triangleCount?: number;
  formatLabel?: 'GLB' | 'STL';
  className?: string;
}

type RenderMode = 'shaded' | 'wireframe';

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
  className,
}: StlViewportProps) {
  const isGlb = isGlbPath(stlUrl);
  const activeFormat = formatLabel ?? (isGlb ? 'GLB' : 'STL');
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasHostRef = useRef<HTMLDivElement>(null);

  const [renderMode, setRenderMode] = useState<RenderMode>('shaded');
  const [showGrid, setShowGrid] = useState<boolean>(true);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState<number>(0);

  // Refs to live Three.js objects for interactive controls
  const materialsRef = useRef<THREE.Material[]>([]);
  const gridRef = useRef<THREE.GridHelper | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const isoPosRef = useRef<THREE.Vector3>(new THREE.Vector3(120, 90, 130));

  // Keep latest renderMode & showGrid accessible inside loader callback
  const renderModeRef = useRef<RenderMode>(renderMode);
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
        (mat as THREE.MeshStandardMaterial).wireframe = renderMode === 'wireframe';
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

  // Initialize Three.js scene and load STL whenever stlUrl or retryKey changes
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

    // Scene
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x111318);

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
        powerPreference: 'high-performance',
      });
    } catch {
      setLoading(false);
      setError('WebGL tidak tersedia di browser ini.');
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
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

    // 3-Point Studio Lighting (bright balanced studio so PBR GLB colors pop cleanly)
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.55);
    scene.add(ambientLight);

    const hemiLight = new THREE.HemisphereLight(0xf8fafc, 0x222730, 0.95);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.65);
    keyLight.position.set(1.4, 2.0, 1.6);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xe0e7ff, 0.75);
    fillLight.position.set(-1.6, 0.8, 1.2);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xbfdbfe, 0.65);
    rimLight.position.set(-0.6, 1.2, -1.8);
    scene.add(rimLight);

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
          const list = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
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

      // Place ground grid cleanly underneath the model
      const gridSize = Math.max(Math.ceil(radius * 4.2), 20);
      const gridDivisions = 24;
      gridHelper = new THREE.GridHelper(
        gridSize,
        gridDivisions,
        0x2d3542,
        0x1c212b
      );
      const gridY = Number.isFinite(box.min.y) ? box.min.y - radius * 0.004 : -radius * 0.5;
      gridHelper.position.y = gridY;
      gridHelper.visible = showGridRef.current;
      gridRef.current = gridHelper;
      scene.add(gridHelper);

      // Auto-fit camera distance to bounding sphere
      const halfFovRad = THREE.MathUtils.degToRad(fov / 2);
      const fitDist = (radius / Math.sin(halfFovRad)) * 1.16;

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
          setError('Gagal memuat file model 3D (.glb).');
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
            color: 0xc9d1d9,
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
          setError('Gagal memuat file model 3D (.stl).');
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
            const list = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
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
        'relative h-full w-full select-none overflow-hidden bg-[#111318]',
        className
      )}
    >
      {/* WebGL Canvas Host */}
      <div
        ref={canvasHostRef}
        className="h-full w-full cursor-grab active:cursor-grabbing"
        aria-label={`Interactive 3D STL viewport for ${title}`}
      />

      {/* Loading Overlay */}
      {loading && !error && (
        <div className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#111318]/80 backdrop-blur-[2px]">
          <div className="flex flex-col items-center gap-3 rounded-[8px] border border-[#FFFFFF14] bg-[#161B22]/90 px-5 py-4">
            <Loader2 className="h-5 w-5 animate-spin text-[#2F81F7]" />
            <div className="flex flex-col items-center gap-1">
              <span className="text-[12px] font-medium text-[#F0F2F5]">
                Memuat geometri 3D...
              </span>
              <span className="font-mono text-[11px] text-[#8B949E]">
                {progress !== null ? `${progress}%` : `Fetching .${activeFormat}`}
              </span>
            </div>
            {progress !== null && (
              <div className="h-1 w-36 overflow-hidden rounded-full bg-[#21262D]">
                <div
                  className="h-full bg-[#2F81F7] transition-all duration-150"
                  style={{ width: `${progress}%` }}
                />
              </div>
            )}
          </div>
        </div>
      )}

      {/* Error Overlay */}
      {error && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#111318]/90 p-6 text-center">
          <div className="flex max-w-xs flex-col items-center gap-2.5 rounded-[8px] border border-[#FFFFFF14] bg-[#161B22] p-5">
            <TriangleAlert className="h-6 w-6 text-amber-400" />
            <p className="text-[13px] font-medium text-[#F0F2F5]">{error}</p>
            <p className="font-mono text-[11px] text-[#8B949E]">{stlUrl}</p>
            <button
              type="button"
              onClick={() => setRetryKey((k) => k + 1)}
              className="mt-1 rounded-[6px] bg-[#2F81F7] px-3 py-1.5 text-[12px] font-medium text-white transition-colors hover:bg-[#388BFD]"
            >
              Coba Lagi
            </button>
          </div>
        </div>
      )}

      {/* Top-Left HUD: Model Name + Interaction Hint */}
      <div className="pointer-events-none absolute left-4 top-4 z-10 max-w-[calc(100%-96px)]">
        <h1 className="truncate text-[16px] font-semibold tracking-tight text-[#F0F2F5]">
          {title}
        </h1>
        <p className="mt-0.5 truncate font-mono text-[11px] text-[#8B949E]">
          {softwareLabel} Assembly · Drag untuk putar · Scroll untuk zoom
        </p>
      </div>

      {/* Top-Right HUD: 56×56 ISO / X Y Z Orientation Indicator (click to reset ISO) */}
      <button
        type="button"
        onClick={handleResetView}
        title="Reset ke tampilan ISO"
        aria-label="Reset camera to ISO view"
        className="group absolute right-4 top-4 z-10 flex h-[56px] w-[56px] flex-col items-center justify-center rounded-[6px] border border-[#FFFFFF18] bg-[#161B22CC] backdrop-blur-md transition-colors hover:border-[#2F81F7]/60 hover:bg-[#1C222B]"
      >
        <svg
          viewBox="0 0 36 30"
          className="h-7 w-8"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          {/* Y-up axis (Z-up in CAD) */}
          <line
            x1="18"
            y1="17"
            x2="18"
            y2="5"
            stroke="#2F81F7"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <text
            x="18"
            y="4"
            textAnchor="middle"
            fill="#58A6FF"
            fontSize="5.5"
            fontFamily="monospace"
            fontWeight="700"
          >
            Z
          </text>
          {/* X axis (right-down) */}
          <line
            x1="18"
            y1="17"
            x2="28"
            y2="23"
            stroke="#F85149"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <text
            x="31"
            y="26"
            textAnchor="middle"
            fill="#FF7B72"
            fontSize="5.5"
            fontFamily="monospace"
            fontWeight="700"
          >
            X
          </text>
          {/* Y axis (left-down) */}
          <line
            x1="18"
            y1="17"
            x2="8"
            y2="23"
            stroke="#3FB950"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <text
            x="5"
            y="26"
            textAnchor="middle"
            fill="#56D364"
            fontSize="5.5"
            fontFamily="monospace"
            fontWeight="700"
          >
            Y
          </text>
          <circle cx="18" cy="17" r="1.6" fill="#F0F2F5" />
        </svg>
        <span className="font-mono text-[9px] font-semibold tracking-[0.12em] text-[#8B949E] group-hover:text-[#F0F2F5]">
          ISO
        </span>
      </button>

      {/* Bottom-Left HUD: Mono Status */}
      <div className="pointer-events-none absolute bottom-4 left-4 z-10 hidden sm:block">
        <div className="font-mono text-[11px] tracking-[0.04em] text-[#8B949E]">
          {activeFormat} {isGlb ? 'COLOR PBR' : 'MESH'} · {bodyLabel}
          {typeof triangleCount === 'number'
            ? ` · ${triangleCount.toLocaleString('en-US')} TRIS`
            : ''}{' '}
          · MM
        </div>
      </div>

      {/* Bottom-Center HUD: Compact Floating Toolbar */}
      <div className="absolute bottom-4 left-1/2 z-10 -translate-x-1/2">
        <div
          role="toolbar"
          aria-label="Viewport controls"
          className="flex items-center gap-0.5 rounded-[8px] border border-[#FFFFFF14] bg-[#161B22E6] p-1 shadow-lg shadow-black/30 backdrop-blur-md"
        >
          <button
            type="button"
            onClick={() => setRenderMode('shaded')}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-[6px] px-2.5 py-1.5 text-[12px] font-medium transition-colors',
              renderMode === 'shaded'
                ? 'bg-[#2F81F7]/18 text-[#F0F2F5]'
                : 'text-[#8B949E] hover:bg-[#FFFFFF0A] hover:text-[#F0F2F5]'
            )}
            title="Mode Shaded"
          >
            <Box
              className={cn(
                'h-3.5 w-3.5',
                renderMode === 'shaded' ? 'text-[#2F81F7]' : 'text-current'
              )}
            />
            <span className="hidden sm:inline">Shaded</span>
          </button>

          <button
            type="button"
            onClick={() => setRenderMode('wireframe')}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-[6px] px-2.5 py-1.5 text-[12px] font-medium transition-colors',
              renderMode === 'wireframe'
                ? 'bg-[#2F81F7]/18 text-[#F0F2F5]'
                : 'text-[#8B949E] hover:bg-[#FFFFFF0A] hover:text-[#F0F2F5]'
            )}
            title="Mode Wireframe"
          >
            <Waypoints
              className={cn(
                'h-3.5 w-3.5',
                renderMode === 'wireframe' ? 'text-[#2F81F7]' : 'text-current'
              )}
            />
            <span className="hidden sm:inline">Wireframe</span>
          </button>

          <span className="mx-0.5 h-4 w-px bg-[#FFFFFF14]" aria-hidden="true" />

          <button
            type="button"
            onClick={() => setShowGrid((prev) => !prev)}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-[6px] px-2.5 py-1.5 text-[12px] font-medium transition-colors',
              showGrid
                ? 'bg-[#FFFFFF0D] text-[#F0F2F5]'
                : 'text-[#8B949E] hover:bg-[#FFFFFF0A] hover:text-[#F0F2F5]'
            )}
            title="Tampilkan / sembunyikan grid"
          >
            <Grid3x3
              className={cn(
                'h-3.5 w-3.5',
                showGrid ? 'text-[#2F81F7]' : 'text-current'
              )}
            />
            <span className="hidden sm:inline">Grid</span>
          </button>

          <button
            type="button"
            onClick={handleResetView}
            className="inline-flex items-center gap-1.5 rounded-[6px] px-2.5 py-1.5 text-[12px] font-medium text-[#8B949E] transition-colors hover:bg-[#FFFFFF0A] hover:text-[#F0F2F5]"
            title="Reset kamera ke sudut ISO"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span className="hidden md:inline">Reset View</span>
          </button>

          <button
            type="button"
            onClick={handleToggleFullscreen}
            className="inline-flex items-center gap-1.5 rounded-[6px] px-2.5 py-1.5 text-[12px] font-medium text-[#8B949E] transition-colors hover:bg-[#FFFFFF0A] hover:text-[#F0F2F5]"
            title={isFullscreen ? 'Keluar Fullscreen' : 'Fullscreen'}
          >
            {isFullscreen ? (
              <Minimize2 className="h-3.5 w-3.5 text-[#2F81F7]" />
            ) : (
              <Maximize2 className="h-3.5 w-3.5" />
            )}
            <span className="hidden md:inline">
              {isFullscreen ? 'Exit' : 'Fullscreen'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
