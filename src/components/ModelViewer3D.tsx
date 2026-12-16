"use client";

import { useEffect, useRef, useState } from "react";
import { Box, Layers, Loader2, Maximize2, Rotate3D, RotateCw } from "lucide-react";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { STLLoader } from "three/addons/loaders/STLLoader.js";

export interface ModelMetrics {
  dimX: number;
  dimY: number;
  dimZ: number;
  volumeCm3?: number;
}

interface ModelViewer3DProps {
  file: File;
  infillPercent: number;
  filamentColor: string;
  onMetricsComputed: (metrics: ModelMetrics) => void;
}

const FILAMENT: Record<string, number> = { black: 0x363940, white: 0xf5f6f8, grey: 0x82868e, special: 0xd4af37 };

function loadStl(buffer: ArrayBuffer, material: THREE.Material) {
  const geometry = new STLLoader().parse(buffer);
  const positions = geometry.getAttribute("position");
  if (!positions?.count || positions.count % 3 !== 0) {
    geometry.dispose();
    throw new Error("Invalid STL geometry");
  }
  geometry.computeVertexNormals();

  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const c = new THREE.Vector3();
  const origin = new THREE.Vector3().fromBufferAttribute(positions, 0);
  let volume = 0;
  for (let i = 0; i < positions.count; i += 3) {
    a.fromBufferAttribute(positions, i).sub(origin);
    b.fromBufferAttribute(positions, i + 1).sub(origin);
    c.fromBufferAttribute(positions, i + 2).sub(origin);
    volume += a.dot(b.cross(c)) / 6;
  }

  return {
    model: new THREE.Mesh(geometry, material),
    volumeCm3: Math.max(0.1, Math.round(Math.abs(volume) / 100) / 10),
    dispose: () => geometry.dispose(),
  };
}

async function loadPreview(file: File, material: THREE.MeshStandardMaterial) {
  const buffer = await file.arrayBuffer();
  if (file.name.toLowerCase().endsWith(".stl")) return loadStl(buffer, material);
  const { parse3mfPreview } = await import("@/lib/preview3mf");
  return { ...parse3mfPreview(buffer, material), volumeCm3: undefined };
}

