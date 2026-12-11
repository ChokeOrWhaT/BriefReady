'use client';

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

const GLASS_VERTEX_SHADER = `
  varying vec3 vWorldNormal;
  varying vec3 vViewDir;
  varying vec2 vUv;

  void main() {
    vUv = uv;
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    vViewDir = normalize(cameraPosition - worldPos.xyz);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const GLASS_FRAGMENT_SHADER = `
  uniform float uTime;
  uniform float uOpacity;
  varying vec3 vWorldNormal;
  varying vec3 vViewDir;
  varying vec2 vUv;

  void main() {
    vec3 N = normalize(vWorldNormal);
    if (!gl_FrontFacing) N = -N;
    vec3 V = normalize(vViewDir);

    float ndotv = clamp(abs(dot(N, V)), 0.0, 1.0);
    float fresnel = pow(1.0 - ndotv, 2.1);

    // Subtle spectral dispersion shift along curve + view angle
    float phase = vUv.x * 4.2 + fresnel * 2.4 + uTime * 0.18;
    vec3 colBlue = vec3(0.42, 0.64, 1.00);
    vec3 colViolet = vec3(0.64, 0.56, 0.98);
    vec3 colPink = vec3(0.93, 0.56, 0.94);
    vec3 colCore = vec3(0.95, 0.93, 1.00);

    float w1 = 0.5 + 0.5 * sin(phase);
    float w2 = 0.5 + 0.5 * cos(phase * 0.8 + 1.4);
    vec3 iridescent = mix(colBlue, colPink, w1);
    iridescent = mix(iridescent, colViolet, w2 * 0.65);

    // Crisp specular studio highlight along steep grazing angles
    vec3 lightDir = normalize(vec3(0.45, 0.78, 0.65));
    vec3 H = normalize(lightDir + V);
    float spec = pow(max(dot(N, H), 0.0), 36.0);

    vec3 color = mix(colCore, iridescent, 0.42 + 0.58 * fresnel);
    color += vec3(1.0) * spec * 0.75;

    float alpha = clamp(uOpacity * (0.18 + 0.78 * fresnel + 0.45 * spec), 0.0, 0.88);
    gl_FragColor = vec4(color, alpha);
  }
