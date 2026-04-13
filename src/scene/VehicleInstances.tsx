import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';

type VehicleState = {
  id: string;
  position: { x: number; z: number };
  currentNodeId: string;
  targetZoneId: string | null;
  route: string[];
  routeIndex: number;
  state: 'idle' | 'moving' | 'serving';
};

const TICK_DURATION = 800; // must match App.tsx tick interval in ms
const COLOR_MOVING = new THREE.Color('#f59e0b');
const COLOR_SERVING = new THREE.Color('#22c55e');
const COLOR_IDLE = new THREE.Color('#64748b');
const HEADLIGHT_COLOR = new THREE.Color('#fff8d6');

const VEHICLE_GEOMETRY = new THREE.BoxGeometry(14, 7, 22);
const VEHICLE_MATERIAL = new THREE.MeshStandardMaterial();
const HEADLIGHT_GEOMETRY = new THREE.SphereGeometry(1, 6, 6);
const HEADLIGHT_MATERIAL = new THREE.MeshBasicMaterial({
  color: '#fffbe8',
  transparent: true,
  opacity: 0.9,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
});
const HEADLIGHT_BEAM_GEOMETRY = new THREE.BoxGeometry(1, 1, 1);
const HEADLIGHT_BEAM_MATERIAL = new THREE.MeshBasicMaterial({
  color: '#fff4c4',
  transparent: true,
  opacity: 0.24,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
});

type VisualVehicle = {
  fromX: number; fromZ: number;   // position at start of last tick
  toX:   number; toZ:   number;   // target position (sim position)
  startTime: number;              // clock.elapsedTime when toX/toZ last changed
  ry: number;                     // current rotation Y
};

function getNightLightStrength(hour: number): number {
  if (hour >= 20 || hour <= 5) return 1;
  if (hour > 5 && hour < 7) return 1 - (hour - 5) / 2;
  if (hour >= 18 && hour < 20) return (hour - 18) / 2;
  return 0;
}

