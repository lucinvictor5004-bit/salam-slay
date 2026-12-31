"use client";

import React, { useEffect, useRef } from "react";
import * as THREE from "three";
import { CEREMONY_TIMINGS } from "@/config/ceremony-timings";

export type RunwayPhase =
  | "STAGE_DIM"
  | "STAGE_DRUMROLL"
  | "STAGE_REVEAL"
  | "STAGE_WALK"
  | "STAGE_PEDESTAL";

export interface RunwayNominee {
  id: string;
  name: string;
  image: string;
  cutoutImage: string | null;
  walkWebmUrl: string | null;
  clapWebmUrl: string | null;
  percent: number;
}

interface WinnerRunwayStageProps {
  nominationTitle: string;
  nominees: RunwayNominee[];
  winner: RunwayNominee;
  phase: RunwayPhase;
  showPercentages: boolean;
  onWalkComplete?: () => void;
}

interface ActorHandle {
  nominee: RunwayNominee;
  isWinner: boolean;
  group: THREE.Group;
  bodyMesh: THREE.Mesh;
  reflectionMesh: THREE.Mesh;
  shadowMesh: THREE.Mesh;
  basePos: THREE.Vector3;
  clapTempo: number;
  clapOffset: number;
  baseTexture: THREE.Texture;
  walkVideo?: HTMLVideoElement;
  walkTexture?: THREE.VideoTexture;
  clapVideo?: HTMLVideoElement;
  clapTexture?: THREE.VideoTexture;
}

function createSoftShadowTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext("2d")!;
  const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 60);
  g.addColorStop(0, "rgba(0, 0, 0, 0.85)");
  g.addColorStop(0.55, "rgba(0, 0, 0, 0.35)");
  g.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

function createBeamTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 64;
  c.height = 256;
  const ctx = c.getContext("2d")!;
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, "rgba(255, 196, 120, 0.55)");
  g.addColorStop(0.35, "rgba(255, 106, 19, 0.22)");
  g.addColorStop(1, "rgba(255, 106, 19, 0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 256);
  return new THREE.CanvasTexture(c);
}

