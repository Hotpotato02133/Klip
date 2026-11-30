"use client";

import * as React from "react";
import { Pause, Play } from "lucide-react";
import { useTheme } from "next-themes";
import * as THREE from "three";
import { cn } from "@/lib/utils";

interface ThreeHeroSceneProps {
  /** Incrementing this counter fires a live signal burst across the 3D routing arcs. */
  pulseTrigger?: number;
  className?: string;
}

interface SignalPacket {
  curve: THREE.QuadraticBezierCurve3;
  mesh: THREE.Mesh;
  ring: THREE.Mesh;
  progress: number;
  speed: number;
}

interface SceneThemeColors {
  fog: number;
  wire: number;
  wireOpacity: number;
  points: number;
  pointsOpacity: number;
  arcPrimary: number;
  arcSecondary: number;
  arcOpacity: number;
  packetPrimary: number;
  packetSecondary: number;
  nodeColor: number;
}

const DARK_COLORS: SceneThemeColors = {
  fog: 0x09090d,
  wire: 0x263240,
  wireOpacity: 0.42,
  points: 0x34d399,
  pointsOpacity: 0.5,
  arcPrimary: 0x10b981,
  arcSecondary: 0x38bdf8,
  arcOpacity: 0.46,
  packetPrimary: 0x6ee7b7,
  packetSecondary: 0x7dd3fc,
  nodeColor: 0x34d399,
};

const LIGHT_COLORS: SceneThemeColors = {
  fog: 0xfafaf8,
  wire: 0xcbd5e1,
  wireOpacity: 0.65,
  points: 0x059669,
  pointsOpacity: 0.42,
  arcPrimary: 0x059669,
  arcSecondary: 0x0284c7,
  arcOpacity: 0.36,
  packetPrimary: 0x047857,
  packetSecondary: 0x0369a1,
  nodeColor: 0x059669,
};

const ROUTE_ARCS: ReadonlyArray<{
  start: [number, number, number];
  end: [number, number, number];
  height: number;
  speed: number;
  secondary?: boolean;
}> = [
  { start: [-11.5, 0, 3.2], end: [2.4, 0, -2.5], height: 3.4, speed: 0.24 },
  { start: [-9.2, 0, -4.6], end: [6.8, 0, 1.8], height: 4.1, speed: 0.19, secondary: true },
  { start: [-5.4, 0, 5.1], end: [9.5, 0, -3.2], height: 4.5, speed: 0.22 },
  { start: [10.8, 0, 3.5], end: [-3.1, 0, -3.8], height: 3.8, speed: 0.21, secondary: true },
  { start: [-12.2, 0, -1.0], end: [11.2, 0, 0.4], height: 5.2, speed: 0.16 },
  { start: [4.2, 0, 5.4], end: [-7.5, 0, -2.1], height: 3.6, speed: 0.25, secondary: true },
  { start: [-2.8, 0, 4.6], end: [11.6, 0, -1.5], height: 3.9, speed: 0.2 },
  { start: [8.4, 0, -4.8], end: [-6.4, 0, 2.2], height: 4.2, speed: 0.18, secondary: true },
];

function subscribeReducedMotion(callback: () => void): () => void {
  const query = window.matchMedia("(prefers-reduced-motion: reduce)");
  query.addEventListener("change", callback);
  return () => query.removeEventListener("change", callback);
}

