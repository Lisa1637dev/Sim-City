import { useMemo } from 'react';
import '@react-three/fiber';

type NodeId = string;
type RoadNode = { id: NodeId; x: number; z: number; zoneId: string | null; };
type RoadGraph = {
  nodes: Record<NodeId, RoadNode>;
  adjacency: Record<NodeId, NodeId[]>;
};

const ROAD_WIDTH = 48;
const ROAD_HEIGHT = 3;
const FILLET_RADIUS = 14;

type RoadStrip = {
  key: string;
  length: number;
  position: [number, number, number];
  rotationY: number;
};

type RoadDash = {
  key: string;
  length: number;
  position: [number, number, number];
  rotationY: number;
};

type IntersectionPad = {
  key: string;
  position: [number, number, number];
};

type CornerFillet = {
  key: string;
  position: [number, number, number];
  rotationZ: number;
};

type RoadNetworkProps = {
  graph: RoadGraph;
};

export function RoadNetwork({ graph }: RoadNetworkProps) {

  const { roadStrips, centerLines, intersectionPads, cornerFillets } = useMemo(() => {
    const roadStripsData: RoadStrip[] = [];
    const centerLineData: RoadDash[] = [];
    const intersectionPadData: IntersectionPad[] = [];
    const cornerFilletData: CornerFillet[] = [];

    for (const [nodeId, neighbors] of Object.entries(graph.adjacency)) {
      const nodeA = graph.nodes[nodeId];
      if (!nodeA) continue;

      for (const neighborId of neighbors) {
        if (nodeId >= neighborId) continue;

        const nodeB = graph.nodes[neighborId];
        if (!nodeB) continue;

        const ax = nodeA.x;
        const az = nodeA.z;
        const bx = nodeB.x;
        const bz = nodeB.z;
        const length = Math.sqrt((bx - ax) ** 2 + (bz - az) ** 2);
        const angle = Math.atan2(bz - az, bx - ax);
        const midX = (ax + bx) / 2;
        const midZ = (az + bz) / 2;

        roadStripsData.push({
          key: `road-${nodeId}-${neighborId}`,
          length,
          position: [midX, ROAD_HEIGHT / 2, midZ],
          rotationY: -angle,
        });

        const dashLength = 14;
        const gapLength = 12;
        const usableLength = Math.max(length - 28, 0);
        const dashCount = Math.max(1, Math.floor((usableLength + gapLength) / (dashLength + gapLength)));
        const startOffset = -usableLength / 2 + dashLength / 2;

        for (let i = 0; i < dashCount; i++) {
          const offset = startOffset + i * (dashLength + gapLength);
          const px = midX + Math.cos(angle) * offset;
          const pz = midZ + Math.sin(angle) * offset;

          centerLineData.push({
            key: `line-${nodeId}-${neighborId}-${i}`,
            length: dashLength,
            position: [px, ROAD_HEIGHT / 2 + 0.4, pz],
            rotationY: -angle,
          });
        }
      }
    }

    for (const node of Object.values(graph.nodes)) {
      intersectionPadData.push({
        key: `pad-${node.id}`,
        position: [node.x, ROAD_HEIGHT / 2 + 0.5, node.z],
      });

      const neighbors = (graph.adjacency[node.id] ?? [])
        .map(neighborId => graph.nodes[neighborId])
        .filter((neighbor): neighbor is RoadNode => Boolean(neighbor));

      for (let i = 0; i < neighbors.length; i++) {
        for (let j = i + 1; j < neighbors.length; j++) {
          const nodeNeighA = neighbors[i];
          const nodeNeighB = neighbors[j];

          const angleA = Math.atan2(nodeNeighA.z - node.z, nodeNeighA.x - node.x);
          const angleB = Math.atan2(nodeNeighB.z - node.z, nodeNeighB.x - node.x);

          const perpAx = -Math.sin(angleA);
          const perpAz = Math.cos(angleA);
          const perpBx = -Math.sin(angleB);
          const perpBz = Math.cos(angleB);
          const hw = ROAD_WIDTH / 2;

          const corners = [
            { cx: node.x + perpAx * hw + perpBx * hw, cz: node.z + perpAz * hw + perpBz * hw },
            { cx: node.x + perpAx * hw - perpBx * hw, cz: node.z + perpAz * hw - perpBz * hw },
            { cx: node.x - perpAx * hw + perpBx * hw, cz: node.z - perpAz * hw + perpBz * hw },
            { cx: node.x - perpAx * hw - perpBx * hw, cz: node.z - perpAz * hw - perpBz * hw },
          ];

          corners.forEach(({ cx, cz }, cornerIndex) => {
            const toAngle = Math.atan2(node.z - cz, node.x - cx);

            cornerFilletData.push({
              key: `fillet-${node.id}-${nodeNeighA.id}-${nodeNeighB.id}-${cornerIndex}`,
              position: [cx, ROAD_HEIGHT / 2, cz],
              rotationZ: toAngle - Math.PI / 4,
            });
          });
        }
      }
    }

    return {
      roadStrips: roadStripsData,
      centerLines: centerLineData,
      intersectionPads: intersectionPadData,
      cornerFillets: cornerFilletData,
    };
  }, [graph]);

  return (
    <group name="road-network">
      <mesh position={[0, 0, 0]}>
        <boxGeometry args={[2000, 2, 2000]} />
        <meshStandardMaterial color="#c8d8c0" roughness={1.0} metalness={0} />
      </mesh>

      {roadStrips.map(({ key, length, position, rotationY }) => (
        <mesh key={key} position={position} rotation={[0, rotationY, 0]}>
          <boxGeometry args={[length, ROAD_HEIGHT, ROAD_WIDTH]} />
          <meshStandardMaterial color="#a8a898" roughness={0.9} metalness={0} />
        </mesh>
      ))}

      {centerLines.map(({ key, length, position, rotationY }) => (
        <mesh key={key} position={position} rotation={[0, rotationY, 0]}>
          <boxGeometry args={[length, ROAD_HEIGHT + 1, 2.4]} />
          <meshStandardMaterial color="#ffffff" opacity={0.25} transparent={true} roughness={1} metalness={0} />
        </mesh>
      ))}

      {intersectionPads.map(({ key, position }) => (
        <mesh key={key} position={position}>
          <boxGeometry args={[ROAD_WIDTH + 8, ROAD_HEIGHT + 0.5, ROAD_WIDTH + 8]} />
          <meshStandardMaterial color="#b8b8a8" roughness={0.9} metalness={0} />
        </mesh>
      ))}

      {cornerFillets.map(({ key, position, rotationZ }) => (
        <mesh key={key} position={position} rotation={[Math.PI / 2, 0, rotationZ]}>
          <torusGeometry args={[FILLET_RADIUS, ROAD_HEIGHT / 2, 4, 12, Math.PI / 2]} />
          <meshStandardMaterial color="#b0b0a0" roughness={0.9} metalness={0} />
        </mesh>
      ))}
    </group>
  );
}