function createFallbackSilhouetteTexture(name: string): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 384;
  c.height = 512;
  const ctx = c.getContext("2d")!;
  ctx.clearRect(0, 0, 384, 512);

  // Subtle warm amber silhouette figure when no portrait/cutout was uploaded
  const grad = ctx.createLinearGradient(192, 40, 192, 500);
  grad.addColorStop(0, "#3a1b0c");
  grad.addColorStop(0.5, "#1a0b05");
  grad.addColorStop(1, "#090402");
  ctx.fillStyle = grad;
  ctx.strokeStyle = "#ff8a3d";
  ctx.lineWidth = 4;

  // Head
  ctx.beginPath();
  ctx.arc(192, 110, 52, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Torso + legs full-body stylized figure
  ctx.beginPath();
  ctx.moveTo(118, 185);
  ctx.quadraticCurveTo(192, 165, 266, 185);
  ctx.lineTo(286, 330);
  ctx.lineTo(246, 335);
  ctx.lineTo(242, 506);
  ctx.lineTo(202, 506);
  ctx.lineTo(192, 375);
  ctx.lineTo(182, 506);
  ctx.lineTo(142, 506);
  ctx.lineTo(138, 335);
  ctx.lineTo(98, 330);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#fff0e5";
  ctx.font = "bold 28px Georgia, serif";
  ctx.textAlign = "center";
  ctx.fillText(name.slice(0, 14).toUpperCase(), 192, 260);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createFeatheredPortraitTexture(img: HTMLImageElement, isCutout: boolean): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 680;
  const ctx = c.getContext("2d")!;
  ctx.clearRect(0, 0, c.width, c.height);

  // Fit image preserving aspect ratio anchored at bottom (feet on floor!)
  const ratio = Math.min(c.width / img.width, c.height / img.height);
  const drawW = img.width * ratio;
  const drawH = img.height * ratio;
  const dx = (c.width - drawW) / 2;
  const dy = c.height - drawH;

  ctx.drawImage(img, dx, dy, drawW, drawH);

  // If it's a standard rectangular portrait (not a transparent PNG cutout), soften side/top edges cleanly
  if (!isCutout) {
    ctx.globalCompositeOperation = "destination-in";
    const hGrad = ctx.createLinearGradient(0, 0, c.width, 0);
    hGrad.addColorStop(0, "rgba(0,0,0,0)");
    hGrad.addColorStop(0.12, "rgba(0,0,0,1)");
    hGrad.addColorStop(0.88, "rgba(0,0,0,1)");
    hGrad.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = hGrad;
    ctx.fillRect(0, 0, c.width, c.height);

    const vGrad = ctx.createLinearGradient(0, 0, 0, c.height);
    vGrad.addColorStop(0, "rgba(0,0,0,0)");
    vGrad.addColorStop(0.08, "rgba(0,0,0,1)");
    vGrad.addColorStop(1, "rgba(0,0,0,1)");
    ctx.fillStyle = vGrad;
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.globalCompositeOperation = "source-over";
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Deterministic hash in [0, 1) so each loser gets a unique non-robotic clap tempo & phase.
 */
function seeded01(str: string, salt: number): number {
  let h = 2166136261 ^ salt;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 10000) / 10000;
}

export function WinnerRunwayStage({
  nominationTitle,
  nominees,
  winner,
  phase,
  showPercentages,
  onWalkComplete,
}: WinnerRunwayStageProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const phaseRef = useRef<RunwayPhase>(phase);
  const phaseStartRef = useRef<number>(0);
  const walkNotifiedRef = useRef<boolean>(false);
  const onWalkCompleteRef = useRef(onWalkComplete);

  useEffect(() => {
    onWalkCompleteRef.current = onWalkComplete;
  }, [onWalkComplete]);

  useEffect(() => {
    phaseRef.current = phase;
    phaseStartRef.current = performance.now() / 1000;
    walkNotifiedRef.current = false;
  }, [phase]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x040202);
    scene.fog = new THREE.FogExp2(0x070302, 0.036);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(0, 3.6, 10.2);
    const camLookTarget = new THREE.Vector3(0, 1.8, -3.5);
    camera.lookAt(camLookTarget);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    container.appendChild(renderer.domElement);

    const disposables: Array<{ dispose: () => void }> = [];

    // ===== 1. DARK HALL, REFLECTIVE FLOOR, RUNWAY & OCTAGONAL PEDESTAL =====
    const floorGeo = new THREE.PlaneGeometry(56, 56);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x090504,
      roughness: 0.18,
      metalness: 0.65,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    scene.add(floor);
    disposables.push(floorGeo, floorMat);

    // Runway walkway from deep back (z = -15) to center pedestal (z = +4)
    const runwayGeo = new THREE.PlaneGeometry(4.2, 19.5);
    const runwayMat = new THREE.MeshStandardMaterial({
      color: 0x140c08,
      roughness: 0.22,
      metalness: 0.45,
    });
    const runway = new THREE.Mesh(runwayGeo, runwayMat);
    runway.rotation.x = -Math.PI / 2;
    runway.position.set(0, 0.015, -5.5);
    scene.add(runway);
    disposables.push(runwayGeo, runwayMat);

    // Glowing molten-amber SALAM LED edge strips along both sides of runway
    const railGeo = new THREE.BoxGeometry(0.08, 0.04, 19.5);
    const railMat = new THREE.MeshBasicMaterial({ color: 0xff6a13 });
    const railLeft = new THREE.Mesh(railGeo, railMat);
    railLeft.position.set(-2.14, 0.025, -5.5);
    const railRight = new THREE.Mesh(railGeo, railMat);
    railRight.position.set(2.14, 0.025, -5.5);
    scene.add(railLeft, railRight);
    disposables.push(railGeo, railMat);

    // Center octagonal obsidian pedestal at (0, 0, 2.2)
    const PEDESTAL_Z = 2.2;
    const PEDESTAL_TOP_Y = 0.56;

    const pedBaseGeo = new THREE.CylinderGeometry(1.62, 1.88, 0.28, 8);
    const pedTopGeo = new THREE.CylinderGeometry(1.38, 1.56, 0.28, 8);
    const pedMat = new THREE.MeshStandardMaterial({
      color: 0x140b07,
      roughness: 0.3,
      metalness: 0.55,
      flatShading: true,
    });
    const pedBase = new THREE.Mesh(pedBaseGeo, pedMat);
    pedBase.position.set(0, 0.14, PEDESTAL_Z);
    const pedTop = new THREE.Mesh(pedTopGeo, pedMat);
    pedTop.position.set(0, 0.42, PEDESTAL_Z);
    scene.add(pedBase, pedTop);

    const pedRingGeo = new THREE.RingGeometry(1.34, 1.44, 8);
    const pedRingMat = new THREE.MeshBasicMaterial({
      color: 0xff8a3d,
      side: THREE.DoubleSide,
    });
    const pedRing = new THREE.Mesh(pedRingGeo, pedRingMat);
    pedRing.rotation.x = -Math.PI / 2;
    pedRing.position.set(0, PEDESTAL_TOP_Y + 0.006, PEDESTAL_Z);
    scene.add(pedRing);
    disposables.push(pedBaseGeo, pedTopGeo, pedMat, pedRingGeo, pedRingMat);

    // ===== 2. LIGHTING & VOLUMETRIC OVERHEAD SPOTLIGHT CONES =====
    const ambient = new THREE.AmbientLight(0x2e140a, 0.65);
    scene.add(ambient);

    const rimBack = new THREE.PointLight(0xff6a13, 10, 26, 1.4);
    rimBack.position.set(0, 6.5, -16);
    scene.add(rimBack);

    const beamTex = createBeamTexture();
    disposables.push(beamTex);

    interface SpotRig {
      light: THREE.SpotLight;
      target: THREE.Object3D;
      beam: THREE.Mesh;
      beamMat: THREE.MeshBasicMaterial;
      origin: THREE.Vector3;
    }

    const spotOrigins = [
      new THREE.Vector3(-4.8, 10.5, 4.2),
      new THREE.Vector3(0, 11.4, 5.2),
      new THREE.Vector3(4.8, 10.5, 4.2),
    ];

    // Dedicated front-fill hero light so the winner's face is brilliantly lit on the pedestal
    const frontKeyLight = new THREE.PointLight(0xffe9cf, 0, 22, 1.1);
    frontKeyLight.position.set(0, 4.2, PEDESTAL_Z + 4.8);
    scene.add(frontKeyLight);

    const spotRigs: SpotRig[] = spotOrigins.map((origin, idx) => {
      const light = new THREE.SpotLight(idx === 1 ? 0xffe4c4 : 0xff8a3d, 38, 36, Math.PI / 7, 0.6, 1.2);
      light.position.copy(origin);
      const target = new THREE.Object3D();
      target.position.set(0, 1.2, -5);
      scene.add(light, target);
      light.target = target;

      // Volumetric light cone mesh oriented along +Y from apex
      const coneGeo = new THREE.ConeGeometry(2.6, 14, 24, 1, true);
      coneGeo.translate(0, -7, 0);
      coneGeo.rotateX(-Math.PI / 2);
      const beamMat = new THREE.MeshBasicMaterial({
        map: beamTex,
        color: idx === 1 ? 0xffd7a8 : 0xff7b24,
        transparent: true,
        opacity: 0.22,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const beam = new THREE.Mesh(coneGeo, beamMat);
      beam.position.copy(origin);
      beam.lookAt(target.position);
      scene.add(beam);
      disposables.push(coneGeo, beamMat);

      return { light, target, beam, beamMat, origin };
    });

    // ===== 3. DYNAMIC NOMINEE PLACEMENT (2 TO 10+ NOMINEES WITHOUT OVERLAP) =====
    const losers = nominees.filter((n) => n.id !== winner.id);
    const leftLosers = losers.filter((_, i) => i % 2 === 0);
    const rightLosers = losers.filter((_, i) => i % 2 === 1);

    const shadowTex = createSoftShadowTexture();
    disposables.push(shadowTex);

    const ACTOR_W = 2.05;
    const ACTOR_H = 2.75;
    // Anchor billboard geometry bottom strictly at y = 0 so feet NEVER sink into floor!
    const bodyGeo = new THREE.PlaneGeometry(ACTOR_W, ACTOR_H);
    bodyGeo.translate(0, ACTOR_H / 2, 0);

    const reflGeo = new THREE.PlaneGeometry(ACTOR_W, ACTOR_H * 0.65);
    reflGeo.translate(0, (ACTOR_H * 0.65) / 2, 0);

    const shadowGeo = new THREE.CircleGeometry(0.95, 24);
    shadowGeo.rotateX(-Math.PI / 2);
    disposables.push(bodyGeo, reflGeo, shadowGeo);

    const actors: ActorHandle[] = [];

    const createActor = (nom: RunwayNominee, isWinner: boolean, pos: THREE.Vector3, facingY: number) => {
      const group = new THREE.Group();
      group.position.copy(pos);
      group.rotation.y = facingY;

      const fallbackTex = createFallbackSilhouetteTexture(nom.name);
      disposables.push(fallbackTex);

      const bodyMat = new THREE.MeshStandardMaterial({
        map: fallbackTex,
        transparent: true,
        alphaTest: 0.04,
        roughness: 0.45,
        metalness: 0.05,
        side: THREE.DoubleSide,
      });
      const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
      group.add(bodyMesh);

      // Floor reflection inverted below y = 0
      const reflMat = new THREE.MeshBasicMaterial({
        map: fallbackTex,
        transparent: true,
        opacity: 0.2,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const reflectionMesh = new THREE.Mesh(reflGeo, reflMat);
      reflectionMesh.scale.y = -1;
      reflectionMesh.position.y = 0.01;
      group.add(reflectionMesh);

      // Contact shadow pinned right above runway surface
      const shadowMat = new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        opacity: 0.8,
        depthWrite: false,
      });
      const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
      shadowMesh.position.y = 0.025;
      group.add(shadowMesh);

      scene.add(group);
      disposables.push(bodyMat, reflMat, shadowMat);

      const handle: ActorHandle = {
        nominee: nom,
        isWinner,
        group,
        bodyMesh,
        reflectionMesh,
        shadowMesh,
        basePos: pos.clone(),
        clapTempo: 0.86 + seeded01(nom.id, 11) * 0.48,
        clapOffset: seeded01(nom.id, 37) * Math.PI * 2,
        baseTexture: fallbackTex,
      };

      // Load real cutout PNG (or portrait fallback)
      const imgUrl = nom.cutoutImage || nom.image;
      if (imgUrl) {
        const img = new window.Image();
        img.crossOrigin = "anonymous";
        img.onload = () => {
          const tex = createFeatheredPortraitTexture(img, Boolean(nom.cutoutImage));
          disposables.push(tex);
          handle.baseTexture = tex;
          if (bodyMat.map === fallbackTex) {
            bodyMat.map = tex;
            bodyMat.needsUpdate = true;
            reflMat.map = tex;
            reflMat.needsUpdate = true;
          }
        };
        img.src = imgUrl;
      }

      // Pro Mode: preload alpha-channel walk.webm / clap.webm VideoTextures if provided
      if (isWinner && nom.walkWebmUrl) {
        const v = document.createElement("video");
        v.src = nom.walkWebmUrl;
        v.muted = true;
        v.loop = true;
        v.playsInline = true;
        v.crossOrigin = "anonymous";
        v.preload = "auto";
        const vTex = new THREE.VideoTexture(v);
        vTex.colorSpace = THREE.SRGBColorSpace;
        disposables.push(vTex);
        handle.walkVideo = v;
        handle.walkTexture = vTex;
      }

      if (!isWinner && nom.clapWebmUrl) {
        const v = document.createElement("video");
        v.src = nom.clapWebmUrl;
        v.muted = true;
        v.loop = true;
        v.playsInline = true;
        v.crossOrigin = "anonymous";
        v.preload = "auto";
        const vTex = new THREE.VideoTexture(v);
        vTex.colorSpace = THREE.SRGBColorSpace;
        disposables.push(vTex);
        handle.clapVideo = v;
        handle.clapTexture = vTex;
      }

      actors.push(handle);
      return handle;
    };

    const placeSide = (list: RunwayNominee[], side: -1 | 1) => {
      const count = list.length;
      if (count === 0) return;
      const twoRows = count > 5;
      const frontCount = twoRows ? Math.ceil(count / 2) : count;

      list.forEach((nom, idx) => {
        const isBackRow = twoRows && idx >= frontCount;
        const rowIdx = isBackRow ? idx - frontCount : idx;
        const rowTotal = isBackRow ? count - frontCount : frontCount;

        const zMin = -9.2;
        const zMax = 0.2;
        const t = rowTotal === 1 ? 0.5 : rowIdx / (rowTotal - 1);
        const z = zMin + t * (zMax - zMin) + (isBackRow ? 0.65 : 0);
        const x = side * (isBackRow ? 4.85 : 3.25);

        // Face inward toward runway center
        const facingY = side === -1 ? Math.PI * 0.42 : -Math.PI * 0.42;
        createActor(nom, false, new THREE.Vector3(x, 0, z), facingY);
      });
    };

    placeSide(leftLosers, -1);
    placeSide(rightLosers, 1);

    const WINNER_START_Z = -12.6;
    const winnerActor = createActor(
      winner,
      true,
      new THREE.Vector3(0, 0, WINNER_START_Z),
      0
    );

    // ===== 4. ATMOSPHERIC HAZE & GOLDEN CELEBRATION CONFETTI =====
    const hazeCount = CEREMONY_TIMINGS.hazeParticleCount;
    const hazePos = new Float32Array(hazeCount * 3);
    for (let i = 0; i < hazeCount; i += 1) {
      hazePos[i * 3] = (Math.random() - 0.5) * 16;
      hazePos[i * 3 + 1] = 0.5 + Math.random() * 8.5;
      hazePos[i * 3 + 2] = -14 + Math.random() * 20;
    }
    const hazeGeo = new THREE.BufferGeometry();
    hazeGeo.setAttribute("position", new THREE.BufferAttribute(hazePos, 3));
    const hazeMat = new THREE.PointsMaterial({
      color: 0xff9b42,
      size: 0.14,
      transparent: true,
      opacity: 0.35,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const hazePoints = new THREE.Points(hazeGeo, hazeMat);
    scene.add(hazePoints);
    disposables.push(hazeGeo, hazeMat);

    // 3D golden/amber confetti particles for STAGE_PEDESTAL
    const confCount = CEREMONY_TIMINGS.confettiCount;
    const confGeo = new THREE.PlaneGeometry(0.14, 0.22);
    const confMat = new THREE.MeshBasicMaterial({
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.95,
    });
    const confMesh = new THREE.InstancedMesh(confGeo, confMat, confCount);
    confMesh.visible = false;
    const confPalette = [
      new THREE.Color(0xffb84d),
      new THREE.Color(0xff6a13),
      new THREE.Color(0xfff1d6),
      new THREE.Color(0xff8a3d),
    ];
    const confState = Array.from({ length: confCount }, (_, i) => {
      confMesh.setColorAt(i, confPalette[i % confPalette.length]!);
      return {
        x: (Math.random() - 0.5) * 9,
        y: 3.5 + Math.random() * 7.5,
        z: PEDESTAL_Z + (Math.random() - 0.5) * 7,
        vy: -(1.1 + Math.random() * 1.4),
        rx: Math.random() * Math.PI,
        ry: Math.random() * Math.PI,
        vrx: (Math.random() - 0.5) * 5,
        vry: (Math.random() - 0.5) * 5,
        sway: Math.random() * Math.PI * 2,
      };
    });
    if (confMesh.instanceColor) confMesh.instanceColor.needsUpdate = true;
    scene.add(confMesh);
    disposables.push(confGeo, confMat);

    const dummy = new THREE.Object3D();

    // ===== 5. RESIZE & 60FPS ANIMATION LOOP =====
    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", onResize);

    let rafId = 0;
    let lastTime = performance.now() / 1000;
    const desiredCamPos = new THREE.Vector3();
    const desiredCamLook = new THREE.Vector3();

    const animate = () => {
      const now = performance.now() / 1000;
      const dt = Math.min(0.05, Math.max(0.001, now - lastTime));
      lastTime = now;

      const curPhase = phaseRef.current;
      const elapsed = Math.max(0, now - phaseStartRef.current);
      const camLerp = 1 - Math.exp(-CEREMONY_TIMINGS.cameraLerpSpeed * dt);
      const spotLerp = 1 - Math.exp(-CEREMONY_TIMINGS.spotlightLerpSpeed * dt);

      // Update Pro Mode video textures when active
      const winnerBodyMat = winnerActor.bodyMesh.material as THREE.MeshStandardMaterial;
      const winnerReflMat = winnerActor.reflectionMesh.material as THREE.MeshBasicMaterial;
      if (curPhase === "STAGE_WALK" && winnerActor.walkTexture && winnerActor.walkVideo) {
        if (winnerBodyMat.map !== winnerActor.walkTexture) {
          winnerBodyMat.map = winnerActor.walkTexture;
          winnerBodyMat.needsUpdate = true;
          winnerReflMat.map = winnerActor.walkTexture;
          winnerReflMat.needsUpdate = true;
          void winnerActor.walkVideo.play().catch(() => undefined);
        }
      } else if (winnerBodyMat.map !== winnerActor.baseTexture) {
        winnerActor.walkVideo?.pause();
        winnerBodyMat.map = winnerActor.baseTexture;
        winnerBodyMat.needsUpdate = true;
        winnerReflMat.map = winnerActor.baseTexture;
        winnerReflMat.needsUpdate = true;
      }

      // ===== PHASE CHOREOGRAPHY =====
      if (curPhase === "STAGE_DIM") {
        ambient.intensity = 0.45;
        frontKeyLight.intensity = 2;
        winnerActor.group.position.set(0, 0, WINNER_START_Z);
        winnerActor.bodyMesh.position.set(0, 0, 0);
        winnerActor.bodyMesh.rotation.set(0, 0, 0);
        winnerActor.bodyMesh.scale.set(1, 1, 1);

        desiredCamPos.set(0, 3.8, 10.6);
        desiredCamLook.set(0, 1.6, -4.5);

        spotRigs.forEach((rig, i) => {
          rig.light.intensity = 18;
          rig.beamMat.opacity = 0.14;
          rig.target.position.lerp(new THREE.Vector3((i - 1) * 3.2, 0.5, -4), spotLerp);
          rig.beam.lookAt(rig.target.position);
        });
      } else if (curPhase === "STAGE_DRUMROLL") {
        ambient.intensity = 0.35;
        frontKeyLight.intensity = 3;
        winnerActor.group.position.set(0, 0, WINNER_START_Z);
        winnerActor.bodyMesh.position.set(0, 0, 0);
        winnerActor.bodyMesh.rotation.set(0, 0, 0);
        winnerActor.bodyMesh.scale.set(1, 1, 1);

        desiredCamPos.set(Math.sin(now * 0.45) * 1.1, 3.5, 9.6);
        desiredCamLook.set(0, 1.6, -4.2);

        const scanList = actors.filter((a) => !a.isWinner);
        const hold = CEREMONY_TIMINGS.drumrollHoldPerNomineeSec;
        const focusIdx = scanList.length > 0 ? Math.floor(elapsed / hold) % scanList.length : 0;
        const focusActor = scanList[focusIdx] ?? winnerActor;

        spotRigs.forEach((rig, i) => {
          rig.light.intensity = 52;
          rig.beamMat.opacity = 0.28;
          const tPos =
            i === 1
              ? new THREE.Vector3(focusActor.basePos.x, 1.3, focusActor.basePos.z)
              : new THREE.Vector3(
                  Math.sin(now * (1.8 + i * 0.6)) * 4.5,
                  1.1,
                  -4.5 + Math.cos(now * 1.3 + i) * 3.5
                );
          rig.target.position.lerp(tPos, spotLerp * 1.4);
          rig.beam.lookAt(rig.target.position);
        });
      } else if (curPhase === "STAGE_REVEAL") {
        ambient.intensity = 0.7;
        frontKeyLight.intensity = 10;
        winnerActor.group.position.set(0, 0, WINNER_START_Z);
        winnerActor.bodyMesh.position.set(0, 0, 0);
        winnerActor.bodyMesh.rotation.set(0, 0, 0);
        winnerActor.bodyMesh.scale.set(1.06, 1.06, 1);

        desiredCamPos.set(0, 2.8, -5.8);
        desiredCamLook.set(0, 1.65, WINNER_START_Z);

        const flashBoost = Math.max(0, 1 - elapsed / CEREMONY_TIMINGS.revealFlashDurationSec) * 65;
        spotRigs.forEach((rig) => {
          rig.light.intensity = 80 + flashBoost;
          rig.beamMat.opacity = 0.36;
          rig.target.position.lerp(new THREE.Vector3(0, 1.5, WINNER_START_Z), spotLerp * 2.2);
          rig.beam.lookAt(rig.target.position);
        });
      } else if (curPhase === "STAGE_WALK") {
        ambient.intensity = 0.85;
        frontKeyLight.intensity = 22;
        const p = prefersReduced
          ? 1
          : Math.min(1, elapsed / CEREMONY_TIMINGS.walkDurationSec);
        // Smooth ease-in-out with natural stride cadence
        const smoothP = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
        const z = WINNER_START_Z + smoothP * (PEDESTAL_Z - WINNER_START_Z);

        // Procedural walk cycle tied strictly to distance so feet never slide
        const stepPhase = smoothP * CEREMONY_TIMINGS.walkStepCount * Math.PI;
        const stepLift = p < 0.98 && !winnerActor.walkTexture ? Math.abs(Math.sin(stepPhase)) * 0.14 : 0;
        const swayX = p < 0.98 && !winnerActor.walkTexture ? Math.sin(stepPhase) * 0.075 : 0;
        const tiltZ = p < 0.98 && !winnerActor.walkTexture ? Math.cos(stepPhase) * 0.045 : 0;
        const squash = p < 0.98 && !winnerActor.walkTexture ? Math.abs(Math.cos(stepPhase)) * 0.032 : 0;

        // Smooth step-up onto pedestal right at the end (p > 0.90)
        const stepUpP = Math.max(0, (p - 0.9) / 0.1);
        const baseY = stepUpP * PEDESTAL_TOP_Y;

        winnerActor.group.position.set(swayX, baseY, z);
        winnerActor.bodyMesh.position.y = stepLift;
        winnerActor.bodyMesh.rotation.z = tiltZ;
        winnerActor.bodyMesh.scale.set(1 + squash * 0.6, 1 - squash, 1);

        // Contact shadow shrinks subtly on step lift & stays planted on floor/pedestal
        winnerActor.shadowMesh.scale.setScalar(1 - stepLift * 0.65);

        // Smooth dolly camera tracking & gently pushing in ahead of winner
        desiredCamPos.set(Math.sin(p * Math.PI) * 0.85, 2.55 - p * 0.25, z + 6.4 - p * 0.8);
        desiredCamLook.set(0, 1.55 + baseY * 0.6, z);

        spotRigs.forEach((rig) => {
          rig.light.intensity = 78;
          rig.beamMat.opacity = 0.34;
          rig.target.position.lerp(new THREE.Vector3(0, 1.4 + baseY, z), spotLerp * 1.6);
          rig.beam.lookAt(rig.target.position);
        });

        if (p >= 1 && !walkNotifiedRef.current) {
          walkNotifiedRef.current = true;
          onWalkCompleteRef.current?.();
        }
      } else if (curPhase === "STAGE_PEDESTAL") {
        ambient.intensity = 1.35;
        frontKeyLight.intensity = 42;
        winnerActor.group.position.set(0, PEDESTAL_TOP_Y, PEDESTAL_Z);
        winnerActor.bodyMesh.position.y = 0;
        winnerActor.bodyMesh.rotation.z = 0;
        winnerActor.bodyMesh.scale.set(1.06, 1.06, 1);
        winnerActor.shadowMesh.scale.setScalar(1);

        desiredCamPos.set(Math.sin(now * 0.35) * 0.75, 2.55, PEDESTAL_Z + 5.7);
        desiredCamLook.set(0, 1.95, PEDESTAL_Z);

        spotRigs.forEach((rig) => {
          rig.light.intensity = 110;
          rig.beamMat.opacity = 0.44;
          rig.target.position.lerp(new THREE.Vector3(0, 1.85, PEDESTAL_Z), spotLerp * 1.8);
          rig.beam.lookAt(rig.target.position);
        });
      }

      // ===== SIDE NOMINEES: DESYNCHRONIZED CLAPPING & TURNING TOWARD WINNER =====
      const isClapping = curPhase === "STAGE_WALK" || curPhase === "STAGE_PEDESTAL";
      const winnerPos = winnerActor.group.position;

      for (const actor of actors) {
        if (actor.isWinner) continue;
        const mat = actor.bodyMesh.material as THREE.MeshStandardMaterial;
        const rMat = actor.reflectionMesh.material as THREE.MeshBasicMaterial;

        if (isClapping && actor.clapTexture && actor.clapVideo) {
          if (mat.map !== actor.clapTexture) {
            mat.map = actor.clapTexture;
            mat.needsUpdate = true;
            rMat.map = actor.clapTexture;
            rMat.needsUpdate = true;
            void actor.clapVideo.play().catch(() => undefined);
          }
        } else if (mat.map !== actor.baseTexture) {
          actor.clapVideo?.pause();
          mat.map = actor.baseTexture;
          mat.needsUpdate = true;
          rMat.map = actor.baseTexture;
          rMat.needsUpdate = true;
        }

        if (isClapping && !prefersReduced) {
          // Turn smoothly to follow winner walking past
          const dx = winnerPos.x - actor.group.position.x;
          const dz = winnerPos.z - actor.group.position.z;
          const desiredAngle = Math.atan2(dx, dz);
          actor.group.rotation.y += (desiredAngle - actor.group.rotation.y) * Math.min(1, dt * 3.5);

          // Individual desynchronized clap bounce & micro-sway
          if (!actor.clapTexture) {
            const clapPhase = now * actor.clapTempo * 6.8 + actor.clapOffset;
            const bounce = Math.abs(Math.sin(clapPhase)) * 0.065;
            const microTilt = Math.sin(clapPhase * 0.5) * 0.032;
            actor.bodyMesh.position.y = bounce;
            actor.bodyMesh.rotation.z = microTilt;
            actor.bodyMesh.scale.set(1 + bounce * 0.35, 1 - bounce * 0.25, 1);
          }
        } else {
          const restAngle = actor.basePos.x < 0 ? Math.PI * 0.42 : -Math.PI * 0.42;
          actor.group.rotation.y += (restAngle - actor.group.rotation.y) * Math.min(1, dt * 3);
          actor.bodyMesh.position.y = 0;
          actor.bodyMesh.rotation.z = 0;
          actor.bodyMesh.scale.set(1, 1, 1);
        }
      }

      // ===== CAMERA SMOOTH TRACKING =====
      camera.position.lerp(desiredCamPos, camLerp);
      camLookTarget.lerp(desiredCamLook, camLerp);
      camera.lookAt(camLookTarget);

      // ===== HAZE DRIFT =====
      if (!prefersReduced) {
        const hAttr = hazeGeo.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < hazeCount; i += 1) {
          let y = hAttr.getY(i) + 0.004;
          if (y > 9) y = 0.5;
          hAttr.setY(i, y);
        }
        hAttr.needsUpdate = true;
      }

      // ===== CONFETTI RAIN ON PEDESTAL =====
      confMesh.visible = curPhase === "STAGE_PEDESTAL";
      if (confMesh.visible) {
        for (let i = 0; i < confCount; i += 1) {
          const p = confState[i]!;
          if (!prefersReduced) {
            p.y += p.vy * dt;
            p.x += Math.sin(now * 2.2 + p.sway) * 0.45 * dt;
            p.rx += p.vrx * dt;
            p.ry += p.vry * dt;
            if (p.y < 0.05) {
              p.y = 6.5 + Math.random() * 4;
              p.x = (Math.random() - 0.5) * 9;
              p.z = PEDESTAL_Z + (Math.random() - 0.5) * 7;
            }
          }
          dummy.position.set(p.x, p.y, p.z);
          dummy.rotation.set(p.rx, p.ry, 0);
          dummy.updateMatrix();
          confMesh.setMatrixAt(i, dummy.matrix);
        }
        confMesh.instanceMatrix.needsUpdate = true;
      }

      renderer.render(scene, camera);
      rafId = window.requestAnimationFrame(animate);
    };

    animate();

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", onResize);
      actors.forEach((a) => {
        a.walkVideo?.pause();
        a.clapVideo?.pause();
      });
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [nominees, winner]);

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-black">
      {/* 3D WebGL Runway Canvas */}
      <div ref={containerRef} className="absolute inset-0 h-full w-full" />

      {/* Top Nomination Header Overlay */}
      <div className="pointer-events-none absolute inset-x-0 top-[2.5rem] z-10 flex flex-col items-center px-[2rem] text-center">
        <p className="font-display text-[1.1rem] md:text-[1.4rem] tracking-[0.26em] uppercase text-[#ff8a3d]">
          {phase === "STAGE_DRUMROLL"
            ? "И ПОБЕДИТЕЛЕМ СТАНОВИТСЯ..."
            : phase === "STAGE_PEDESTAL"
              ? `ПОБЕДИТЕЛЬ — ${nominationTitle}`
              : nominationTitle}
        </p>

        {(phase === "STAGE_REVEAL" || phase === "STAGE_WALK" || phase === "STAGE_PEDESTAL") && (
          <h1
            className="heading-gradient mt-[0.35rem] text-[3rem] md:text-[5.5rem] leading-none tracking-[0.08em] animate-digit-roll"
            style={{ filter: "drop-shadow(0 0 2rem rgba(255, 106, 19, 0.55))" }}
          >
            {winner.name}
          </h1>
        )}

        {phase === "STAGE_PEDESTAL" && showPercentages && (
          <p className="mt-[0.55rem] font-display text-[1.5rem] md:text-[2.2rem] tracking-[0.16em] text-[#fff0e5]">
            {winner.percent}% ГОЛОСОВ
          </p>
        )}
      </div>

      {/* Reveal Flash Overlay */}
      {phase === "STAGE_REVEAL" && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-20 animate-vote-flash"
          style={{
            background:
              "radial-gradient(circle at 50% 45%, rgba(255, 224, 178, 0.42), rgba(255, 106, 19, 0.12) 48%, transparent 75%)",
          }}
        />
      )}
    </div>
  );
}