function getReducedMotionSnapshot(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function getReducedMotionServerSnapshot(): boolean {
  return false;
}

export function ThreeHeroScene({
  pulseTrigger = 0,
  className,
}: ThreeHeroSceneProps) {
  const containerRef = React.useRef<HTMLDivElement | null>(null);
  const { resolvedTheme } = useTheme();
  const prefersReducedMotion = React.useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    getReducedMotionServerSnapshot
  );
  const [userPaused, setUserPaused] = React.useState<boolean | null>(null);
  const effectivePaused = userPaused ?? prefersReducedMotion;

  const isPausedRef = React.useRef(effectivePaused);
  const burstRef = React.useRef(0);
  const themeMaterialsRef = React.useRef<{
    scene: THREE.Scene;
    wireMat: THREE.MeshBasicMaterial;
    pointsMat: THREE.PointsMaterial;
    arcPrimaryMat: THREE.LineBasicMaterial;
    arcSecondaryMat: THREE.LineBasicMaterial;
    packetPrimaryMat: THREE.MeshBasicMaterial;
    packetSecondaryMat: THREE.MeshBasicMaterial;
    nodeMat: THREE.MeshBasicMaterial;
    renderFrame: () => void;
  } | null>(null);

  React.useEffect(() => {
    isPausedRef.current = effectivePaused;
  }, [effectivePaused]);

  // Trigger a kinetic signal burst whenever a new short link is created
  React.useEffect(() => {
    if (pulseTrigger > 0) {
      burstRef.current = 1;
    }
  }, [pulseTrigger]);

  // Update Three.js materials smoothly when theme changes
  React.useEffect(() => {
    const refs = themeMaterialsRef.current;
    if (!refs) return;

    const palette = resolvedTheme === "light" ? LIGHT_COLORS : DARK_COLORS;
    refs.scene.fog = new THREE.FogExp2(palette.fog, 0.046);
    refs.wireMat.color.setHex(palette.wire);
    refs.wireMat.opacity = palette.wireOpacity;
    refs.pointsMat.color.setHex(palette.points);
    refs.pointsMat.opacity = palette.pointsOpacity;
    refs.arcPrimaryMat.color.setHex(palette.arcPrimary);
    refs.arcPrimaryMat.opacity = palette.arcOpacity;
    refs.arcSecondaryMat.color.setHex(palette.arcSecondary);
    refs.arcSecondaryMat.opacity = palette.arcOpacity;
    refs.packetPrimaryMat.color.setHex(palette.packetPrimary);
    refs.packetSecondaryMat.color.setHex(palette.packetSecondary);
    refs.nodeMat.color.setHex(palette.nodeColor);
    refs.renderFrame();
  }, [resolvedTheme]);

  React.useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      return;
    }

    const isLight =
      document.documentElement.classList.contains("light") ||
      (!document.documentElement.classList.contains("dark") &&
        window.matchMedia("(prefers-color-scheme: light)").matches);
    const palette = isLight ? LIGHT_COLORS : DARK_COLORS;

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(palette.fog, 0.046);

    const width = Math.max(container.clientWidth, 1);
    const height = Math.max(container.clientHeight, 1);
    const camera = new THREE.PerspectiveCamera(46, width / height, 0.1, 100);
    camera.position.set(0, 6.2, 13.8);
    camera.lookAt(0, -0.4, 0);

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";
    renderer.domElement.setAttribute("aria-hidden", "true");
    container.appendChild(renderer.domElement);

    const rootGroup = new THREE.Group();
    rootGroup.position.set(0, -1.6, 0);
    scene.add(rootGroup);

    // 1. Sculpted kinetic routing wave lattice
    const planeGeo = new THREE.PlaneGeometry(34, 20, 46, 28);
    planeGeo.rotateX(-Math.PI / 2);

    const posAttr = planeGeo.attributes.position as THREE.BufferAttribute;
    const vertexCount = posAttr.count;
    const basePositions = new Float32Array(vertexCount * 3);
    for (let i = 0; i < vertexCount; i++) {
      basePositions[i * 3] = posAttr.getX(i);
      basePositions[i * 3 + 1] = posAttr.getY(i);
      basePositions[i * 3 + 2] = posAttr.getZ(i);
    }

    const wireMat = new THREE.MeshBasicMaterial({
      color: palette.wire,
      wireframe: true,
      transparent: true,
      opacity: palette.wireOpacity,
    });
    const latticeMesh = new THREE.Mesh(planeGeo, wireMat);
    rootGroup.add(latticeMesh);

    const pointsMat = new THREE.PointsMaterial({
      color: palette.points,
      size: 0.085,
      transparent: true,
      opacity: palette.pointsOpacity,
      sizeAttenuation: true,
    });
    const latticePoints = new THREE.Points(planeGeo, pointsMat);
    rootGroup.add(latticePoints);

    // 2. Curved 3D redirect routing arcs + edge nodes + light packets
    const arcPrimaryMat = new THREE.LineBasicMaterial({
      color: palette.arcPrimary,
      transparent: true,
      opacity: palette.arcOpacity,
    });
    const arcSecondaryMat = new THREE.LineBasicMaterial({
      color: palette.arcSecondary,
      transparent: true,
      opacity: palette.arcOpacity,
    });
    const packetPrimaryMat = new THREE.MeshBasicMaterial({
      color: palette.packetPrimary,
    });
    const packetSecondaryMat = new THREE.MeshBasicMaterial({
      color: palette.packetSecondary,
    });
    const nodeMat = new THREE.MeshBasicMaterial({
      color: palette.nodeColor,
      transparent: true,
      opacity: 0.72,
    });

    const packetGeo = new THREE.SphereGeometry(0.11, 14, 14);
    const ringGeo = new THREE.RingGeometry(0.16, 0.24, 20);
    const nodeGeo = new THREE.CircleGeometry(0.14, 18);
    nodeGeo.rotateX(-Math.PI / 2);

    const disposableGeometries: THREE.BufferGeometry[] = [
      planeGeo,
      packetGeo,
      ringGeo,
      nodeGeo,
    ];
    const packets: SignalPacket[] = [];

    ROUTE_ARCS.forEach((def, idx) => {
      const startVec = new THREE.Vector3(...def.start);
      const endVec = new THREE.Vector3(...def.end);
      const midVec = startVec
        .clone()
        .add(endVec)
        .multiplyScalar(0.5);
      midVec.y += def.height;

      const curve = new THREE.QuadraticBezierCurve3(startVec, midVec, endVec);
      const curvePoints = curve.getPoints(44);
      const lineGeo = new THREE.BufferGeometry().setFromPoints(curvePoints);
      disposableGeometries.push(lineGeo);

      const line = new THREE.Line(
        lineGeo,
        def.secondary ? arcSecondaryMat : arcPrimaryMat
      );
      rootGroup.add(line);

      const startNode = new THREE.Mesh(nodeGeo, nodeMat);
      startNode.position.set(startVec.x, 0.05, startVec.z);
      rootGroup.add(startNode);

      const endNode = new THREE.Mesh(nodeGeo, nodeMat);
      endNode.position.set(endVec.x, 0.05, endVec.z);
      rootGroup.add(endNode);

      const pMat = def.secondary ? packetSecondaryMat : packetPrimaryMat;
      const packetMesh = new THREE.Mesh(packetGeo, pMat);
      const haloMesh = new THREE.Mesh(ringGeo, nodeMat);
      rootGroup.add(packetMesh);
      rootGroup.add(haloMesh);

      packets.push({
        curve,
        mesh: packetMesh,
        ring: haloMesh,
        progress: (idx * 0.17) % 1,
        speed: def.speed,
      });
    });

    const pointer = { x: 0, y: 0, targetX: 0, targetY: 0 };
    const handlePointerMove = (event: PointerEvent) => {
      pointer.targetX = (event.clientX / window.innerWidth) * 2 - 1;
      pointer.targetY = (event.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener("pointermove", handlePointerMove, { passive: true });

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const nextWidth = Math.max(Math.floor(entry.contentRect.width), 1);
      const nextHeight = Math.max(Math.floor(entry.contentRect.height), 1);
      camera.aspect = nextWidth / nextHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(nextWidth, nextHeight, false);
      renderer.render(scene, camera);
    });
    resizeObserver.observe(container);

    let isVisible = true;
    const intersectionObserver = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
      },
      { rootMargin: "120px" }
    );
    intersectionObserver.observe(container);

    const handleVisibilityChange = () => {
      isVisible = document.visibilityState === "visible";
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);

    let elapsed = 0;
    let lastTimestamp = performance.now();
    let rafId = 0;

    const updateGeometry = (time: number, burst: number) => {
      const waveAmp = 0.55 + burst * 0.45;
      for (let i = 0; i < vertexCount; i++) {
        const bx = basePositions[i * 3];
        const bz = basePositions[i * 3 + 2];
        const y =
          Math.sin(bx * 0.34 + time * 0.85) * waveAmp * 0.55 +
          Math.cos(bz * 0.42 + time * 0.65) * waveAmp * 0.45 +
          Math.sin((bx + bz) * 0.22 - time * 0.5) * 0.2;
        posAttr.setY(i, y);
      }
      posAttr.needsUpdate = true;

      for (const packet of packets) {
        const point = packet.curve.getPointAt(packet.progress);
        packet.mesh.position.copy(point);
        packet.mesh.scale.setScalar(1 + burst * 0.75);
        packet.ring.position.copy(point);
        packet.ring.lookAt(camera.position);
        packet.ring.scale.setScalar(1 + burst * 1.4);
      }
    };

    const renderFrame = () => {
      updateGeometry(elapsed, burstRef.current);
      renderer.render(scene, camera);
    };

    themeMaterialsRef.current = {
      scene,
      wireMat,
      pointsMat,
      arcPrimaryMat,
      arcSecondaryMat,
      packetPrimaryMat,
      packetSecondaryMat,
      nodeMat,
      renderFrame,
    };

    renderFrame();

    const tick = (now: number) => {
      rafId = window.requestAnimationFrame(tick);

      const delta = Math.min((now - lastTimestamp) / 1000, 0.05);
      lastTimestamp = now;

      if (!isVisible || isPausedRef.current) {
        return;
      }

      if (burstRef.current > 0.001) {
        burstRef.current = Math.max(0, burstRef.current - delta * 1.15);
      }

      const speedMultiplier = 1 + burstRef.current * 2.4;
      elapsed += delta * speedMultiplier;

      for (const packet of packets) {
        packet.progress = (packet.progress + delta * packet.speed * speedMultiplier) % 1;
      }

      pointer.x += (pointer.targetX - pointer.x) * 0.045;
      pointer.y += (pointer.targetY - pointer.y) * 0.045;
      camera.position.x = pointer.x * 1.35;
      camera.position.y = 6.2 - pointer.y * 0.65;
      camera.lookAt(0, -0.5, 0);

      rootGroup.rotation.y = Math.sin(elapsed * 0.12) * 0.08 + pointer.x * 0.04;

      renderFrame();
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("pointermove", handlePointerMove);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      themeMaterialsRef.current = null;

      for (const geo of disposableGeometries) {
        geo.dispose();
      }
      wireMat.dispose();
      pointsMat.dispose();
      arcPrimaryMat.dispose();
      arcSecondaryMat.dispose();
      packetPrimaryMat.dispose();
      packetSecondaryMat.dispose();
      nodeMat.dispose();
      renderer.dispose();

      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      className={cn(
        "pointer-events-none absolute inset-0 overflow-hidden select-none",
        className
      )}
    >
      {/* Subtle architectural drafting grid underneath WebGL */}
      <div
        className="klip-blueprint-grid absolute inset-0 opacity-40 dark:opacity-25"
        aria-hidden="true"
      />

      {/* Interactive Three.js WebGL stage */}
      <div
        ref={containerRef}
        className="absolute inset-0 h-full w-full"
        aria-hidden="true"
      />

      {/* Soft top/bottom edge scrims so hero typography & next section stay razor-legible */}
      <div
        className="absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-background via-background/60 to-transparent"
        aria-hidden="true"
      />
      <div
        className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-background via-background/85 to-transparent"
        aria-hidden="true"
      />

      {/* Accessible WCAG 2.2.2 Pause / Play control for ambient 3D motion */}
      <div className="pointer-events-auto absolute right-4 bottom-4 z-20 sm:right-6">
        <button
          type="button"
          onClick={() => setUserPaused((prev) => !(prev ?? prefersReducedMotion))}
          aria-label={
            effectivePaused
              ? "Play 3D network animation"
              : "Pause 3D network animation"
          }
          className="inline-flex items-center gap-1.5 rounded-full border border-border/80 bg-background/85 px-2.5 py-1 text-[11px] font-medium text-muted-foreground backdrop-blur-sm transition-colors hover:border-foreground/30 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {effectivePaused ? (
            <>
              <Play className="size-3" aria-hidden="true" />
              <span>Play 3D</span>
            </>
          ) : (
            <>
              <Pause className="size-3" aria-hidden="true" />
              <span>Pause 3D</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}
