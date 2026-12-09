import { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  ASSETS,
  PANO_HOTSPOTS,
  evaluateSceneAtProgress,
  shortestAngleDelta,
  uvToLookAngles,
  uvToWorld,
  type PanoHotspot,
} from '../data/tourData';
import { createPanoramaShaderMaterial } from '../engine/panoramaShader';

export interface ScrollStateRef {
  targetProgress: number;
  currentProgress: number;
}

export interface PerfMetrics {
  fps: number;
  drawCalls: number;
  dpr: number;
}

interface UseTajWebGLOptions {
  webglSupported: boolean;
  scrollStateRef: React.MutableRefObject<ScrollStateRef>;
  eraMix: number;
  flashlightEnabled?: boolean;
  onSceneReady: () => void;
}

const _lookTarget = new THREE.Vector3();
const _projVec = new THREE.Vector3();

function detectSoftwareGl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export function useTajWebGL({
  webglSupported,
  scrollStateRef,
  eraMix,
  flashlightEnabled = false,
  onSceneReady,
}: UseTajWebGLOptions) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const photoDivRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const hotspotElRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const eraMixTargetRef = useRef<number>(eraMix);
  eraMixTargetRef.current = eraMix;
  const flashlightTargetRef = useRef<number>(flashlightEnabled ? 1 : 0);
  flashlightTargetRef.current = flashlightEnabled ? 1 : 0;

  const pointerUvRef = useRef({ x: 0.5, y: 0.5 });
  const rippleStateRef = useRef({ x: 0.5, y: 0.5, triggeredAt: -10_000 });

  const userLookRef = useRef({
    targetYaw: 0,
    targetPitch: 0,
    currentYaw: 0,
    currentPitch: 0,
    targetFovDelta: 0,
    currentFovDelta: 0,
    pointerX: 0,
    pointerY: 0,
    hasOffset: false,
  });

  const dragRef = useRef<{
    active: boolean;
    pointerId: number | null;
    x: number;
    y: number;
    startX: number;
    startY: number;
  }>({ active: false, pointerId: null, x: 0, y: 0, startX: 0, startY: 0 });

  const [isInteractive360, setIsInteractive360] = useState(false);
  const [visibleHotspotGroup, setVisibleHotspotGroup] = useState<
    'exterior360' | 'staircase360' | null
  >(null);
  const [openHotspotId, setOpenHotspotId] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [perfMetrics, setPerfMetrics] = useState<PerfMetrics>({ fps: 60, drawCalls: 0, dpr: 1 });

  const openHotspotIdRef = useRef<string | null>(null);
  openHotspotIdRef.current = openHotspotId;

  const syncPhotos = useCallback(
    (
      photos: ReturnType<typeof evaluateSceneAtProgress>['photos'],
      pointerX: number,
      pointerY: number
    ) => {
      const refs = photoDivRefs.current;
      const offsetX = pointerX * 1.1;
      const offsetY = pointerY * 0.85;
      for (let i = 0; i < photos.length; i += 1) {
        const frame = photos[i];
        const el = refs[frame.id];
        if (!el) continue;
        if (frame.opacity <= 0.003) {
          if (el.style.visibility !== 'hidden') {
            el.style.opacity = '0';
            el.style.visibility = 'hidden';
          }
        } else {
          if (el.style.visibility !== 'visible') {
            el.style.visibility = 'visible';
          }
          el.style.opacity = frame.opacity.toFixed(4);
          const tx = (frame.panX * 100 + offsetX).toFixed(3);
          const ty = (frame.panY * 100 + offsetY).toFixed(3);
          el.style.transform = `translate3d(${tx}%, ${ty}%, 0) scale(${frame.zoom.toFixed(4)})`;
        }
      }
    },
    []
  );

  // Track ambient pointer parallax & shader screen UV coordinates
  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      if (window.innerWidth <= 0 || window.innerHeight <= 0) return;
      const nx = e.clientX / window.innerWidth;
      const ny = 1 - e.clientY / window.innerHeight;
      pointerUvRef.current.x = nx;
      pointerUvRef.current.y = ny;
      userLookRef.current.pointerX = (nx - 0.5) * -2;
      userLookRef.current.pointerY = (e.clientY / window.innerHeight - 0.5) * -2;
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    return () => window.removeEventListener('pointermove', onPointerMove);
  }, []);

  // Main Three.js WebGL stage lifecycle
  useEffect(() => {
    if (!webglSupported) {
      onSceneReady();
      return;
    }

    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: true,
      powerPreference: 'high-performance',
    });
    let currentDpr = isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.setPixelRatio(currentDpr);
    renderer.setClearColor(0x000000, 0);
    renderer.setSize(
      container.clientWidth || window.innerWidth,
      container.clientHeight || window.innerHeight
    );

    const canvasEl = renderer.domElement;
    canvasEl.style.display = 'block';
    canvasEl.style.width = '100%';
    canvasEl.style.height = '100%';
    container.appendChild(canvasEl);

    const scene = new THREE.Scene();
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTex = pmremGenerator.fromScene(roomEnv, 0.04).texture;
    scene.environment = envTex;
    roomEnv.dispose();
    pmremGenerator.dispose();

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    const camera = new THREE.PerspectiveCamera(56, width / Math.max(1, height), 0.1, 200);
    camera.position.set(0, 0, 0);

    const sphereGeo = new THREE.SphereGeometry(60, 96, 64);
    sphereGeo.scale(-1, 1, 1);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const loader = new THREE.TextureLoader();

    let readyNotified = false;
    let loadedCount = 0;
    const markTextureLoaded = () => {
      loadedCount += 1;
      if (!readyNotified && loadedCount >= 2) {
        readyNotified = true;
        onSceneReady();
      }
    };

    const configurePanoTexture = (tex: THREE.Texture) => {
      tex.colorSpace = THREE.NoColorSpace;
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
      tex.anisotropy = maxAniso;
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.needsUpdate = true;
      markTextureLoaded();
    };

    const extTexture = loader.load(
      ASSETS.panoExterior360,
      configurePanoTexture,
      undefined,
      markTextureLoaded
    );
    const stairTexture = loader.load(
      ASSETS.panoStaircase360,
      configurePanoTexture,
      undefined,
      markTextureLoaded
    );

    const extMat = createPanoramaShaderMaterial(extTexture);
    const stairMat = createPanoramaShaderMaterial(stairTexture);

    const extMesh = new THREE.Mesh(sphereGeo, extMat);
    extMesh.visible = false;
    extMesh.renderOrder = 1;

    const stairMesh = new THREE.Mesh(sphereGeo, stairMat);
    stairMesh.visible = false;
    stairMesh.renderOrder = 2;

    scene.add(extMesh);
    scene.add(stairMesh);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const fallbackTimer = window.setTimeout(() => {
      if (!readyNotified) {
        readyNotified = true;
        onSceneReady();
      }
    }, 1800);

    const hotspotWorlds: Record<
      'exterior360' | 'staircase360',
      Array<{ id: string; pos: THREE.Vector3 }>
    > = {
      exterior360: PANO_HOTSPOTS.exterior360.map((h) => ({
        id: h.id,
        pos: new THREE.Vector3(...uvToWorld(h.u, h.v, 46)),
      })),
      staircase360: PANO_HOTSPOTS.staircase360.map((h) => ({
        id: h.id,
        pos: new THREE.Vector3(...uvToWorld(h.u, h.v, 46)),
      })),
    };

    const onResize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / Math.max(1, h);
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize, { passive: true });

    let contextLost = false;
    const onContextLost = (e: Event) => {
      e.preventDefault();
      contextLost = true;
    };
    const onContextRestored = () => {
      contextLost = false;
    };
    canvasEl.addEventListener('webglcontextlost', onContextLost);
    canvasEl.addEventListener('webglcontextrestored', onContextRestored);

    let frameId = 0;
    let lastTime = performance.now();
    let perfWindowStart = lastTime;
    let perfFrames = 0;
    let currentEraMix = eraMixTargetRef.current;
    let currentFlashlight = flashlightTargetRef.current;
    let prevPano: 'exterior360' | 'staircase360' | null = null;
    let prevHotspotGroup: 'exterior360' | 'staircase360' | null = null;
    let prevInteractive = false;
    let disposed = false;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const status = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (disposed) return;

      const now = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      // Smoothly interpolate scroll progress
      const scrollStep = 1 - Math.exp(-5.4 * dt);
      const targetP = scrollStateRef.current.targetProgress;
      const curP = scrollStateRef.current.currentProgress;
      const nextP = curP + (targetP - curP) * scrollStep;
      scrollStateRef.current.currentProgress =
        Math.abs(targetP - nextP) < 5e-5 ? targetP : nextP;

      const evalState = evaluateSceneAtProgress(scrollStateRef.current.currentProgress);

      if (evalState.activePano !== prevPano) {
        prevPano = evalState.activePano;
        userLookRef.current.targetYaw = 0;
        userLookRef.current.targetPitch = 0;
        userLookRef.current.targetFovDelta = 0;
        userLookRef.current.hasOffset = false;
        setOpenHotspotId(null);
      }

      const nextGroup: 'exterior360' | 'staircase360' | null =
        evalState.exterior360Opacity > 0.6
          ? 'exterior360'
          : evalState.staircase360Opacity > 0.6
            ? 'staircase360'
            : null;

      if (nextGroup !== prevHotspotGroup) {
        prevHotspotGroup = nextGroup;
        setVisibleHotspotGroup(nextGroup);
      }

      if (evalState.isInteractive360 !== prevInteractive) {
        prevInteractive = evalState.isInteractive360;
        setIsInteractive360(evalState.isInteractive360);
        if (!evalState.isInteractive360) {
          setIsDragging(false);
        }
      }

      const look = userLookRef.current;
      if (!evalState.isInteractive360) {
        look.targetYaw *= Math.exp(-4 * dt);
        look.targetPitch *= Math.exp(-4 * dt);
        look.targetFovDelta *= Math.exp(-4 * dt);
      }

      const dampAlpha = 1 - Math.exp(-9.5 * dt);
      look.currentYaw += (look.targetYaw - look.currentYaw) * dampAlpha;
      look.currentPitch += (look.targetPitch - look.currentPitch) * dampAlpha;
      look.currentFovDelta += (look.targetFovDelta - look.currentFovDelta) * dampAlpha;

      const yaw = evalState.baseYaw + look.currentYaw;
      const pitch = THREE.MathUtils.clamp(evalState.basePitch + look.currentPitch, -1.26, 1.38);
      const cosPitch = Math.cos(pitch);
      _lookTarget.set(
        10 * Math.cos(yaw) * cosPitch,
        10 * Math.sin(pitch),
        10 * Math.sin(yaw) * cosPitch
      );
      camera.lookAt(_lookTarget);

      const desiredFov = THREE.MathUtils.clamp(evalState.baseFov + look.currentFovDelta, 34, 86);
      if (Math.abs(camera.fov - desiredFov) > 0.04) {
        camera.fov += (desiredFov - camera.fov) * dampAlpha;
        camera.updateProjectionMatrix();
      }

      // Smoothly update GLSL shader uniforms (Era, Flashlight Torch, Pond Ripple)
      currentEraMix += (eraMixTargetRef.current - currentEraMix) * Math.min(1, dt * 6);
      currentFlashlight += (flashlightTargetRef.current - currentFlashlight) * Math.min(1, dt * 8);
      const elapsedSec = now * 0.001;
      const rippleAge =
        rippleStateRef.current.triggeredAt > 0
          ? (now - rippleStateRef.current.triggeredAt) * 0.001
          : 10;
      const aspect =
        (container.clientWidth || window.innerWidth) /
        Math.max(1, container.clientHeight || window.innerHeight);

      const syncShader = (mat: THREE.ShaderMaterial, opacity: number) => {
        mat.uniforms.uOpacity.value = opacity;
        mat.uniforms.uEraMix.value = currentEraMix;
        mat.uniforms.uTime.value = elapsedSec;
        mat.uniforms.uFlashlight.value = currentFlashlight;
        (mat.uniforms.uPointerUv.value as THREE.Vector2).set(
          pointerUvRef.current.x,
          pointerUvRef.current.y
        );
        (mat.uniforms.uRippleUv.value as THREE.Vector2).set(
          rippleStateRef.current.x,
          rippleStateRef.current.y
        );
        mat.uniforms.uRippleAge.value = rippleAge;
        mat.uniforms.uAspect.value = aspect;
      };

      syncShader(extMat, evalState.exterior360Opacity);
      extMesh.visible = evalState.exterior360Opacity > 0.004;

      syncShader(stairMat, evalState.staircase360Opacity);
      stairMesh.visible = evalState.staircase360Opacity > 0.004;

      syncPhotos(evalState.photos, look.pointerX, look.pointerY);

      if (!contextLost) {
        renderer.render(scene, camera);
      }

      // Adaptive DPR & optional FPS telemetry every 1s
      perfFrames += 1;
      if (now - perfWindowStart >= 1000) {
        const fps = Math.round((perfFrames * 1000) / (now - perfWindowStart));
        if (!isSoftwareGl && fps < 38 && currentDpr > 1) {
          currentDpr = 1;
          renderer.setPixelRatio(1);
        }
        setPerfMetrics({
          fps,
          drawCalls: renderer.info.render.calls,
          dpr: currentDpr,
        });
        perfFrames = 0;
        perfWindowStart = now;
      }

      // Project active 3D hotspot markers
      if (nextGroup) {
        const vw = container.clientWidth || window.innerWidth;
        const vh = container.clientHeight || window.innerHeight;
        const items = hotspotWorlds[nextGroup];
        for (let i = 0; i < items.length; i += 1) {
          const item = items[i];
          const el = hotspotElRefs.current[item.id];
          if (!el) continue;
          _projVec.copy(item.pos).project(camera);
          const inFront = _projVec.z < 1 && _projVec.z > -1;
          const sx = ((_projVec.x + 1) * 0.5) * vw;
          const sy = ((-_projVec.y + 1) * 0.5) * vh;
          const onScreen =
            inFront && sx >= -80 && sx <= vw + 80 && sy >= -80 && sy <= vh + 80;
          if (!onScreen) {
            el.style.opacity = '0';
            el.style.pointerEvents = 'none';
          } else {
            el.style.opacity = '1';
            el.style.pointerEvents = 'auto';
            el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(
              1
            )}px, 0) translate(-50%, -50%)`;
            el.style.zIndex = openHotspotIdRef.current === item.id ? '28' : '22';
          }
        }
      }

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    frameId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      window.clearTimeout(fallbackTimer);
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      canvasEl.removeEventListener('webglcontextlost', onContextLost);
      canvasEl.removeEventListener('webglcontextrestored', onContextRestored);
      sphereGeo.dispose();
      extMat.dispose();
      stairMat.dispose();
      extTexture.dispose();
      stairTexture.dispose();
      envTex.dispose();
      renderer.dispose();
      if (canvasEl.parentNode === container) {
        container.removeChild(canvasEl);
      }
    };
  }, [webglSupported, onSceneReady, scrollStateRef, syncPhotos]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isInteractive360 || e.button > 0) return;
    if ((e.target as HTMLElement).closest('button, a, input')) return;
    dragRef.current = {
      active: true,
      pointerId: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      startX: e.clientX,
      startY: e.clientY,
    };
    setIsDragging(true);
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore capture errors
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active || !isInteractive360) return;
    const dx = e.clientX - dragRef.current.x;
    const dy = e.clientY - dragRef.current.y;
    dragRef.current.x = e.clientX;
    dragRef.current.y = e.clientY;
    userLookRef.current.targetYaw -= dx * 0.0044;
    userLookRef.current.targetPitch = THREE.MathUtils.clamp(
      userLookRef.current.targetPitch + dy * 0.0038,
      -1.25,
      1.35
    );
    userLookRef.current.hasOffset = true;
  };

  const triggerPondRipple = useCallback((clientX: number, clientY: number) => {
    if (window.innerWidth <= 0 || window.innerHeight <= 0) return;
    rippleStateRef.current = {
      x: clientX / window.innerWidth,
      y: 1 - clientY / window.innerHeight,
      triggeredAt: performance.now(),
    };
  }, []);

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return;
    const movedDist = Math.hypot(
      e.clientX - dragRef.current.startX,
      e.clientY - dragRef.current.startY
    );
    dragRef.current.active = false;
    setIsDragging(false);
    if (movedDist < 6 && isInteractive360) {
      triggerPondRipple(e.clientX, e.clientY);
    }
    try {
      if (dragRef.current.pointerId !== null) {
        e.currentTarget.releasePointerCapture(dragRef.current.pointerId);
      }
    } catch {
      // ignore
    }
  };

  const lookAtUv = useCallback(
    (u: number, v: number, fovDelta = 0) => {
      const base = evaluateSceneAtProgress(scrollStateRef.current.currentProgress);
      const target = uvToLookAngles(u, v);
      userLookRef.current.targetYaw = shortestAngleDelta(base.baseYaw, target.yaw);
      userLookRef.current.targetPitch = target.pitch - base.basePitch;
      userLookRef.current.targetFovDelta = fovDelta;
      userLookRef.current.hasOffset = true;
    },
    [scrollStateRef]
  );

  const orbitBy = useCallback((deltaYawRad: number, deltaPitchRad: number) => {
    userLookRef.current.targetYaw += deltaYawRad;
    userLookRef.current.targetPitch = THREE.MathUtils.clamp(
      userLookRef.current.targetPitch + deltaPitchRad,
      -1.25,
      1.35
    );
    userLookRef.current.hasOffset = true;
  }, []);

  const zoomBy = useCallback((deltaFov: number) => {
    userLookRef.current.targetFovDelta = THREE.MathUtils.clamp(
      userLookRef.current.targetFovDelta + deltaFov,
      -20,
      20
    );
    userLookRef.current.hasOffset = true;
  }, []);

  const resetLook = useCallback(() => {
    userLookRef.current.targetYaw = 0;
    userLookRef.current.targetPitch = 0;
    userLookRef.current.targetFovDelta = 0;
    userLookRef.current.hasOffset = false;
  }, []);

  const handleHotspotAction = (
    hotspot: PanoHotspot,
    onOpenModal: (type: 'room' | 'dining' | 'facilities' | 'booking') => void,
    scrollTo: (progress: number, duration?: number) => void
  ) => {
    setOpenHotspotId(null);
    if (hotspot.targetProgress !== undefined) {
      scrollTo(hotspot.targetProgress, 1.6);
    } else if (hotspot.modalType) {
      onOpenModal(hotspot.modalType);
    } else if (hotspot.lookAtUv) {
      lookAtUv(hotspot.lookAtUv.u, hotspot.lookAtUv.v);
    }
  };

  return {
    mountRef,
    photoDivRefs,
    hotspotElRefs,
    isInteractive360,
    visibleHotspotGroup,
    openHotspotId,
    setOpenHotspotId,
    isDragging,
    perfMetrics,
    handlePointerDown,
    handlePointerMove,
    handlePointerUp,
    handleHotspotAction,
    orbitBy,
    zoomBy,
    resetLook,
    triggerPondRipple,
  };
}
