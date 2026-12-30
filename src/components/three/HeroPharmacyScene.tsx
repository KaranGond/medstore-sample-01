"use client";

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { Layers, RotateCw, Sparkles } from "lucide-react";
import {
  createGlowParticleTexture,
  createSoftShadowTexture,
} from "./textures";

const THEMES = [
  { id: "emerald", label: "Clinical Teal", hex: "#0D9488", orb: "#2DD4BF" },
  { id: "cobalt", label: "Bio Cobalt", hex: "#0284C7", orb: "#38BDF8" },
  { id: "amber", label: "Vital Amber", hex: "#D97706", orb: "#FBBF24" },
] as const;

export function HeroPharmacyScene() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [themeIndex, setThemeIndex] = useState(0);
  const [exploded, setExploded] = useState(false);
  const [webglFailed, setWebglFailed] = useState(false);

  const explodedRef = useRef(exploded);
  const themeRef = useRef(THEMES[themeIndex]);

  useEffect(() => {
    explodedRef.current = exploded;
  }, [exploded]);

  useEffect(() => {
    themeRef.current = THEMES[themeIndex];
  }, [themeIndex]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    const width = container.clientWidth || 520;
    const height = container.clientHeight || 520;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    // Studio softbox environment reflections via RoomEnvironment
    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 100);
    camera.position.set(0.4, 0.35, width < 420 ? 8.4 : 7.2);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.enableZoom = false;
    controls.autoRotate = false;
    controls.minPolarAngle = Math.PI * 0.28;
    controls.maxPolarAngle = Math.PI * 0.72;

    // Studio lights
    const hemiLight = new THREE.HemisphereLight(0xf0fdfa, 0xcbd5e1, 1.05);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffffff, 2.2);
    keyLight.position.set(4.5, 6.2, 5.2);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x5eead4, 1.6);
    rimLight.position.set(-5.0, 2.5, -4.0);
    scene.add(rimLight);

    const fillLight = new THREE.DirectionalLight(0xe0f2fe, 0.9);
    fillLight.position.set(-3.0, -3.5, 4.0);
    scene.add(fillLight);

    // Master hero assembly
    const assembly = new THREE.Group();
    assembly.rotation.z = -Math.PI * 0.22;
    scene.add(assembly);

    // Shared materials we tint live when user switches theme
    const lowerShellMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(THEMES[0].hex),
      roughness: 0.16,
      metalness: 0.12,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      sheen: 0.25,
    });

    const upperGlassMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#F0FDFA"),
      transmission: 0.9,
      transparent: true,
      opacity: 1,
      ior: 1.48,
      thickness: 0.65,
      roughness: 0.05,
      metalness: 0.0,
      clearcoat: 1.0,
      clearcoatRoughness: 0.03,
      attenuationColor: new THREE.Color("#99F6E4"),
      attenuationDistance: 2.4,
    });

    const collarMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      metalness: 0.92,
      roughness: 0.18,
    });

    const radius = 0.88;
    const halfLen = 0.92;

    // Lower capsule shell
    const lowerGroup = new THREE.Group();
    const lowerCyl = new THREE.Mesh(
      new THREE.CylinderGeometry(radius, radius, halfLen, 64, 1, false),
      lowerShellMat
    );
    lowerCyl.position.y = -halfLen / 2;
    lowerGroup.add(lowerCyl);

    const lowerDome = new THREE.Mesh(
      new THREE.SphereGeometry(radius, 64, 40, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2),
      lowerShellMat
    );
    lowerDome.position.y = -halfLen;
    lowerGroup.add(lowerDome);

    const collarRing = new THREE.Mesh(
      new THREE.TorusGeometry(radius + 0.015, 0.045, 24, 96),
      collarMat
    );
    collarRing.rotation.x = Math.PI / 2;
    collarRing.position.y = 0.01;
    lowerGroup.add(collarRing);

    // Subtle embossed ring groove inside lower shell
    const innerCoreMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.35,
      metalness: 0.1,
    });
    const innerCap = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 0.9, radius * 0.9, 0.16, 48),
      innerCoreMat
    );
    innerCap.position.y = -0.02;
    lowerGroup.add(innerCap);
    assembly.add(lowerGroup);

    // Upper transparent glass shell
    const upperGroup = new THREE.Group();
    const upperCyl = new THREE.Mesh(
      new THREE.CylinderGeometry(radius + 0.025, radius + 0.025, halfLen, 64, 1, true),
      upperGlassMat
    );
    upperCyl.position.y = halfLen / 2;
    upperGroup.add(upperCyl);

    const upperDome = new THREE.Mesh(
      new THREE.SphereGeometry(radius + 0.025, 64, 40, 0, Math.PI * 2, 0, Math.PI / 2),
      upperGlassMat
    );
    upperDome.position.y = halfLen;
    upperGroup.add(upperDome);

    const upperLip = new THREE.Mesh(
      new THREE.TorusGeometry(radius + 0.025, 0.022, 18, 96),
      collarMat
    );
    upperLip.rotation.x = Math.PI / 2;
    upperLip.position.y = 0.03;
    upperGroup.add(upperLip);
    assembly.add(upperGroup);

    // Inner floating micro-spheres (bio-active beads!)
    const beadGroup = new THREE.Group();
    const beadGeo = new THREE.SphereGeometry(1, 24, 24);
    const beadMatPrimary = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(THEMES[0].orb),
      roughness: 0.15,
      metalness: 0.1,
      clearcoat: 0.85,
      emissive: new THREE.Color(THEMES[0].hex),
      emissiveIntensity: 0.25,
    });
    const beadMatPearl = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: 0.18,
      metalness: 0.08,
      clearcoat: 1.0,
    });
    const beadMatGold = new THREE.MeshPhysicalMaterial({
      color: 0x115e59,
      roughness: 0.2,
      metalness: 0.35,
      clearcoat: 0.9,
    });

    interface BeadMeta {
      mesh: THREE.Mesh;
      base: THREE.Vector3;
      phase: number;
      speed: number;
    }
    const beads: BeadMeta[] = [];
    for (let i = 0; i < 30; i++) {
      const r = 0.11 + (i % 4) * 0.022;
      const angle = i * 2.39996;
      const radial = Math.sqrt((i + 1) / 32) * 0.56;
      const y = 0.12 + (i / 30) * 1.16;
      const mat = i % 3 === 0 ? beadMatPrimary : i % 3 === 1 ? beadMatPearl : beadMatGold;
      const mesh = new THREE.Mesh(beadGeo, mat);
      mesh.scale.setScalar(r);
      const base = new THREE.Vector3(Math.cos(angle) * radial, y, Math.sin(angle) * radial);
      mesh.position.copy(base);
      beadGroup.add(mesh);
      beads.push({
        mesh,
        base,
        phase: i * 0.65,
        speed: 0.8 + (i % 5) * 0.22,
      });
    }
    assembly.add(beadGroup);

    // Orbiting molecular ring & atoms
    const orbitGroupA = new THREE.Group();
    const orbitRingMat = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      metalness: 0.82,
      roughness: 0.25,
      transparent: true,
      opacity: 0.42,
    });
    const ringA = new THREE.Mesh(
      new THREE.TorusGeometry(2.15, 0.012, 16, 128),
      orbitRingMat
    );
    ringA.rotation.x = Math.PI * 0.42;
    ringA.rotation.y = Math.PI * 0.15;
    orbitGroupA.add(ringA);

    const atomGeo = new THREE.SphereGeometry(0.11, 24, 24);
    const atomMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(THEMES[0].orb),
      roughness: 0.12,
      metalness: 0.22,
      clearcoat: 1.0,
    });

    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const atom = new THREE.Mesh(
        atomGeo,
        i % 2 === 0 ? atomMat : collarMat
      );
      atom.position.set(Math.cos(a) * 2.15, Math.sin(a) * 2.15, 0);
      atom.scale.setScalar(i % 2 === 0 ? 1.15 : 0.72);
      ringA.add(atom);
    }
    scene.add(orbitGroupA);

    // Second delicate tilted orbital arc
    const orbitGroupB = new THREE.Group();
    const ringB = new THREE.Mesh(
      new THREE.TorusGeometry(2.55, 0.008, 12, 128),
      orbitRingMat
    );
    ringB.rotation.x = Math.PI * 0.62;
    ringB.rotation.y = -Math.PI * 0.28;
    orbitGroupB.add(ringB);
    scene.add(orbitGroupB);

    // Minimalist beveled 3D medical cross charms
    const crossShape = new THREE.Shape();
    const w = 0.075;
    const l = 0.2;
    crossShape.moveTo(-w, l);
    crossShape.lineTo(w, l);
    crossShape.lineTo(w, w);
    crossShape.lineTo(l, w);
    crossShape.lineTo(l, -w);
    crossShape.lineTo(w, -w);
    crossShape.lineTo(w, -l);
    crossShape.lineTo(-w, -l);
    crossShape.lineTo(-w, -w);
    crossShape.lineTo(-l, -w);
    crossShape.lineTo(-l, w);
    crossShape.lineTo(-w, w);
    crossShape.closePath();

    const crossGeo = new THREE.ExtrudeGeometry(crossShape, {
      depth: 0.06,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.02,
      bevelSegments: 4,
    });
    crossGeo.center();

    const crossMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(THEMES[0].hex),
      roughness: 0.14,
      metalness: 0.18,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.88,
    });

    const crossConfigs = [
      { pos: [1.95, 1.32, 0.55] as [number, number, number], scale: 1.0 },
      { pos: [-1.95, -0.95, 0.45] as [number, number, number], scale: 0.82 },
      { pos: [-1.5, 1.55, -0.9] as [number, number, number], scale: 0.65 },
    ];
    const crosses = crossConfigs.map((cfg) => {
      const m = new THREE.Mesh(crossGeo, crossMat);
      m.position.set(...cfg.pos);
      m.scale.setScalar(cfg.scale);
      scene.add(m);
      return { mesh: m, baseY: cfg.pos[1] };
    });

    // Ambient floating glow bokeh particles
    const particleCount = 90;
    const positions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      const rad = 1.8 + Math.random() * 2.8;
      const theta = Math.random() * Math.PI * 2;
      const y = (Math.random() - 0.5) * 4.8;
      positions[i * 3] = Math.cos(theta) * rad;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = Math.sin(theta) * rad - 0.5;
    }
    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    const particleTex = createGlowParticleTexture("#2DD4BF");
    const particleMat = new THREE.PointsMaterial({
      size: 0.11,
      map: particleTex,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
      blending: THREE.NormalBlending,
    });
    const particles = new THREE.Points(particleGeo, particleMat);
    scene.add(particles);

    // Soft radial contact shadow below capsule
    const shadowTex = createSoftShadowTexture();
    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(4.4, 2.6),
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        depthWrite: false,
      })
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = -2.25;
    scene.add(shadowPlane);

    // Mouse parallax & reduced motion
    const pointer = { x: 0, y: 0 };
    const handlePointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
    };
    container.addEventListener("pointermove", handlePointerMove);

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    let visible = true;
    const io = new IntersectionObserver(
      (entries) => {
        visible = entries.some((entry) => entry.isIntersecting);
      },
      { threshold: 0.05 }
    );
    io.observe(container);

    const ro = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (!rect || rect.width < 10 || rect.height < 10) return;
      camera.aspect = rect.width / rect.height;
      camera.position.z = rect.width < 420 ? 8.4 : 7.2;
      camera.updateProjectionMatrix();
      renderer.setSize(rect.width, rect.height);
    });
    ro.observe(container);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglFailed(true);
    };
    renderer.domElement.addEventListener("webglcontextlost", onContextLost);

    const targetColor = new THREE.Color(THEMES[0].hex);
    const targetOrb = new THREE.Color(THEMES[0].orb);
    let currentExplode = 0;
    const startTime = performance.now();
    let rafId = 0;

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      if (!visible) return;

      const t = reducedMotion ? 0 : (performance.now() - startTime) * 0.001;

      // Smoothly transition theme colors
      targetColor.set(themeRef.current.hex);
      targetOrb.set(themeRef.current.orb);
      lowerShellMat.color.lerp(targetColor, 0.08);
      crossMat.color.lerp(targetColor, 0.08);
      beadMatPrimary.color.lerp(targetOrb, 0.08);
      beadMatPrimary.emissive.lerp(targetColor, 0.08);
      atomMat.color.lerp(targetOrb, 0.08);
      upperGlassMat.attenuationColor.lerp(targetOrb, 0.06);

      // Explode transition
      const goalExplode = explodedRef.current ? 1 : 0;
      currentExplode += (goalExplode - currentExplode) * 0.08;
      upperGroup.position.y = currentExplode * 0.72;
      lowerGroup.position.y = -currentExplode * 0.34;
      beadGroup.position.y = currentExplode * 0.14;

      // Floating organic capsule motion + pointer tilt
      assembly.position.y = Math.sin(t * 0.9) * 0.14;
      assembly.rotation.y = t * 0.32 + pointer.x * 0.28;
      assembly.rotation.x = pointer.y * 0.14 + Math.cos(t * 0.65) * 0.06;

      // Beads gently swirling inside glass chamber
      for (const b of beads) {
        const spread = 1 + currentExplode * 0.28;
        b.mesh.position.x = b.base.x * spread + Math.sin(t * b.speed + b.phase) * 0.045;
        b.mesh.position.y =
          b.base.y +
          currentExplode * 0.32 * (b.base.y / 1.4) +
          Math.cos(t * b.speed * 0.9 + b.phase) * 0.055;
        b.mesh.position.z = b.base.z * spread + Math.cos(t * b.speed * 0.8 + b.phase) * 0.045;
      }

      orbitGroupA.rotation.y = -t * 0.22;
      orbitGroupA.rotation.z = Math.sin(t * 0.35) * 0.12;
      orbitGroupB.rotation.y = t * 0.16;
      orbitGroupB.rotation.x = Math.cos(t * 0.25) * 0.08;

      crosses.forEach((c, idx) => {
        c.mesh.rotation.y = t * (0.45 + idx * 0.12);
        c.mesh.rotation.x = Math.sin(t * 0.5 + idx) * 0.25;
        c.mesh.position.y = c.baseY + Math.sin(t * 0.8 + idx * 1.4) * 0.12;
      });

      particles.rotation.y = t * 0.04;
      shadowPlane.scale.setScalar(1 - assembly.position.y * 0.35);

      controls.update();
      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(rafId);
      io.disconnect();
      ro.disconnect();
      container.removeEventListener("pointermove", handlePointerMove);
      renderer.domElement.removeEventListener("webglcontextlost", onContextLost);
      controls.dispose();
      envTarget.dispose();
      pmrem.dispose();
      particleTex.dispose();
      shadowTex.dispose();
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.Points) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose());
          } else {
            obj.material.dispose();
          }
        }
      });
      renderer.dispose();
    };
  }, []);

  return (
    <div className="relative h-[320px] w-full min-[420px]:h-[380px] sm:h-[460px] lg:h-[520px] xl:h-[580px]">
      {/* Soft clinical studio halo */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-6 rounded-full opacity-70 blur-3xl transition-colors duration-700"
        style={{
          background: `radial-gradient(circle at 50% 45%, ${THEMES[themeIndex].orb}45 0%, ${THEMES[themeIndex].hex}14 50%, transparent 72%)`,
        }}
      />

      {webglFailed ? (
        <div className="flex h-full w-full items-center justify-center rounded-[2rem] border border-teal-200/70 bg-gradient-to-br from-white via-teal-50/60 to-emerald-50/40 p-8 shadow-xl">
          <div className="relative flex h-64 w-36 -rotate-12 flex-col overflow-hidden rounded-full border border-white/80 shadow-2xl">
            <div className="h-1/2 bg-gradient-to-br from-white/90 via-teal-50/60 to-teal-100/80 backdrop-blur" />
            <div className="h-1/2 bg-gradient-to-br from-teal-500 to-teal-800" />
          </div>
        </div>
      ) : (
        <div
          ref={mountRef}
          className="relative z-10 h-full w-full cursor-grab active:cursor-grabbing"
          aria-label="Interactive 3D pharmacy capsule showcase"
        />
      )}

      {/* Minimal floating HUD controls */}
      <div className="absolute bottom-2.5 left-1/2 z-20 flex max-w-[calc(100%-1rem)] -translate-x-1/2 items-center gap-1.5 overflow-x-auto no-scrollbar rounded-full border border-slate-200/80 bg-white/85 px-2.5 py-1.5 whitespace-nowrap shadow-lg shadow-slate-900/5 backdrop-blur-md sm:bottom-3">
        <div className="flex items-center gap-1.5 pr-1.5">
          {THEMES.map((t, idx) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setThemeIndex(idx)}
              title={t.label}
              aria-label={`Switch 3D capsule finish to ${t.label}`}
              className={`h-5 w-5 rounded-full border-2 transition-transform hover:scale-110 ${
                idx === themeIndex
                  ? "scale-110 border-slate-900 shadow-sm"
                  : "border-white"
              }`}
              style={{ backgroundColor: t.hex }}
            />
          ))}
        </div>
        <span className="h-4 w-px bg-slate-200" />
        <button
          type="button"
          onClick={() => setExploded((v) => !v)}
          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold transition ${
            exploded
              ? "bg-teal-600 text-white"
              : "text-slate-700 hover:bg-slate-100"
          }`}
        >
          <Layers className="h-3.5 w-3.5" />
          {exploded ? "Assemble" : "Inspect"}
        </button>
        <span className="hidden items-center gap-1 px-2 text-[11px] font-medium text-slate-500 sm:inline-flex">
          <RotateCw className="h-3 w-3" />
          Drag 360°
        </span>
      </div>

      {/* Subtle corner badge */}
      <div className="pointer-events-none absolute top-4 right-4 z-20 inline-flex items-center gap-1.5 rounded-full border border-teal-200/70 bg-white/80 px-3 py-1 text-[11px] font-semibold text-teal-800 shadow-sm backdrop-blur-md">
        <Sparkles className="h-3 w-3 text-teal-600" />
        Interactive 3D Lab
      </div>
    </div>
  );
}