export function ModelViewer3D({ file, infillPercent, filamentColor, onMetricsComputed }: ModelViewer3DProps) {
  const supported = /\.(stl|3mf)$/i.test(file.name);
  const container = useRef<HTMLDivElement>(null);
  const viewport = useRef<{
    render: () => void;
    reset: () => void;
    tilt: () => void;
    spin: (active: boolean) => void;
  } | null>(null);
  const materialRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const modelRef = useRef<THREE.Object3D | null>(null);
  const [metrics, setMetrics] = useState<ModelMetrics | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [wireframe, setWireframe] = useState(false);
  const [turntable, setTurntable] = useState(false);

  useEffect(() => {
    const element = container.current;
    if (!supported || !element) return;
    let disposed = false;
    let releaseModel: (() => void) | undefined;
    let releaseViewport: (() => void) | undefined;
    const material = new THREE.MeshStandardMaterial({ roughness: 0.65, metalness: 0.05 });
    materialRef.current = material;
    setMetrics(null);
    setError(null);
    setReady(false);

    async function initialize(element: HTMLDivElement) {
      try {
        const { model, volumeCm3, dispose } = await loadPreview(file, material);
        if (disposed) { dispose(); return; }
        releaseModel = dispose;
        modelRef.current = model;

        const size = new THREE.Box3().setFromObject(model, true).getSize(new THREE.Vector3());
        if (![size.x, size.y, size.z, volumeCm3 ?? 0].every(Number.isFinite) || !size.lengthSq()) {
          throw new Error("Invalid model dimensions");
        }
        const measurements = {
          dimX: Math.round(size.x * 10) / 10,
          dimY: Math.round(size.y * 10) / 10,
          dimZ: Math.round(size.z * 10) / 10,
          volumeCm3,
        };
        setMetrics(measurements);
        onMetricsComputed(measurements);

        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(42, 1, 0.01, 100);
        const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        element.appendChild(renderer.domElement);

        const controls = new OrbitControls(camera, renderer.domElement);
        controls.enablePan = false;
        controls.maxPolarAngle = Math.PI / 2 - 0.015;
        controls.minDistance = 0.35;
        controls.maxDistance = 18;
        controls.autoRotateSpeed = 1.2;

        const stage = new THREE.Group();
        const orientation = new THREE.Group();
        stage.add(orientation);
        orientation.add(model);
        scene.add(stage);
        orientation.rotation.x = -Math.PI / 2; // Print models use Z up. The Three.js view uses Y up.
        stage.scale.setScalar(2 / Math.max(size.x, size.y, size.z));
        const grid = new THREE.GridHelper(3.8, 19, 0xa46544, 0x46474f);
        grid.position.y = -0.001;
        scene.add(grid);

        scene.add(new THREE.HemisphereLight(0xffffff, 0x7a7470, 2.1));
        const key = new THREE.DirectionalLight(0xffffff, 2.2);
        key.position.set(4, 6, 5);
        scene.add(key);
        const rim = new THREE.DirectionalLight(0xffa475, 1.7);
        rim.position.set(-4, 3, -4);
        scene.add(rim);

        const render = () => renderer.render(scene, camera);
        const bounds = new THREE.Box3();
        const center = new THREE.Vector3();
        function frame() {
          bounds.getCenter(center);
          const radius = bounds.getSize(new THREE.Vector3()).length() / 2;
          const vertical = THREE.MathUtils.degToRad(camera.fov / 2);
          const fit = Math.min(vertical, Math.atan(Math.tan(vertical) * camera.aspect));
          const distance = Math.max(2.5, radius / Math.sin(fit) * 1.15);
          controls.target.copy(center);
          camera.position.copy(center).add(new THREE.Vector3(1, 0.72, 1.35).normalize().multiplyScalar(distance));
          controls.update();
        }
        function seat() {
          stage.position.set(0, 0, 0);
          bounds.setFromObject(stage, true).getCenter(center);
          stage.position.set(-center.x, -bounds.min.y, -center.z);
          bounds.translate(stage.position);
          frame();
        }
        function resize() {
          const width = element.clientWidth;
          const height = element.clientHeight;
          if (!width || !height) return;
          const previousAspect = camera.aspect;
          camera.aspect = width / height;
          camera.updateProjectionMatrix();
          renderer.setSize(width, height);
          if (camera.aspect < previousAspect && !bounds.isEmpty()) frame();
          render();
        }

        controls.addEventListener("change", render);
        const observer = new ResizeObserver(resize);
        releaseViewport = () => {
          observer.disconnect();
          renderer.setAnimationLoop(null);
          controls.dispose();
          grid.dispose();
          renderer.dispose();
          renderer.domElement.remove();
          viewport.current = null;
        };

        resize();
        seat();
        observer.observe(element);
        viewport.current = {
          render,
          reset: () => { orientation.rotation.x = -Math.PI / 2; seat(); },
          tilt: () => { orientation.rotation.x += Math.PI / 2; seat(); },
          spin: (active) => {
            controls.autoRotate = active;
            renderer.setAnimationLoop(active ? () => controls.update() : null);
          },
        };
        setReady(true);
      } catch (cause) {
        if (disposed) return;
        console.warn("Model preview could not load", cause);
        setError("Couldn’t show this model. Try replacing the file or exporting it again.");
      }
    }
    if (element) void initialize(element);

    return () => {
      disposed = true;
      releaseViewport?.();
      releaseModel?.();
      material.dispose();
      materialRef.current = null;
      modelRef.current = null;
    };
  }, [file, supported, onMetricsComputed]);

  useEffect(() => {
    const material = materialRef.current;
    if (!material) return;
    material.color.setHex(FILAMENT[filamentColor] ?? FILAMENT.black);
    modelRef.current?.traverse((object) => {
      if (object instanceof THREE.Mesh && object.material instanceof THREE.MeshStandardMaterial) object.material.wireframe = wireframe;
    });
    viewport.current?.render();
  }, [file, filamentColor, wireframe, ready]);

  useEffect(() => { if (ready) viewport.current?.spin(turntable); }, [file, ready, turntable]);

  const tools = "grid h-9 w-9 place-items-center rounded-md text-zinc-300 hover:bg-white/10 hover:text-white aria-pressed:bg-[#ff5b1f]/20 aria-pressed:text-[#ff9a6b]";

  return (
    <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#16171a] text-zinc-200">
      <div className="flex min-h-[54px] flex-wrap items-center justify-between gap-2 border-b border-white/10 px-3 py-2 sm:px-4">
        <span className="mono min-w-0 flex-1 truncate text-[12px]" title={file.name}>{file.name}</span>
        {ready && (
          <div className="flex items-center gap-0.5" role="group" aria-label="Preview controls">
            <button type="button" className={tools} aria-label="Auto-rotate" aria-pressed={turntable} title="Auto-rotate" onClick={() => setTurntable((active) => !active)}><RotateCw size={15} /></button>
            <button type="button" className={tools} aria-label="Wireframe" aria-pressed={wireframe} title="Wireframe" onClick={() => setWireframe((active) => !active)}><Layers size={15} /></button>
            <button type="button" className={tools} aria-label="Tilt model 90° in preview" title="Tilt model 90° in preview" onClick={() => viewport.current?.tilt()}><Rotate3D size={15} /></button>
            <button type="button" className={tools} aria-label="Reset preview" title="Reset preview" onClick={() => viewport.current?.reset()}><Maximize2 size={15} /></button>
          </div>
        )}
      </div>

      {supported ? (
        <div className="relative h-72 bg-[radial-gradient(ellipse_at_50%_48%,#282a31,transparent_80%)] sm:h-80 lg:h-[360px]">
          <div ref={container} className="h-full w-full cursor-grab select-none active:cursor-grabbing" role="img" aria-label="Interactive 3D model preview on a build plate" />
          {!ready && (
            <div className="absolute inset-0 grid place-content-center justify-items-center gap-3 px-6 text-center text-sm text-zinc-300" role={error ? "alert" : "status"}>
              {error ?? <><Loader2 className="animate-spin text-[#ff9a6b]" size={22} /> Loading model preview…</>}
            </div>
          )}
          {ready && <p className="pointer-events-none absolute bottom-3 left-4 text-xs text-zinc-300">Drag to rotate. Scroll or pinch to zoom.</p>}
        </div>
      ) : (
        <div className="grid min-h-36 place-content-center justify-items-center gap-3 px-6 text-center text-sm text-zinc-300">
          <Box className="text-[#ff9a6b]" size={24} />
          <p>This format is reviewed manually.</p>
        </div>
      )}

      {metrics && (
        <dl className="flex flex-wrap items-center gap-x-8 gap-y-3 border-t border-white/10 px-4 py-4 text-xs sm:px-5">
          <div><dt className="text-zinc-400">Dimensions</dt><dd className="mono">{metrics.dimX} × {metrics.dimY} × {metrics.dimZ} mm</dd></div>
          {metrics.volumeCm3 !== undefined && (
            <div><dt className="text-zinc-400">Est. weight</dt><dd className="mono">~{Math.max(1, Math.round(metrics.volumeCm3 * 1.24 * (infillPercent / 100 + 0.16)))} g</dd></div>
          )}
        </dl>
      )}
    </div>
  );
}
