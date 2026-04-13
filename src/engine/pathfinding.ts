type NodeId = string;
type ZoneId = string;

type RoadNode = {
  id: NodeId;
  x: number;
  z: number;
  zoneId: ZoneId | null;
};

type RoadGraph = {
  nodes: Record<NodeId, RoadNode>;
  adjacency: Record<NodeId, NodeId[]>;
};

export function bfsRoute(graph: RoadGraph, startNodeId: NodeId, targetZoneId: ZoneId): NodeId[] {
  const startNode = graph.nodes[startNodeId];
  if (!startNode) return [];

  if (startNode.zoneId === targetZoneId) {
    return [startNodeId];
  }

  const visited = new Set<NodeId>([startNodeId]);
  const queue: NodeId[] = [startNodeId];
  const parentByNode: Record<NodeId, NodeId | null> = { [startNodeId]: null };

  while (queue.length > 0) {
    const currentNodeId = queue.shift() as NodeId;
    const neighbors = graph.adjacency[currentNodeId] ?? [];

    for (const neighborId of neighbors) {
      if (visited.has(neighborId)) continue;

      visited.add(neighborId);
      parentByNode[neighborId] = currentNodeId;

      const neighborNode = graph.nodes[neighborId];
      if (neighborNode && neighborNode.zoneId === targetZoneId) {
        const route: NodeId[] = [];
        let cursor: NodeId | null = neighborId;

        while (cursor !== null) {
          route.push(cursor);
          cursor = parentByNode[cursor] ?? null;
        }

        route.reverse();
        return route;
      }

      queue.push(neighborId);
    }
  }

  return [];
}

function nodeDistance(a: RoadNode, b: RoadNode): number {
  return Math.max(1, Math.hypot(a.x - b.x, a.z - b.z));
}

// Dijkstra with tiny randomized edge noise to diversify path choices.
export function noisyShortestRoute(graph: RoadGraph, startNodeId: NodeId, targetZoneId: ZoneId): NodeId[] {
  const startNode = graph.nodes[startNodeId];
  if (!startNode) return [];
  if (startNode.zoneId === targetZoneId) return [startNodeId];

  const targetNodeIds = Object.values(graph.nodes)
    .filter((node) => node.zoneId === targetZoneId)
    .map((node) => node.id);

  if (targetNodeIds.length === 0) return [];

  const targetSet = new Set<NodeId>(targetNodeIds);
  const distances: Record<NodeId, number> = { [startNodeId]: 0 };
  const parentByNode: Record<NodeId, NodeId | null> = { [startNodeId]: null };
  const visited = new Set<NodeId>();
  const frontier: NodeId[] = [startNodeId];

  while (frontier.length > 0) {
    frontier.sort((a, b) => (distances[a] ?? Number.POSITIVE_INFINITY) - (distances[b] ?? Number.POSITIVE_INFINITY));
    const currentNodeId = frontier.shift() as NodeId;
    if (visited.has(currentNodeId)) continue;

    visited.add(currentNodeId);
    if (targetSet.has(currentNodeId)) {
      const route: NodeId[] = [];
      let cursor: NodeId | null = currentNodeId;

      while (cursor !== null) {
        route.push(cursor);
        cursor = parentByNode[cursor] ?? null;
      }

      route.reverse();
      return route;
    }

    const neighbors = graph.adjacency[currentNodeId] ?? [];
    const currentNode = graph.nodes[currentNodeId];
    if (!currentNode) continue;

    for (const neighborId of neighbors) {
      if (visited.has(neighborId)) continue;
      const neighborNode = graph.nodes[neighborId];
      if (!neighborNode) continue;

      const baseDistance = nodeDistance(currentNode, neighborNode);
      const edgeCost = baseDistance + (Math.random() * 0.15 * baseDistance);
      const nextDistance = (distances[currentNodeId] ?? Number.POSITIVE_INFINITY) + edgeCost;

      if (nextDistance < (distances[neighborId] ?? Number.POSITIVE_INFINITY)) {
        distances[neighborId] = nextDistance;
        parentByNode[neighborId] = currentNodeId;
        frontier.push(neighborId);
      }
    }
  }

  return [];
}

export function getNodePosition(graph: RoadGraph, nodeId: NodeId): { x: number; z: number } | null {
  const node = graph.nodes[nodeId];
  if (!node) return null;

  return { x: node.x, z: node.z };
}