`;

function createSculptedRibbonGeometry(
  curve: THREE.CatmullRomCurve3,
  tubularSegments: number,
  width: number,
  thickness: number,
  twistRadians: number,
  closed = false
): THREE.BufferGeometry {
  const radialSegments = 10;
  const frames = curve.computeFrenetFrames(tubularSegments, closed);
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const P = new THREE.Vector3();
  const N = new THREE.Vector3();
  const B = new THREE.Vector3();
  const vPos = new THREE.Vector3();
  const vNorm = new THREE.Vector3();

  for (let i = 0; i <= tubularSegments; i++) {
    const u = i / tubularSegments;
    curve.getPointAt(u, P);

    const twist = u * twistRadians;
    const cosT = Math.cos(twist);
    const sinT = Math.sin(twist);

    const rawN = frames.normals[i];
    const rawB = frames.binormals[i];
    N.copy(rawN).multiplyScalar(cosT).addScaledVector(rawB, sinT).normalize();
    B.copy(rawB).multiplyScalar(cosT).addScaledVector(rawN, -sinT).normalize();

    for (let j = 0; j <= radialSegments; j++) {
      const theta = (j / radialSegments) * Math.PI * 2;
      const cx = Math.cos(theta);
      const cy = Math.sin(theta);

      const signX = Math.sign(cx);
      const signY = Math.sign(cy);
      const rx = signX * Math.pow(Math.abs(cx), 0.72) * (width * 0.5);
      const ry = signY * Math.pow(Math.abs(cy), 0.72) * (thickness * 0.5);

      vPos.copy(P).addScaledVector(N, rx).addScaledVector(B, ry);
      positions.push(vPos.x, vPos.y, vPos.z);

      vNorm
        .copy(N)
        .multiplyScalar(rx / (width * 0.5 || 1))
        .addScaledVector(B, ry / (thickness * 0.5 || 1))
        .normalize();
      normals.push(vNorm.x, vNorm.y, vNorm.z);
      uvs.push(u, j / radialSegments);
    }
  }

  for (let i = 0; i < tubularSegments; i++) {
    for (let j = 0; j < radialSegments; j++) {
      const a = i * (radialSegments + 1) + j;
      const b = (i + 1) * (radialSegments + 1) + j;
      const c = (i + 1) * (radialSegments + 1) + (j + 1);
      const d = i * (radialSegments + 1) + (j + 1);
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export default function FloatingGlassRibbonsCanvas({
  onReady,
  onFallback,
}: {
  onReady?: () => void;
  onFallback?: () => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const onReadyRef = useRef(onReady);
  const onFallbackRef = useRef(onFallback);
  onReadyRef.current = onReady;
  onFallbackRef.current = onFallback;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isMobile = window.innerWidth < 768;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: 'default',
      });
    } catch {
      onFallbackRef.current?.();
      return;
    }

    const dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.0 : 1.25);
    renderer.setPixelRatio(dpr);
    renderer.setSize(window.innerWidth, window.innerHeight);
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      40,
      window.innerWidth / window.innerHeight,
      0.1,
      50
    );
    camera.position.set(0, 0, isMobile ? 10.6 : 8.6);

    const primaryGlassMat = new THREE.ShaderMaterial({
      vertexShader: GLASS_VERTEX_SHADER,
      fragmentShader: GLASS_FRAGMENT_SHADER,
      uniforms: {
        uTime: { value: 0 },
        uOpacity: { value: 0.78 },
      },
      transparent: true,
      depthWrite: false,
      side: THREE.FrontSide,
    });

    const secondaryGlassMat = new THREE.ShaderMaterial({
      vertexShader: GLASS_VERTEX_SHADER,
      fragmentShader: GLASS_FRAGMENT_SHADER,
      uniforms: {
        uTime: { value: 1.5 },
        uOpacity: { value: 0.56 },
      },
      transparent: true,
      depthWrite: false,
      side: THREE.FrontSide,
    });

    const segs = isMobile ? 36 : 56;

    const ribbonACurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-11.0, -4.4, -2.8),
      new THREE.Vector3(-4.2, -2.0, -0.6),
      new THREE.Vector3(0.8, -2.9, 0.5),
      new THREE.Vector3(4.6, -0.4, -0.1),
      new THREE.Vector3(9.8, 3.8, -2.2),
    ]);
    const ribbonAGeo = createSculptedRibbonGeometry(
      ribbonACurve,
      segs,
      isMobile ? 0.6 : 0.78,
      0.14,
      Math.PI * 1.5
    );
    const ribbonAGroup = new THREE.Group();
    ribbonAGroup.add(new THREE.Mesh(ribbonAGeo, primaryGlassMat));
    ribbonAGroup.position.set(isMobile ? 0.35 : 0.75, -0.25, -0.4);
    scene.add(ribbonAGroup);

    const ribbonBCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-10.5, 3.6, -3.5),
      new THREE.Vector3(-3.4, 2.2, -2.1),
      new THREE.Vector3(1.8, 3.1, -1.4),
      new THREE.Vector3(6.2, 1.3, -2.2),
      new THREE.Vector3(11.2, -2.4, -3.6),
    ]);
    const ribbonBGeo = createSculptedRibbonGeometry(
      ribbonBCurve,
      segs,
      isMobile ? 0.36 : 0.48,
      0.095,
      -Math.PI * 1.2
    );
    const ribbonBGroup = new THREE.Group();
    ribbonBGroup.add(new THREE.Mesh(ribbonBGeo, secondaryGlassMat));
    ribbonBGroup.position.set(0, 0.25, -0.75);
    scene.add(ribbonBGroup);

    const torusCurvePoints: THREE.Vector3[] = [];
    const ringSteps = 32;
    for (let i = 0; i < ringSteps; i++) {
      const t = (i / ringSteps) * Math.PI * 2;
      torusCurvePoints.push(
        new THREE.Vector3(
          Math.cos(t) * 1.15,
          Math.sin(t) * 1.15 + Math.sin(t * 2) * 0.14,
          Math.cos(t * 2) * 0.24
        )
      );
    }
    const torusCurve = new THREE.CatmullRomCurve3(torusCurvePoints, true);
    const torusGeo = createSculptedRibbonGeometry(
      torusCurve,
      isMobile ? 36 : 52,
      0.38,
      0.12,
      Math.PI * 2,
      true
    );
    const torusGroup = new THREE.Group();
    torusGroup.add(new THREE.Mesh(torusGeo, primaryGlassMat));
    torusGroup.position.set(isMobile ? 1.65 : -4.25, isMobile ? -2.85 : -1.55, -1.45);
    torusGroup.scale.setScalar(isMobile ? 0.62 : 0.9);
    scene.add(torusGroup);

    let scrollY = window.scrollY || 0;
    let smoothScroll = scrollY;
    const onScroll = () => {
      scrollY = window.scrollY || 0;
    };
    window.addEventListener('scroll', onScroll, { passive: true });

    const onResize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize, { passive: true });

    const onContextLost = (e: Event) => {
      e.preventDefault();
      onFallbackRef.current?.();
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    let rafId = 0;
    let isTabHidden = document.hidden;
    let elapsed = 0;
    let lastTick = performance.now();
    let lastRender = 0;
    const frameIntervalMs = 33; // ~30fps smooth float
    let lagCount = 0;
    let readyNotified = false;

    const renderFrame = (timeSec: number) => {
      primaryGlassMat.uniforms.uTime.value = timeSec;
      secondaryGlassMat.uniforms.uTime.value = timeSec + 1.5;

      smoothScroll += (scrollY - smoothScroll) * 0.08;
      const scrollNorm = Math.min(2.5, smoothScroll / 900);

      ribbonAGroup.rotation.x = Math.sin(timeSec * 0.22) * 0.16 + scrollNorm * 0.15;
      ribbonAGroup.rotation.y = Math.cos(timeSec * 0.16) * 0.14 - scrollNorm * 0.1;
      ribbonAGroup.rotation.z = Math.sin(timeSec * 0.11) * 0.04;
      ribbonAGroup.position.y = -0.25 + Math.sin(timeSec * 0.28) * 0.22 - scrollNorm * 0.35;

      ribbonBGroup.rotation.x = Math.cos(timeSec * 0.17) * 0.13 - scrollNorm * 0.1;
      ribbonBGroup.rotation.y = Math.sin(timeSec * 0.12) * 0.1;
      ribbonBGroup.rotation.z = Math.sin(timeSec * 0.13) * 0.06;
      ribbonBGroup.position.y = 0.25 + Math.cos(timeSec * 0.24) * 0.18 + scrollNorm * 0.22;

      torusGroup.rotation.x = timeSec * 0.13 + scrollNorm * 0.25;
      torusGroup.rotation.y = timeSec * 0.19;
      torusGroup.rotation.z = Math.sin(timeSec * 0.16) * 0.28;
      torusGroup.position.y =
        (isMobile ? -2.85 : -1.55) + Math.sin(timeSec * 0.34 + 1.1) * 0.22 - scrollNorm * 0.28;

      renderer.render(scene, camera);

      if (!readyNotified) {
        readyNotified = true;
        onReadyRef.current?.();
      }
    };

    const tick = (now: number) => {
      if (isTabHidden) return;
      const gap = now - lastRender;
      if (lastRender > 0 && gap > frameIntervalMs + 75) {
        lagCount += 1;
        // Real rAF pacing watchdog: fall back cleanly if GPU thread is overloaded
        if (lagCount >= 8) {
          onFallbackRef.current?.();
          return;
        }
      } else if (lagCount > 0) {
        lagCount -= 1;
      }

      if (gap >= frameIntervalMs) {
        const dt = Math.min(0.08, (now - lastTick) / 1000);
        lastTick = now;
        lastRender = now;
        elapsed += dt;
        renderFrame(elapsed);
      }
      rafId = requestAnimationFrame(tick);
    };

    const onVisibility = () => {
      isTabHidden = document.hidden;
      if (!isTabHidden && !prefersReduced) {
        lastTick = performance.now();
        lastRender = 0;
        lagCount = 0;
        rafId = requestAnimationFrame(tick);
      } else if (isTabHidden && rafId) {
        cancelAnimationFrame(rafId);
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    if (prefersReduced) {
      renderFrame(1.4);
    } else {
      rafId = requestAnimationFrame(tick);
    }

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', onVisibility);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);

      ribbonAGeo.dispose();
      ribbonBGeo.dispose();
      torusGeo.dispose();
      primaryGlassMat.dispose();
      secondaryGlassMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="absolute inset-0 h-full w-full"
      aria-hidden="true"
    />
  );
}
