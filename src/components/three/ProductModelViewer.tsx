"use client";

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { Layers, Pause, Play, RotateCcw, Sun } from "lucide-react";
import type { ProductForm } from "@/lib/types";
import {
  createDeviceScreenTexture,
  createProductLabelTexture,
  createSoftShadowTexture,
} from "./textures";

export interface ProductModelViewerProps {
  name: string;
  brand?: string;
  dosage?: string;
  packSize?: string;
  sku?: string;
  form: ProductForm;
  accentColor?: string;
  requiresRx?: boolean;
  heightClassName?: string;
  compact?: boolean;
}

export function ProductModelViewer({
  name,
  brand = "MedAura Labs",
  dosage = "Clinical Grade",
  packSize = "Sealed Pack",
  sku = "MED-001",
  form,
  accentColor = "#0D9488",
  requiresRx = false,
  heightClassName = "h-[400px] sm:h-[460px]",
  compact = false,
}: ProductModelViewerProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [exploded, setExploded] = useState(false);
  const [autoRotate, setAutoRotate] = useState(true);
  const [warmLight, setWarmLight] = useState(false);
  const [resetTick, setResetTick] = useState(0);
  const [webglFailed, setWebglFailed] = useState(false);

  const explodedRef = useRef(exploded);
  const autoRotateRef = useRef(autoRotate);
  const warmLightRef = useRef(warmLight);

  useEffect(() => {
    explodedRef.current = exploded;
  }, [exploded]);

  useEffect(() => {
    autoRotateRef.current = autoRotate;
  }, [autoRotate]);

  useEffect(() => {
    warmLightRef.current = warmLight;
  }, [warmLight]);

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

    const width = container.clientWidth || 420;
    const height = container.clientHeight || 420;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 100);
    camera.position.set(1.6, 1.05, width < 400 ? 6.0 : 5.2);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.minDistance = 3.2;
    controls.maxDistance = 8.0;
    controls.autoRotate = autoRotateRef.current;
    controls.autoRotateSpeed = 1.6;

    const hemi = new THREE.HemisphereLight(0xffffff, 0xcbd5e1, 1.1);
    scene.add(hemi);

    const key = new THREE.DirectionalLight(0xffffff, 2.0);
    key.position.set(4, 6, 5);
    scene.add(key);

    const rim = new THREE.DirectionalLight(0x99f6e4, 1.2);
    rim.position.set(-4, 2, -4);
    scene.add(rim);

    const disposableTextures: THREE.Texture[] = [];
    const accent = new THREE.Color(accentColor || "#0D9488");
    const model = new THREE.Group();
    scene.add(model);

    // References for subtle Inspect / Explode animations
    let partTop: THREE.Object3D | null = null;
    let partBottom: THREE.Object3D | null = null;
    let partExtra: THREE.Object3D | null = null;

    if (form === "capsule") {
      model.rotation.z = -Math.PI * 0.2;
      const lowerMat = new THREE.MeshPhysicalMaterial({
        color: accent,
        roughness: 0.16,
        metalness: 0.12,
        clearcoat: 1,
        clearcoatRoughness: 0.06,
      });
      const upperMat = new THREE.MeshPhysicalMaterial({
        color: 0xf8fafc,
        transmission: 0.9,
        transparent: true,
        ior: 1.48,
        thickness: 0.5,
        roughness: 0.05,
        clearcoat: 1,
        attenuationColor: accent,
        attenuationDistance: 2.2,
      });
      const ringMat = new THREE.MeshStandardMaterial({
        color: 0xe2e8f0,
        metalness: 0.9,
        roughness: 0.18,
      });

      const r = 0.68;
      const h = 0.72;
      const lower = new THREE.Group();
      const lCyl = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 48), lowerMat);
      lCyl.position.y = -h / 2;
      const lDome = new THREE.Mesh(
        new THREE.SphereGeometry(r, 48, 32, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2),
        lowerMat
      );
      lDome.position.y = -h;
      const collar = new THREE.Mesh(new THREE.TorusGeometry(r + 0.012, 0.036, 18, 64), ringMat);
      collar.rotation.x = Math.PI / 2;
      lower.add(lCyl, lDome, collar);
      model.add(lower);

      const upper = new THREE.Group();
      const uCyl = new THREE.Mesh(
        new THREE.CylinderGeometry(r + 0.02, r + 0.02, h, 48, 1, true),
        upperMat
      );
      uCyl.position.y = h / 2;
      const uDome = new THREE.Mesh(
        new THREE.SphereGeometry(r + 0.02, 48, 32, 0, Math.PI * 2, 0, Math.PI / 2),
        upperMat
      );
      uDome.position.y = h;
      upper.add(uCyl, uDome);
      model.add(upper);

      const beads = new THREE.Group();
      const beadGeo = new THREE.SphereGeometry(0.11, 20, 20);
      const beadMat = new THREE.MeshPhysicalMaterial({
        color: accent,
        roughness: 0.2,
        clearcoat: 0.9,
        emissive: accent,
        emissiveIntensity: 0.22,
      });
      const whiteBeadMat = new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        roughness: 0.16,
        clearcoat: 1,
      });
      for (let i = 0; i < 20; i++) {
        const ang = i * 2.3999;
        const rad = Math.sqrt((i + 1) / 22) * 0.42;
        const b = new THREE.Mesh(beadGeo, i % 2 === 0 ? beadMat : whiteBeadMat);
        b.position.set(Math.cos(ang) * rad, 0.1 + (i / 20) * 0.85, Math.sin(ang) * rad);
        b.scale.setScalar(0.8 + (i % 3) * 0.22);
        beads.add(b);
      }
      model.add(beads);
      partTop = upper;
      partBottom = lower;
      partExtra = beads;
    } else if (form === "bottle") {
      // Clinical UV-shield glass bottle + ribbed cap + dynamic label
      const bottleMat = new THREE.MeshPhysicalMaterial({
        color: 0x3b2718,
        roughness: 0.12,
        metalness: 0.05,
        transmission: 0.45,
        thickness: 0.45,
        ior: 1.52,
        clearcoat: 1.0,
      });
      const profile = [
        new THREE.Vector2(0.0, -1.15),
        new THREE.Vector2(0.68, -1.15),
        new THREE.Vector2(0.76, -1.04),
        new THREE.Vector2(0.76, 0.48),
        new THREE.Vector2(0.72, 0.68),
        new THREE.Vector2(0.46, 0.88),
        new THREE.Vector2(0.44, 1.06),
      ];
      const body = new THREE.Mesh(new THREE.LatheGeometry(profile, 64), bottleMat);
      model.add(body);

      // Wrap-around product label from live SQLite fields
      const labelTex = createProductLabelTexture({
        name,
        brand,
        dosage,
        packSize,
        sku,
        accentColor,
        requiresRx,
        wrap: true,
      });
      disposableTextures.push(labelTex);
      const label = new THREE.Mesh(
        new THREE.CylinderGeometry(0.768, 0.768, 1.18, 64, 1, true),
        new THREE.MeshStandardMaterial({
          map: labelTex,
          roughness: 0.55,
          metalness: 0.02,
        })
      );
      label.position.y = -0.28;
      label.rotation.y = -Math.PI / 2;
      model.add(label);

      // Ribbed tamper-proof cap
      const capGroup = new THREE.Group();
      const capMat = new THREE.MeshStandardMaterial({
        color: 0xf8fafc,
        roughness: 0.36,
        metalness: 0.05,
      });
      const capBody = new THREE.Mesh(
        new THREE.CylinderGeometry(0.5, 0.5, 0.42, 48),
        capMat
      );
      capBody.position.y = 1.16;
      capGroup.add(capBody);

      const capRing = new THREE.Mesh(
        new THREE.CylinderGeometry(0.505, 0.505, 0.06, 48),
        new THREE.MeshStandardMaterial({ color: accent, roughness: 0.3 })
      );
      capRing.position.y = 0.96;
      capGroup.add(capRing);

      // Subtle cap ribs
      const ribGeo = new THREE.BoxGeometry(0.025, 0.32, 0.04);
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2;
        const rib = new THREE.Mesh(ribGeo, capMat);
        rib.position.set(Math.cos(a) * 0.495, 1.18, Math.sin(a) * 0.495);
        rib.rotation.y = -a;
        capGroup.add(rib);
      }
      model.add(capGroup);

      // Visible capsules/tablets inside when cap opens
      const pills = new THREE.Group();
      const pGeo = new THREE.CylinderGeometry(0.14, 0.14, 0.08, 20);
      const pMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.4 });
      for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * Math.PI * 2;
        const p = new THREE.Mesh(pGeo, pMat);
        p.position.set(Math.cos(ang) * 0.25, -0.5 + (i % 3) * 0.14, Math.sin(ang) * 0.25);
        p.rotation.set(i * 0.4, i * 0.8, 0.5);
        pills.add(p);
      }
      model.add(pills);
      partTop = capGroup;
    } else if (form === "box") {
      const labelTex = createProductLabelTexture({
        name,
        brand,
        dosage,
        packSize,
        sku,
        accentColor,
        requiresRx,
        wrap: false,
      });
      disposableTextures.push(labelTex);

      const sideMat = new THREE.MeshStandardMaterial({
        color: 0xf1f5f9,
        roughness: 0.52,
        metalness: 0.02,
      });
      const accentMat = new THREE.MeshStandardMaterial({
        color: accent,
        roughness: 0.4,
        metalness: 0.06,
      });
      const faceMat = new THREE.MeshStandardMaterial({
        map: labelTex,
        roughness: 0.48,
        metalness: 0.02,
      });

      const carton = new THREE.Mesh(new THREE.BoxGeometry(1.62, 2.15, 0.62), [
        accentMat, // +X
        sideMat, // -X
        accentMat, // +Y
        sideMat, // -Y
        faceMat, // +Z front
        faceMat, // -Z back
      ]);
      model.add(carton);

      // Inner silver blister strip sliding out in Inspect mode
      const blister = new THREE.Group();
      const sheet = new THREE.Mesh(
        new THREE.BoxGeometry(1.26, 1.72, 0.06),
        new THREE.MeshStandardMaterial({
          color: 0xdbe4ea,
          metalness: 0.82,
          roughness: 0.24,
        })
      );
      blister.add(sheet);

      const pocketGeo = new THREE.CapsuleGeometry(0.11, 0.12, 12, 20);
      const pocketMat = new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        roughness: 0.15,
        clearcoat: 1,
      });
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 3; c++) {
          const p = new THREE.Mesh(pocketGeo, pocketMat);
          p.position.set((c - 1) * 0.36, (r - 1) * 0.48, 0.06);
          p.rotation.z = Math.PI / 2;
          blister.add(p);
        }
      }
      blister.position.set(0, 0, 0);
      model.add(blister);
      partExtra = blister;
    } else if (form === "dropper") {
      // Frosted serum glass dropper + liquid inside + pipette lift animation
      const glassMat = new THREE.MeshPhysicalMaterial({
        color: 0xf8fafc,
        transmission: 0.84,
        transparent: true,
        ior: 1.5,
        thickness: 0.45,
        roughness: 0.08,
        clearcoat: 1,
      });
      const bodyProfile = [
        new THREE.Vector2(0, -1.1),
        new THREE.Vector2(0.58, -1.1),
        new THREE.Vector2(0.64, -1.0),
        new THREE.Vector2(0.64, 0.36),
        new THREE.Vector2(0.56, 0.56),
        new THREE.Vector2(0.32, 0.7),
        new THREE.Vector2(0.32, 0.86),
      ];
      model.add(new THREE.Mesh(new THREE.LatheGeometry(bodyProfile, 64), glassMat));

      const liquid = new THREE.Mesh(
        new THREE.CylinderGeometry(0.54, 0.54, 1.15, 48),
        new THREE.MeshPhysicalMaterial({
          color: accent,
          roughness: 0.1,
          transparent: true,
          opacity: 0.78,
          clearcoat: 0.9,
        })
      );
      liquid.position.y = -0.44;
      model.add(liquid);

      const labelTex = createProductLabelTexture({
        name,
        brand,
        dosage,
        packSize,
        sku,
        accentColor,
        requiresRx,
        wrap: true,
      });
      disposableTextures.push(labelTex);
      const label = new THREE.Mesh(
        new THREE.CylinderGeometry(0.648, 0.648, 0.98, 64, 1, true),
        new THREE.MeshStandardMaterial({ map: labelTex, roughness: 0.52 })
      );
      label.position.y = -0.35;
      label.rotation.y = -Math.PI / 2;
      model.add(label);

      // Pipette assembly lifts smoothly in Inspect mode
      const pipette = new THREE.Group();
      const collar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.38, 0.38, 0.24, 48),
        new THREE.MeshStandardMaterial({
          color: 0xe2e8f0,
          metalness: 0.88,
          roughness: 0.2,
        })
      );
      collar.position.y = 0.88;
      pipette.add(collar);

      const bulb = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.22, 0.42, 24, 32),
        new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.68 })
      );
      bulb.position.y = 1.24;
      pipette.add(bulb);

      const stem = new THREE.Mesh(
        new THREE.CylinderGeometry(0.065, 0.04, 1.2, 24),
        new THREE.MeshPhysicalMaterial({
          color: 0xe0f2fe,
          transmission: 0.88,
          transparent: true,
          roughness: 0.05,
        })
      );
      stem.position.y = 0.16;
      pipette.add(stem);

      model.add(pipette);
      partTop = pipette;
    } else if (form === "tube") {
      // Sleek ointment / gel tube with crimped top and screw cap
      const labelTex = createProductLabelTexture({
        name,
        brand,
        dosage,
        packSize,
        sku,
        accentColor,
        requiresRx,
        wrap: false,
      });
      disposableTextures.push(labelTex);

      const tubeGeo = new THREE.CylinderGeometry(0.62, 0.44, 1.9, 48, 16);
      const posAttr = tubeGeo.attributes.position;
      for (let i = 0; i < posAttr.count; i++) {
        const y = posAttr.getY(i);
        const t = THREE.MathUtils.clamp((y + 0.95) / 1.9, 0, 1); // 0 bottom cap -> 1 top crimp
        const pinchZ = THREE.MathUtils.lerp(1.0, 0.12, Math.pow(t, 1.8));
        const widenX = THREE.MathUtils.lerp(1.0, 1.15, Math.pow(t, 1.5));
        posAttr.setZ(i, posAttr.getZ(i) * pinchZ);
        posAttr.setX(i, posAttr.getX(i) * widenX);
      }
      tubeGeo.computeVertexNormals();

      const tubeMesh = new THREE.Mesh(
        tubeGeo,
        new THREE.MeshStandardMaterial({
          map: labelTex,
          roughness: 0.42,
          metalness: 0.06,
        })
      );
      tubeMesh.position.y = 0.25;
      model.add(tubeMesh);

      const crimp = new THREE.Mesh(
        new THREE.BoxGeometry(1.44, 0.14, 0.09),
        new THREE.MeshStandardMaterial({
          color: 0xe2e8f0,
          metalness: 0.72,
          roughness: 0.28,
        })
      );
      crimp.position.y = 1.24;
      model.add(crimp);

      const cap = new THREE.Mesh(
        new THREE.CylinderGeometry(0.32, 0.34, 0.44, 8),
        new THREE.MeshStandardMaterial({ color: accent, roughness: 0.28 })
      );
      cap.position.y = -0.92;
      model.add(cap);
      partBottom = cap;
    } else {
      // Medical device (oximeter / IR diagnostic shell) with OLED screen
      const shape = new THREE.Shape();
      const hw = 0.92;
      const hh = 1.18;
      const rr = 0.34;
      shape.moveTo(-hw + rr, -hh);
      shape.lineTo(hw - rr, -hh);
      shape.quadraticCurveTo(hw, -hh, hw, -hh + rr);
      shape.lineTo(hw, hh - rr);
      shape.quadraticCurveTo(hw, hh, hw - rr, hh);
      shape.lineTo(-hw + rr, hh);
      shape.quadraticCurveTo(-hw, hh, -hw, hh - rr);
      shape.lineTo(-hw, -hh + rr);
      shape.quadraticCurveTo(-hw, -hh, -hw + rr, -hh);

      const bodyGeo = new THREE.ExtrudeGeometry(shape, {
        depth: 0.72,
        bevelEnabled: true,
        bevelThickness: 0.14,
        bevelSize: 0.12,
        bevelSegments: 6,
      });
      bodyGeo.center();

      const bodyMesh = new THREE.Mesh(
        bodyGeo,
        new THREE.MeshPhysicalMaterial({
          color: 0xf8fafc,
          roughness: 0.24,
          metalness: 0.05,
          clearcoat: 0.85,
        })
      );
      model.add(bodyMesh);

      const bezel = new THREE.Mesh(
        new THREE.BoxGeometry(1.42, 1.06, 0.08),
        new THREE.MeshStandardMaterial({
          color: 0x0f172a,
          roughness: 0.16,
          metalness: 0.35,
        })
      );
      bezel.position.set(0, 0.28, 0.48);
      model.add(bezel);

      const screenTex = createDeviceScreenTexture(name, accentColor);
      disposableTextures.push(screenTex);
      const screen = new THREE.Mesh(
        new THREE.PlaneGeometry(1.24, 0.9),
        new THREE.MeshBasicMaterial({ map: screenTex })
      );
      screen.position.set(0, 0.28, 0.525);
      model.add(screen);

      // Tactile button
      const btn = new THREE.Mesh(
        new THREE.CylinderGeometry(0.24, 0.24, 0.1, 36),
        new THREE.MeshPhysicalMaterial({
          color: accent,
          roughness: 0.22,
          clearcoat: 0.9,
        })
      );
      btn.rotation.x = Math.PI / 2;
      btn.position.set(0, -0.62, 0.48);
      model.add(btn);

      // Subtle side grip strip
      const grip = new THREE.Mesh(
        new THREE.BoxGeometry(2.12, 0.28, 0.46),
        new THREE.MeshStandardMaterial({ color: accent, roughness: 0.5 })
      );
      grip.position.y = -0.35;
      model.add(grip);
      partTop = btn;
    }

    // Soft studio floor shadow
    const shadowTex = createSoftShadowTexture();
    disposableTextures.push(shadowTex);
    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(3.8, 3.8),
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        depthWrite: false,
      })
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = -1.68;
    scene.add(shadow);

    const ro = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (!rect || rect.width < 10 || rect.height < 10) return;
      camera.aspect = rect.width / rect.height;
      camera.position.z = rect.width < 400 ? 6.0 : 5.2;
      camera.updateProjectionMatrix();
      renderer.setSize(rect.width, rect.height);
    });
    ro.observe(container);

    const onLost = (e: Event) => {
      e.preventDefault();
      setWebglFailed(true);
    };
    renderer.domElement.addEventListener("webglcontextlost", onLost);

    const startTime = performance.now();
    let rafId = 0;
    let ex = 0;
    const coolKey = new THREE.Color(0xffffff);
    const warmKey = new THREE.Color(0xfff1dc);

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const t = (performance.now() - startTime) * 0.001;
      controls.autoRotate = autoRotateRef.current;

      key.color.lerp(warmLightRef.current ? warmKey : coolKey, 0.08);
      rim.color.lerp(
        warmLightRef.current ? new THREE.Color(0xfde68a) : new THREE.Color(0x99f6e4),
        0.08
      );

      ex += ((explodedRef.current ? 1 : 0) - ex) * 0.08;
      if (form === "capsule" && partTop && partBottom && partExtra) {
        partTop.position.y = ex * 0.62;
        partBottom.position.y = -ex * 0.25;
        partExtra.position.y = ex * 0.14;
      } else if (form === "bottle" && partTop) {
        partTop.position.y = ex * 0.56;
      } else if (form === "dropper" && partTop) {
        partTop.position.y = ex * 0.92;
      } else if (form === "box" && partExtra) {
        partExtra.position.x = ex * 0.92;
        partExtra.position.z = ex * 0.18;
      } else if (form === "tube" && partBottom) {
        partBottom.position.y = -0.92 - ex * 0.42;
      } else if (form === "device" && partTop) {
        partTop.position.z = 0.48 + ex * 0.12;
      }

      model.position.y = Math.sin(t * 1.1) * 0.07;
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      renderer.domElement.removeEventListener("webglcontextlost", onLost);
      controls.dispose();
      disposableTextures.forEach((tx) => tx.dispose());
      envTarget.dispose();
      pmrem.dispose();
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        }
      });
      renderer.dispose();
    };
  }, [name, brand, dosage, packSize, sku, form, accentColor, requiresRx, resetTick]);

  return (
    <div
      className={`relative w-full overflow-hidden rounded-3xl border border-slate-200/80 bg-gradient-to-br from-white via-slate-50 to-teal-50/40 ${heightClassName}`}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-60"
        style={{
          background: `radial-gradient(circle at 50% 42%, ${accentColor}22 0%, transparent 62%)`,
        }}
      />

      {webglFailed ? (
        <div className="flex h-full items-center justify-center p-6 text-center text-sm text-slate-500">
          3D preview unavailable in this browser context.
        </div>
      ) : (
        <div
          ref={mountRef}
          className="relative z-10 h-full w-full cursor-grab active:cursor-grabbing"
          aria-label={`Interactive 3D view of ${name}`}
        />
      )}

      {/* Top left tag */}
      <div className="pointer-events-none absolute top-3.5 left-3.5 z-20 rounded-full border border-slate-200/80 bg-white/85 px-2.5 py-1 text-[11px] font-semibold text-slate-700 shadow-sm backdrop-blur">
        3D {form.charAt(0).toUpperCase() + form.slice(1)} · Drag to rotate
      </div>

      {/* Controls */}
      <div className="absolute bottom-2.5 left-1/2 z-20 flex max-w-[calc(100%-1rem)] -translate-x-1/2 items-center gap-1 overflow-x-auto no-scrollbar rounded-full border border-slate-200/80 bg-white/90 px-2 py-1 whitespace-nowrap shadow-md shadow-slate-900/5 backdrop-blur-md sm:bottom-3">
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
          {exploded ? "Close" : "Inspect"}
        </button>
        {!compact && (
          <>
            <button
              type="button"
              onClick={() => setAutoRotate((v) => !v)}
              title={autoRotate ? "Pause spin" : "Auto-rotate"}
              className="rounded-full p-1.5 text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
            >
              {autoRotate ? (
                <Pause className="h-3.5 w-3.5" />
              ) : (
                <Play className="h-3.5 w-3.5" />
              )}
            </button>
            <button
              type="button"
              onClick={() => setWarmLight((v) => !v)}
              title="Switch studio lighting"
              className={`rounded-full p-1.5 transition ${
                warmLight
                  ? "bg-amber-100 text-amber-700"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              <Sun className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setResetTick((t) => t + 1)}
              title="Reset camera"
              className="rounded-full p-1.5 text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </>
        )}
      </div>
    </div>
  );
}