export function VehicleInstances({
  vehicles,
  timeOfDay,
  maxVehicles = 100,
}: {
  vehicles: Record<string, VehicleState>;
  timeOfDay: number;
  maxVehicles?: number;
}) {
  const meshRef = useRef<THREE.InstancedMesh>(null!);
  const headlightRef = useRef<THREE.InstancedMesh>(null!);
  const beamRef = useRef<THREE.InstancedMesh>(null!);
  const dummy = useRef(new THREE.Object3D());
  const visual = useRef<Record<string, VisualVehicle>>({});
  const prevPositions = useRef<Record<string, {x: number, z: number}>>({});
  const vehicleListRef = useRef<VehicleState[]>([]);

  useEffect(() => {
    vehicleListRef.current = Object.values(vehicles);
  }, [vehicles]);

  useFrame(({ clock }) => {
    if (!meshRef.current || !headlightRef.current || !beamRef.current) return;

    const now = clock.elapsedTime;
    const vehicleList = vehicleListRef.current;
    const nightStrength = getNightLightStrength(timeOfDay);
    const headlightsEnabled = nightStrength > 0.02;
    
    // STEP A — Sync visual state when sim position changes
    vehicleList.forEach(v => {
      const prev = prevPositions.current[v.id];
      const vis  = visual.current[v.id];
      
      // First time seeing this vehicle
      if (!vis) {
        visual.current[v.id] = {
          fromX: v.position.x, fromZ: v.position.z,
          toX:   v.position.x, toZ:   v.position.z,
          startTime: now, ry: 0
        };
        prevPositions.current[v.id] = { x: v.position.x, z: v.position.z };
        return;
      }
      
      // Sim position changed → start new lerp
      if (!prev || prev.x !== v.position.x || prev.z !== v.position.z) {
        const dx = v.position.x - vis.toX;
        const dz = v.position.z - vis.toZ;
        if (Math.abs(dx) + Math.abs(dz) > 1) {
          vis.ry = Math.atan2(dx, dz);  // face direction of travel
        }
        vis.fromX = vis.toX;  // lerp FROM current visual position
        vis.fromZ = vis.toZ;
        vis.toX = v.position.x;
        vis.toZ = v.position.z;
        vis.startTime = now;
        prevPositions.current[v.id] = { x: v.position.x, z: v.position.z };
      }
    });

    // STEP B — Render each vehicle
    vehicleList.forEach((v, i) => {
      const vis = visual.current[v.id];
      if (!vis) return;
      
      // t goes 0→1 over TICK_DURATION ms
      const t = Math.min(1, (now - vis.startTime) / (TICK_DURATION / 1000));
      // Ease: smoothstep so it decelerates nicely
      const ease = t * t * (3 - 2 * t);
      
      const x = vis.fromX + (vis.toX - vis.fromX) * ease;
      const z = vis.fromZ + (vis.toZ - vis.fromZ) * ease;
      
      // Gentle bob while moving
      const bob = v.state === 'moving' ? Math.sin(now * 5 + i) * 1.2 : 0;
      
      dummy.current.position.set(x, 6 + bob, z);
      dummy.current.rotation.y = vis.ry;
      dummy.current.scale.set(1, v.state === 'serving' ? 1.3 : 1, 1);
      dummy.current.updateMatrix();
      meshRef.current.setMatrixAt(i, dummy.current.matrix);
      
      const col = v.state === 'moving' ? COLOR_MOVING : v.state === 'serving' ? COLOR_SERVING : COLOR_IDLE;
      meshRef.current.setColorAt(i, col);

      // Night headlights + short beam projection for better dark-scene readability.
      const lightSlot = i * 2;
      const lightsOnForVehicle = headlightsEnabled && (v.state === 'moving' || v.state === 'serving');

      if (lightsOnForVehicle) {
        const forwardX = Math.sin(vis.ry);
        const forwardZ = Math.cos(vis.ry);
        const rightX = forwardZ;
        const rightZ = -forwardX;

        const frontOffset = 12;
        const sideOffset = 4.2;
        const lightY = 4.6 + bob * 0.12;
        const bulbScale = 1.05 * nightStrength;

        for (let sideIndex = 0; sideIndex < 2; sideIndex++) {
          const sideSign = sideIndex === 0 ? -1 : 1;
          const slot = lightSlot + sideIndex;

          const lx = x + forwardX * frontOffset + rightX * sideOffset * sideSign;
          const lz = z + forwardZ * frontOffset + rightZ * sideOffset * sideSign;

          dummy.current.position.set(lx, lightY, lz);
          dummy.current.rotation.y = vis.ry;
          dummy.current.scale.setScalar(bulbScale);
          dummy.current.updateMatrix();
          headlightRef.current.setMatrixAt(slot, dummy.current.matrix);
          headlightRef.current.setColorAt(slot, HEADLIGHT_COLOR);

          const bx = x + forwardX * (frontOffset + 4.8) + rightX * sideOffset * sideSign * 0.9;
          const bz = z + forwardZ * (frontOffset + 4.8) + rightZ * sideOffset * sideSign * 0.9;

          dummy.current.position.set(bx, 4.0, bz);
          dummy.current.rotation.y = vis.ry;
          dummy.current.scale.set(1.2 * nightStrength, 0.4 * nightStrength, 8.5 * nightStrength);
          dummy.current.updateMatrix();
          beamRef.current.setMatrixAt(slot, dummy.current.matrix);
        }
      } else {
        for (let sideIndex = 0; sideIndex < 2; sideIndex++) {
          const slot = lightSlot + sideIndex;
          dummy.current.position.set(0, -2000, 0);
          dummy.current.scale.set(1, 1, 1);
          dummy.current.updateMatrix();
          headlightRef.current.setMatrixAt(slot, dummy.current.matrix);
          beamRef.current.setMatrixAt(slot, dummy.current.matrix);
        }
      }
    });

    // STEP C — Hide unused slots
    for (let i = vehicleList.length; i < maxVehicles; i++) {
      dummy.current.position.set(0, -2000, 0);
      dummy.current.scale.set(1,1,1);
      dummy.current.updateMatrix();
      meshRef.current.setMatrixAt(i, dummy.current.matrix);
    }

    const maxLightSlots = maxVehicles * 2;
    const usedLightSlots = vehicleList.length * 2;
    for (let i = usedLightSlots; i < maxLightSlots; i++) {
      dummy.current.position.set(0, -2000, 0);
      dummy.current.scale.set(1, 1, 1);
      dummy.current.updateMatrix();
      headlightRef.current.setMatrixAt(i, dummy.current.matrix);
      beamRef.current.setMatrixAt(i, dummy.current.matrix);
    }

    // STEP D
    meshRef.current.instanceMatrix.needsUpdate = true;
    if (meshRef.current.instanceColor) meshRef.current.instanceColor.needsUpdate = true;
    headlightRef.current.instanceMatrix.needsUpdate = true;
    if (headlightRef.current.instanceColor) headlightRef.current.instanceColor.needsUpdate = true;
    beamRef.current.instanceMatrix.needsUpdate = true;
    
    // STEP E — Cleanup despawned vehicles
    Object.keys(visual.current).forEach(id => {
      if (!vehicles[id]) {
        delete visual.current[id];
        delete prevPositions.current[id];
      }
    });
  });

  return (
    <>
      <instancedMesh
        ref={meshRef}
        args={[VEHICLE_GEOMETRY, VEHICLE_MATERIAL, maxVehicles]}
        castShadow
        receiveShadow
        frustumCulled={false}
      />

      <instancedMesh
        ref={beamRef}
        args={[HEADLIGHT_BEAM_GEOMETRY, HEADLIGHT_BEAM_MATERIAL, maxVehicles * 2]}
        frustumCulled={false}
      />

      <instancedMesh
        ref={headlightRef}
        args={[HEADLIGHT_GEOMETRY, HEADLIGHT_MATERIAL, maxVehicles * 2]}
        frustumCulled={false}
      />
    </>
  );
}