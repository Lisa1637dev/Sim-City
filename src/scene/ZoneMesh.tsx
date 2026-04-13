import { useMemo } from 'react';
import * as THREE from 'three';
import '@react-three/fiber';

type ZoneId = string;

type ZoneState = {
  id: ZoneId;
  type: 'residential' | 'office' | 'commercial';
  nodeId: string;
  position: { x: number; z: number };
  demand: number;
  supply: number;
  inboundVehicles: number;
  congestion: number;
};

type CityBlock = {
  x: number;
  z: number;
  w: number;
  d: number;
  h: number;
  color: string;
};

type BlockMesh = {
  key: string;
  position: [number, number, number];
  size: [number, number, number];
  color: THREE.Color;
};

type LandmarkSpec = {
  size: [number, number, number];
  baseColor: string;
  hotColor: string;
};

type LandmarkMesh = {
  id: ZoneId;
  primary: BlockMesh;
  companion: BlockMesh;
};

const CITY_BLOCKS: CityBlock[] = [
  { x: -285, z: -220, w: 220, d: 160, h: 18, color: '#c2cdd6' },
  { x: 220, z: -250, w: 160, d: 100, h: 28, color: '#c2cdd6' },
  { x: 220, z: -115, w: 160, d: 100, h: 22, color: '#c2cdd6' },
  { x: -285, z: -30, w: 220, d: 150, h: 14, color: '#c2cdd6' },
  { x: -15, z: -30, w: 220, d: 150, h: 20, color: '#c2cdd6' },
  { x: 220, z: -30, w: 160, d: 150, h: 16, color: '#c2cdd6' },
  { x: -285, z: 160, w: 220, d: 150, h: 12, color: '#c2cdd6' },
  { x: -15, z: 160, w: 220, d: 150, h: 16, color: '#c2cdd6' },
  { x: 220, z: 160, w: 160, d: 150, h: 14, color: '#c2cdd6' },
];

const BUMP_OFFSETS: Array<[number, number]> = [
  [-0.25, -0.2],
  [0.2, 0.15],
  [-0.1, 0.25],
];

const LANDMARKS: Record<ZoneState['type'], LandmarkSpec> = {
  residential: {
    size: [40, 60, 40],
    baseColor: '#7ec8e3',
    hotColor: '#7ec8e3',
  },
  office: {
    size: [36, 90, 36],
    baseColor: '#90c47a',
    hotColor: '#90c47a',
  },
  commercial: {
    size: [44, 50, 44],
    baseColor: '#e8a87c',
    hotColor: '#e8a87c',
  },
};

function lerpDemandColor(baseHex: string, hotHex: string, demand: number): THREE.Color {
  const base = new THREE.Color(baseHex);
  const hot = new THREE.Color(hotHex);
  const t = Math.min(1, demand / 12);
  return base.lerp(hot, t);
}

export function ZoneMesh({ zones, timeOfDay = 12 }: { zones: Record<ZoneId, ZoneState>; timeOfDay?: number }) {
  const blockMeshes = useMemo(() => {
    const baseBlocks: BlockMesh[] = [];
    const bumps: BlockMesh[] = [];

    CITY_BLOCKS.forEach((block, blockIndex) => {
      baseBlocks.push({
        key: `block-${blockIndex}`,
        size: [block.w - 10, block.h, block.d - 10],
        position: [block.x, block.h / 2 + 3, block.z],
        color: new THREE.Color(block.color),
      });

      for (let i = 0; i < 3; i++) {
        const bumpH = block.h * 0.6;
        const bumpW = block.w * 0.25;
        const bumpD = block.d * 0.25;
        const [offX, offZ] = BUMP_OFFSETS[i];

        bumps.push({
          key: `bump-${blockIndex}-${i}`,
          size: [bumpW, bumpH, bumpD],
          position: [
            block.x + offX * block.w,
            block.h + 3 + bumpH / 2,
            block.z + offZ * block.d,
          ],
          color: new THREE.Color('#aab8c2'),
        });
      }
    });

    return [...baseBlocks, ...bumps];
  }, []);

  const landmarkMeshes = useMemo(() => {
    const landmarks: LandmarkMesh[] = Object.values(zones).map((zone) => {
      const landmark = LANDMARKS[zone.type];
      const [w, h, d] = landmark.size;
      const color = lerpDemandColor(landmark.baseColor, landmark.hotColor, zone.demand);
      const companionW = w * 0.65;
      const companionH = h * 0.6;
      const companionD = d * 0.65;

      return {
        id: zone.id,
        primary: {
          key: `landmark-${zone.id}`,
          size: [w, h, d],
          position: [zone.position.x, 3 + h / 2, zone.position.z],
          color: color.clone(),
        },
        companion: {
          key: `landmark-companion-${zone.id}`,
          size: [companionW, companionH, companionD],
          position: [zone.position.x + 25, 3 + companionH / 2, zone.position.z + 15],
          color: color.clone(),
        },
      };
    });

    return landmarks;
  }, [zones]);

  return (
    <group name="city-zones">
      {blockMeshes.map((mesh) => (
        <mesh key={mesh.key} position={mesh.position} castShadow receiveShadow>
          <boxGeometry args={mesh.size} />
          <meshStandardMaterial color={mesh.color} roughness={0.75} metalness={0} />
        </mesh>
      ))}

      {landmarkMeshes.map((landmark) => (
        <group key={landmark.id}>
          <mesh position={landmark.primary.position} castShadow receiveShadow>
            <boxGeometry args={landmark.primary.size} />
            <meshStandardMaterial color={landmark.primary.color} roughness={0.5} metalness={0} />
          </mesh>

          <mesh position={landmark.companion.position} castShadow receiveShadow>
            <boxGeometry args={landmark.companion.size} />
            <meshStandardMaterial color={landmark.companion.color} roughness={0.5} metalness={0} />
          </mesh>
        </group>
      ))}
    </group>
  );
}
