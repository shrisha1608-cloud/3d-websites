import { useEffect, useMemo, useRef, type MutableRefObject } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import gsap from 'gsap';
import * as THREE from 'three';
import type { JourneyBridge } from './bridge';
import { worldTime } from './clock';
import { buildCameraPath, toWorld, type Pose } from './layout';
import { places, progressToStop } from './places';

const UP = THREE.Object3D.DEFAULT_UP;
const MAX_YAW = 0.62;
const MAX_PITCH_UP = 0.3;
const MAX_PITCH_DOWN = 0.13;
const damp = THREE.MathUtils.damp;
const clamp = THREE.MathUtils.clamp;

const landmarkIndex = new Map(
  places.flatMap((place) => place.landmarks.map((landmark) => [landmark.id, { place, landmark }] as const))
);

interface RigProps {
  bridge: MutableRefObject<JourneyBridge>;
  reducedMotion: boolean;
}

/**
 * One camera, three inputs:
 *  - scroll moves it along the path
 *  - dragging turns it around whatever it is looking at, within limits
 *  - GSAP flies it to a landmark, back to the path, or to another destination
 */
export function CameraRig({ bridge, reducedMotion }: RigProps) {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const size = useThree((s) => s.size);
  const canvas = useThree((s) => s.gl.domElement);
  const scene = useThree((s) => s.scene);
  const path = useMemo(() => buildCameraPath(size.width / size.height), [size.width, size.height]);

  const rig = useRef({
    ready: false,
    stop: 0,
    rail: null as gsap.core.Tween | null,
    seenJump: 0,
    seenFocus: null as string | null,
    from: { pos: new THREE.Vector3(), look: new THREE.Vector3() } as Pose,
    flight: { t: 1, lift: 0 },
    pathPose: { pos: new THREE.Vector3(), look: new THREE.Vector3() } as Pose,
    now: { pos: new THREE.Vector3(), look: new THREE.Vector3() } as Pose,
    yaw: 0,
    pitch: 0,
    yawGoal: 0,
    pitchGoal: 0,
    parallax: new THREE.Vector2(),
    shift: new THREE.Vector2(),
    lastProgress: 0,
    turned: false,
  }).current;

  /* ---------- Drag ---------- */
  useEffect(() => {
    let id: number | null = null;
    let x = 0;
    let y = 0;
    let yaw = 0;
    let pitch = 0;
    const down = (e: PointerEvent) => {
      if (!e.isPrimary || e.button !== 0) return;
      id = e.pointerId;
      x = e.clientX;
      y = e.clientY;
      yaw = rig.yawGoal;
      pitch = rig.pitchGoal;
      bridge.current.dragged = false;
    };
    const move = (e: PointerEvent) => {
      if (e.pointerId !== id) return;
      const dx = e.clientX - x;
      const dy = e.clientY - y;
      if (!bridge.current.dragged && Math.hypot(dx, dy) < 6) return;
      bridge.current.dragged = true;
      bridge.current.recentre = false;
      canvas.style.cursor = 'grabbing';
      // A full-width drag turns the view by about 80 degrees, whatever the screen size.
      const k = 1.4 / Math.max(420, size.width);
      rig.yawGoal = clamp(yaw - dx * k, -MAX_YAW, MAX_YAW);
      if (e.pointerType === 'mouse') {
        rig.pitchGoal = clamp(pitch + dy * k * 0.7, -MAX_PITCH_DOWN, MAX_PITCH_UP);
      }
    };
    // On touch the browser cancels the pointer as soon as it decides to scroll the page.
    const end = (e: PointerEvent) => {
      if (e.pointerId !== id) return;
      id = null;
      canvas.style.cursor = '';
    };
    canvas.addEventListener('pointerdown', down);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);
    return () => {
      canvas.removeEventListener('pointerdown', down);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', end);
      window.removeEventListener('pointercancel', end);
    };
  }, [bridge, canvas, rig, size.width]);

  useEffect(
    () => () => {
      gsap.killTweensOf(rig.flight);
      rig.rail?.kill();
    },
    [rig]
  );

  const tmp = useMemo(() => new THREE.Vector3(), []);
  const axis = useMemo(() => new THREE.Vector3(), []);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const b = bridge.current;
    const goal = reducedMotion ? Math.round(progressToStop(b.progress)) : progressToStop(b.progress);
    if (!reducedMotion) worldTime.value += dt;

    const fly = (longest: number) => {
      rig.from.pos.copy(rig.now.pos);
      rig.from.look.copy(rig.now.look);
      gsap.killTweensOf(rig.flight);
      rig.flight.t = 1;
      rig.flight.lift = 0;
      if (reducedMotion) return;
      const to = target();
      const dist = rig.from.pos.distanceTo(to.pos);
      rig.flight.t = 0;
      rig.flight.lift = dist > 45 ? Math.min(18, dist * 0.16) : 0;
      gsap.to(rig.flight, {
        t: 1,
        duration: clamp(0.75 + dist * 0.017, 1, longest),
        ease: 'power2.inOut',
      });
    };
    const target = (): Pose => {
      const hit = b.focusId ? landmarkIndex.get(b.focusId) : undefined;
      if (hit) return path.focus(hit.place, hit.landmark);
      path.at(rig.stop, rig.pathPose);
      return rig.pathPose;
    };

    /* ---------- Commands from the page ---------- */
    if (!rig.ready) {
      rig.ready = true;
      rig.stop = goal;
      rig.seenJump = b.jump;
      rig.lastProgress = b.progress;
    }
    if (b.jump !== rig.seenJump) {
      rig.seenJump = b.jump;
      const wasFocused = rig.seenFocus !== null;
      rig.seenFocus = b.focusId;
      rig.rail?.kill();
      rig.rail = null;
      if (!reducedMotion && !wasFocused && Math.abs(goal - rig.stop) < 1.6) {
        // Neighbouring stops: travel along the path itself.
        rig.rail = gsap.to(rig, {
          stop: goal,
          duration: 1.9,
          ease: 'power2.inOut',
          onComplete: () => {
            rig.rail = null;
          },
        });
      } else {
        rig.stop = goal;
        fly(2.8);
      }
      rig.yawGoal = 0;
      rig.pitchGoal = 0;
      rig.lastProgress = b.progress;
    } else if (b.focusId !== rig.seenFocus) {
      rig.seenFocus = b.focusId;
      rig.yawGoal = 0;
      rig.pitchGoal = 0;
      fly(1.8);
    }

    /* ---------- Path position ---------- */
    const moved = Math.abs(b.progress - rig.lastProgress);
    if (rig.rail && moved > 0.004) {
      rig.rail.kill();
      rig.rail = null;
    }
    if (!rig.rail) {
      rig.stop = reducedMotion ? goal : damp(rig.stop, goal, 6.5, dt);
      if (Math.abs(rig.stop - goal) < 0.0002) rig.stop = goal;
    }
    // Travelling on gently brings the view back to centre.
    if (moved > 0.0004 && !b.focusId) {
      const k = Math.exp(-moved * 55);
      rig.yawGoal *= k;
      rig.pitchGoal *= k;
    }
    if (!rig.rail) rig.lastProgress = b.progress;
    if (b.recentre) {
      rig.yawGoal = 0;
      rig.pitchGoal = 0;
      b.recentre = false;
    }

    const turned = Math.abs(rig.yawGoal) > 0.1 || Math.abs(rig.pitchGoal) > 0.08;
    if (turned !== rig.turned) {
      rig.turned = turned;
      b.onTurned(turned);
    }

    /* ---------- Compose the pose ---------- */
    const to = target();
    const t = rig.flight.t;
    if (t < 1) {
      rig.now.pos.lerpVectors(rig.from.pos, to.pos, t);
      rig.now.pos.y += Math.sin(Math.PI * t) * rig.flight.lift;
      rig.now.look.lerpVectors(rig.from.look, to.look, t);
    } else {
      rig.now.pos.copy(to.pos);
      rig.now.look.copy(to.look);
    }

    const ease = reducedMotion ? 1000 : 9;
    rig.yaw = damp(rig.yaw, rig.yawGoal, ease, dt);
    rig.pitch = damp(rig.pitch, rig.pitchGoal, ease, dt);
    const mouse = !reducedMotion && window.matchMedia('(hover: hover)').matches;
    rig.parallax.x = damp(rig.parallax.x, mouse ? state.pointer.x * 0.028 : 0, 2.5, dt);
    rig.parallax.y = damp(rig.parallax.y, mouse ? state.pointer.y * -0.014 : 0, 2.5, dt);

    tmp.copy(rig.now.pos).sub(rig.now.look);
    tmp.applyAxisAngle(UP, rig.yaw + rig.parallax.x);
    axis.crossVectors(UP, tmp).normalize();
    tmp.applyAxisAngle(axis, -(rig.pitch + rig.parallax.y));
    camera.position.copy(rig.now.look).add(tmp);
    camera.lookAt(rig.now.look);

    /* ---------- Keep the subject clear of the caption and the panel ---------- */
    const w = size.width;
    const h = size.height;
    const small = w < 768;
    const panel = b.panelRight > 0 || b.panelBottom > 0;
    const sx = panel ? b.panelRight / 2 : small ? 0 : -w * (0.05 + 0.1 * clamp(path.wide(rig.stop), 0, 1));
    const sy = panel ? b.panelBottom / 2 : small ? h * 0.12 : h * 0.055;
    const k = reducedMotion ? 1000 : 4;
    rig.shift.x = damp(rig.shift.x, sx, k, dt);
    rig.shift.y = damp(rig.shift.y, sy, k, dt);
    camera.fov = path.fov;
    camera.setViewOffset(w, h, rig.shift.x, rig.shift.y, w, h);
    camera.updateMatrixWorld();

    const fog = scene.fog as THREE.FogExp2 | null;
    if (fog) fog.density = THREE.MathUtils.lerp(0.0165, 0.0075, clamp(path.wide(rig.stop), 0, 1));

    /* ---------- Labels ---------- */
    const near = Math.round(rig.stop);
    const settled = Math.abs(rig.stop - near) < 0.2 && rig.flight.t > 0.82 && !panel;
    b.labels.forEach((el, id) => {
      const hit = landmarkIndex.get(id);
      const show = Boolean(hit) && settled && places[near - 1] === hit!.place;
      if (show) {
        tmp.copy(toWorld(hit!.place, hit!.landmark.at));
        tmp.y += hit!.landmark.top;
        tmp.project(camera);
        const px = (tmp.x * 0.5 + 0.5) * w;
        const py = (-tmp.y * 0.5 + 0.5) * h;
        el.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0) translate(-50%, -100%)`;
      }
      const next = show ? 'true' : 'false';
      if (el.dataset.show !== next) el.dataset.show = next;
    });
  });

  return null;
}
