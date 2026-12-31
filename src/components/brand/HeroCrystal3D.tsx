"use client";

import React, { useEffect, useRef } from "react";
import * as THREE from "three";

/**
 * Draws the custom SLAY-inspired SALAM wordmark styled as luminous glowing
 * faceted white-amber crystal onto a high-DPI 2048x340 texture for the 3D cylinder.
 */
function createSalamOrbitTexture(): THREE.CanvasTexture {
  // Exact 12.33:1 aspect ratio matching CylinderGeometry(2.65, 2.65, 1.35) circumference/height
  // (2 * PI * 2.65 / 1.35 = 12.33) -> ZERO horizontal stretching or vertical squashing!
  const canvas = document.createElement("canvas");
  canvas.width = 3072;
  canvas.height = 250;
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const paths = [
    // S — wide slanted aggressive beveled S
    "M32 14 H126 L116 38 H54 L48 52 H112 L100 106 H6 L16 82 H80 L86 68 H22 L32 14 Z",
    // A — wide slanted angular A with sharp diagonal notch
    "M174 14 H222 L248 106 H214 L208 84 H158 L146 106 H112 L174 14 Z M172 62 H202 L193 34 L172 62 Z",
    // L — wide slanted L with sharp beveled foot
    "M276 14 H310 L294 82 H362 L352 106 H254 L276 14 Z",
    // A — second wide slanted angular A
    "M424 14 H472 L498 106 H464 L458 84 H408 L396 106 H362 L424 14 Z M422 62 H452 L443 34 L422 62 Z",
    // M — wide slanted M with razor-sharp center V
    "M524 14 H562 L572 58 L602 14 H638 L616 106 H584 L597 48 L568 90 H552 L542 48 L528 106 H498 L524 14 Z",
  ];

  const drawWordmark = (offsetX: number, scale: number) => {
    ctx.save();
    ctx.translate(offsetX, 44);
    ctx.scale(scale, scale);

    // 1. Intense warm amber-white crystal glow aura
    ctx.save();
    ctx.shadowColor = "rgba(255, 120, 28, 0.95)";
    ctx.shadowBlur = 36;
    ctx.fillStyle = "rgba(255, 220, 170, 0.85)";
    for (const d of paths) ctx.fill(new Path2D(d));
    ctx.restore();

    // 2. Clipped multi-faceted cut-crystal interior fill
    ctx.save();
    const combined = new Path2D();
    for (const d of paths) combined.addPath(new Path2D(d));
    ctx.clip(combined);

    // Rich crystal gemstone base gradient (white-gold specular top -> fiery amber -> deep ruby bottom)
    const baseGrad = ctx.createLinearGradient(0, 10, 0, 110);
    baseGrad.addColorStop(0, "#ffffff");
    baseGrad.addColorStop(0.24, "#fff0d6");
    baseGrad.addColorStop(0.52, "#ffad5c");
    baseGrad.addColorStop(0.78, "#e64a00");
    baseGrad.addColorStop(1, "#7a1400");
    ctx.fillStyle = baseGrad;
    ctx.fillRect(0, 0, 650, 120);

    // Sharp triangular & diamond gemstone facet mosaic across all letters
    const crystalFacets: Array<{ pts: Array<[number, number]>; fill: string }> = [
      // Bright specular top-left crystal facets
      { pts: [[0, 0], [95, 0], [55, 52], [0, 38]], fill: "rgba(255, 255, 255, 0.72)" },
      { pts: [[95, 0], [195, 0], [148, 58], [55, 52]], fill: "rgba(255, 232, 195, 0.55)" },
      { pts: [[195, 0], [295, 0], [248, 46], [148, 58]], fill: "rgba(255, 255, 255, 0.75)" },
      { pts: [[295, 0], [405, 0], [362, 56], [248, 46]], fill: "rgba(255, 224, 175, 0.52)" },
      { pts: [[405, 0], [520, 0], [472, 48], [362, 56]], fill: "rgba(255, 255, 255, 0.72)" },
      { pts: [[520, 0], [650, 0], [650, 44], [472, 48]], fill: "rgba(255, 235, 200, 0.58)" },
      // Mid-tier amber-orange refraction triangles
      { pts: [[0, 38], [55, 52], [105, 86], [0, 92]], fill: "rgba(255, 138, 45, 0.48)" },
      { pts: [[55, 52], [148, 58], [195, 92], [105, 86]], fill: "rgba(255, 255, 255, 0.35)" },
      { pts: [[148, 58], [248, 46], [292, 88], [195, 92]], fill: "rgba(235, 82, 0, 0.45)" },
      { pts: [[248, 46], [362, 56], [398, 90], [292, 88]], fill: "rgba(255, 240, 210, 0.38)" },
      { pts: [[362, 56], [472, 48], [512, 88], [398, 90]], fill: "rgba(235, 82, 0, 0.45)" },
      { pts: [[472, 48], [650, 44], [650, 86], [512, 88]], fill: "rgba(255, 215, 155, 0.38)" },
      // Deep ruby-crimson lower shadow facets
      { pts: [[0, 92], [105, 86], [78, 120], [0, 120]], fill: "rgba(110, 16, 0, 0.65)" },
      { pts: [[105, 86], [195, 92], [172, 120], [78, 120]], fill: "rgba(165, 34, 0, 0.55)" },
      { pts: [[195, 92], [292, 88], [268, 120], [172, 120]], fill: "rgba(95, 12, 0, 0.68)" },
      { pts: [[292, 88], [398, 90], [372, 120], [268, 120]], fill: "rgba(165, 34, 0, 0.55)" },
      { pts: [[398, 90], [512, 88], [488, 120], [372, 120]], fill: "rgba(95, 12, 0, 0.68)" },
      { pts: [[512, 88], [650, 86], [650, 120], [488, 120]], fill: "rgba(145, 28, 0, 0.6)" },
    ];

    for (const f of crystalFacets) {
      ctx.beginPath();
      ctx.moveTo(f.pts[0]![0], f.pts[0]![1]);
      for (let i = 1; i < f.pts.length; i += 1) {
        ctx.lineTo(f.pts[i]![0], f.pts[i]![1]);
      }
      ctx.closePath();
      ctx.fillStyle = f.fill;
      ctx.fill();
      ctx.strokeStyle = "rgba(255, 248, 232, 0.42)";
      ctx.lineWidth = 1.1;
      ctx.stroke();
    }

    // Razor bright crystal specular fracture lines
    ctx.beginPath();
    ctx.moveTo(0, 38);
    ctx.lineTo(55, 52);
    ctx.lineTo(148, 58);
    ctx.lineTo(248, 46);
    ctx.lineTo(362, 56);
    ctx.lineTo(472, 48);
    ctx.lineTo(650, 44);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.92)";
    ctx.lineWidth = 2.2;
    ctx.stroke();

    ctx.restore();

    // 3. Sharp chiseled white-gold crystal rim outline
    const rimGrad = ctx.createLinearGradient(0, 10, 0, 110);
    rimGrad.addColorStop(0, "#ffffff");
    rimGrad.addColorStop(0.55, "#ffd49e");
    rimGrad.addColorStop(1, "#ff7b24");
    ctx.strokeStyle = rimGrad;
    ctx.lineWidth = 2.6;
    ctx.lineJoin = "miter";
    for (const d of paths) ctx.stroke(new Path2D(d));

    ctx.restore();
  };

  // 3 symmetric SALAM wordmarks around 360° (each 640*1.32 = 845px, slot = 1024px)
  drawWordmark(90, 1.32);
  drawWordmark(1114, 1.32);
  drawWordmark(2138, 1.32);

  // Small glowing crystal shard between repetitions
  const drawShard = (cx: number, cy: number) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.shadowColor = "rgba(255, 115, 30, 0.95)";
    ctx.shadowBlur = 22;
    ctx.beginPath();
    ctx.moveTo(0, -24);
    ctx.lineTo(12, 0);
    ctx.lineTo(0, 24);
    ctx.lineTo(-12, 0);
    ctx.closePath();
    ctx.fillStyle = "#fff3e0";
    ctx.fill();
    ctx.restore();
  };
  drawShard(1024, 125);
  drawShard(2048, 125);
  drawShard(3040, 125);

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.anisotropy = 8;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createEmberTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext("2d")!;
  const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, "rgba(255, 245, 210, 1)");
  grad.addColorStop(0.38, "rgba(255, 130, 35, 0.8)");
  grad.addColorStop(1, "rgba(255, 80, 0, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Renders the 3D WebGL orbiting crystal-styled SALAM ring + floating 3D embers
 * with an invisible depth-buffer occluder (colorWrite: false, depthWrite: true)
 * shaped to match the photorealistic 5-spire crystal behind it, so the text
 * physically passes IN FRONT of the crystal and DISAPPEARS BEHIND it!
 */
export function HeroCrystal3D() {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const scene = new THREE.Scene();

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 100);
    camera.position.set(0, 0.3, width < 768 ? 10.2 : 8.0);
    camera.lookAt(0, 0.0, 0);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    container.appendChild(renderer.domElement);

    const disposables: Array<{ dispose: () => void }> = [];

    // ===== INVISIBLE 3D DEPTH-ONLY CRYSTAL OCCLUDER (MATCHES 5-SPIRE KEY ART) =====
    // Writes to the Z-buffer without painting pixels so the orbiting SALAM ring
    // smoothly disappears behind the photorealistic crystal spires!
    const occluderMat = new THREE.MeshBasicMaterial({
      colorWrite: false,
      depthWrite: true,
    });
    disposables.push(occluderMat);

    const occluderGroup = new THREE.Group();
    occluderGroup.position.set(0, -1.55, 0);

    const occluderSpecs: Array<{
      rTop: number;
      rBot: number;
      h: number;
      pos: [number, number, number];
      rotZ: number;
    }> = [
      // Central tall spire (stays well inside ring radius 2.65 so ring never clips into crystal)
      { rTop: 0.34, rBot: 0.68, h: 4.3, pos: [0, 2.15, 0], rotZ: 0 },
      // Inner left spire
      { rTop: 0.26, rBot: 0.56, h: 3.05, pos: [-0.82, 1.42, -0.1], rotZ: 0.2 },
      // Inner right spire
      { rTop: 0.24, rBot: 0.54, h: 2.8, pos: [0.78, 1.32, -0.1], rotZ: -0.22 },
      // Outer left lower spire (recessed slightly in Z so front ring sweeps cleanly outside it)
      { rTop: 0.2, rBot: 0.44, h: 1.95, pos: [-1.26, 0.9, -0.18], rotZ: 0.38 },
      // Outer right lower spire
      { rTop: 0.2, rBot: 0.42, h: 1.85, pos: [1.22, 0.85, -0.18], rotZ: -0.4 },
      // Solid inner core
      { rTop: 0.95, rBot: 1.2, h: 1.65, pos: [0, 0.82, -0.1], rotZ: 0 },
    ];

    for (const s of occluderSpecs) {
      const geo = new THREE.CylinderGeometry(s.rTop, s.rBot, s.h, 8);
      const mesh = new THREE.Mesh(geo, occluderMat);
      mesh.position.set(...s.pos);
      mesh.rotation.z = s.rotZ;
      mesh.renderOrder = 0;
      occluderGroup.add(mesh);
      disposables.push(geo);
    }
    scene.add(occluderGroup);

    // ===== TRUE 3D ORBITING CRYSTAL-STYLED SALAM CYLINDER =====
    // Radius 2.65, height 1.35 -> aspect ratio 12.33:1 matching 3072x250 texture 1:1 (zero distortion!)
    const ringTexture = createSalamOrbitTexture();
    const ringGeo = new THREE.CylinderGeometry(2.65, 2.65, 1.35, 96, 1, true);

    const ringFrontMat = new THREE.MeshBasicMaterial({
      map: ringTexture,
      transparent: true,
      opacity: 0.98,
      side: THREE.FrontSide,
      depthTest: true,
      depthWrite: false,
    });

    const ringBackMat = new THREE.MeshBasicMaterial({
      map: ringTexture,
      color: 0xffb36b,
      transparent: true,
      opacity: 0.22,
      side: THREE.BackSide,
      depthTest: true,
      depthWrite: false,
    });

    const ringPivot = new THREE.Group();
    ringPivot.position.set(0, 0.55, 0);
    ringPivot.rotation.set(0.05, 0, 0);

    const backMesh = new THREE.Mesh(ringGeo, ringBackMat);
    backMesh.renderOrder = 1;
    const frontMesh = new THREE.Mesh(ringGeo, ringFrontMat);
    frontMesh.renderOrder = 2;

    ringPivot.add(backMesh);
    ringPivot.add(frontMesh);
    scene.add(ringPivot);

    disposables.push(ringTexture, ringGeo, ringFrontMat, ringBackMat);

    // ===== 3D RISING MOLTEN EMBERS =====
    const emberCount = 95;
    const emberPositions = new Float32Array(emberCount * 3);
    const emberSpeeds = new Float32Array(emberCount);

    for (let i = 0; i < emberCount; i += 1) {
      const r = 1.2 + Math.random() * 4.2;
      const theta = Math.random() * Math.PI * 2;
      emberPositions[i * 3] = Math.cos(theta) * r;
      emberPositions[i * 3 + 1] = -2.4 + Math.random() * 6.4;
      emberPositions[i * 3 + 2] = Math.sin(theta) * r;
      emberSpeeds[i] = 0.004 + Math.random() * 0.009;
    }

    const emberGeo = new THREE.BufferGeometry();
    emberGeo.setAttribute("position", new THREE.BufferAttribute(emberPositions, 3));
    const emberTex = createEmberTexture();
    const emberMat = new THREE.PointsMaterial({
      map: emberTex,
      size: 0.16,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const embers = new THREE.Points(emberGeo, emberMat);
    embers.renderOrder = 3;
    scene.add(embers);
    disposables.push(emberGeo, emberTex, emberMat);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.position.z = w < 768 ? 10.2 : 8.0;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", onResize);

    let rafId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      const t = clock.getElapsedTime();

      if (!prefersReduced) {
        // Orbit SALAM smoothly around the photorealistic crystal
        ringPivot.rotation.y = -t * 0.4;

        // Rising 3D embers
        const arr = emberGeo.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < emberCount; i += 1) {
          let y = arr.getY(i) + (emberSpeeds[i] ?? 0.007);
          const x = arr.getX(i) + Math.sin(t * 1.1 + i) * 0.002;
          if (y > 4.0) y = -2.4;
          arr.setXY(i, x, y);
        }
        arr.needsUpdate = true;
      }

      renderer.render(scene, camera);
      rafId = window.requestAnimationFrame(animate);
    };

    animate();

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", onResize);
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-[2] h-full w-full"
    />
  );
}
