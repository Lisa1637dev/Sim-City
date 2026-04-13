import { calcSurge, calcPrice, calcWaitTime, calcCongestion } from './formulas';
import { noisyShortestRoute } from './pathfinding';
import { ROAD_GRAPH } from '../config/cityGrid';

type NodeId = string;
type ZoneId = string;

type ZoneState = {
  id: ZoneId;
  type: 'residential' | 'office' | 'commercial';
  nodeId: NodeId;
  position: { x: number; z: number };
  demand: number;
  supply: number;
  inboundVehicles: number;
  congestion: number;
};

type VehicleState = {
  id: string;
  position: { x: number; z: number };
  currentNodeId: NodeId;
  targetZoneId: ZoneId | null;
  route: NodeId[];
  routeIndex: number;
  state: 'idle' | 'moving' | 'serving';
};

type UISlice = {
  timeOfDay: number;
  isRaining: boolean;
  vehicleCount: number;
  surgeMultiplier: number;
  demandWeights: {
    residential: number;
    office: number;
    commercial: number;
  };
};

type SimSlice = {
  tick: number;
  zones: Record<ZoneId, ZoneState>;
  vehicles: Record<string, VehicleState>;
  kpis: {
    totalRides: number;
    fulfillmentRate: number;
    avgWaitTime: number;
    avgPrice: number;
    avgCongestion: number;
    activeVehicles: number;
    movingVehicles: number;
    servingVehicles: number;
    idleVehicles: number;
  };
};

export function calcDemand(
  zoneType: 'residential' | 'office' | 'commercial',
  timeOfDay: number,
  isRaining: boolean
): number {
  const baseDemand = zoneType === 'residential' ? 8 : zoneType === 'office' ? 5 : 3;

  let timeFactor = 1.0;
  if (zoneType === 'office' && timeOfDay >= 8 && timeOfDay <= 10) {
    timeFactor = 2.0;
  } else if (zoneType === 'office' && timeOfDay >= 17 && timeOfDay <= 19) {
    timeFactor = 1.8;
  } else if (zoneType === 'residential' && (timeOfDay >= 22 || timeOfDay <= 6)) {
    timeFactor = 1.8;
  } else if (zoneType === 'commercial' && timeOfDay >= 12 && timeOfDay <= 14) {
    timeFactor = 1.6;
  }

  const weatherFactor = isRaining ? 1.4 : 1.0;
  return Math.round(baseDemand * timeFactor * weatherFactor);
}

function pickDestinationZone(
  zones: Record<string, ZoneState>,
  excludeZoneId: string | null
): string | null {
  const candidates = Object.values(zones).filter((z) => z.id !== excludeZoneId);
  if (candidates.length === 0) return null;

  const BASE_WEIGHT = 2;
  const weights = candidates.map((z) => {
    const base = z.demand + BASE_WEIGHT;
    return z.inboundVehicles > 3 ? base * 0.5 : base;
  });

  const totalWeight = weights.reduce((sum, weight) => sum + weight, 0);
  if (totalWeight <= 0) return candidates[0].id;

  let random = Math.random() * totalWeight;
  for (let i = 0; i < candidates.length; i++) {
    random -= weights[i];
    if (random <= 0) return candidates[i].id;
  }

  return candidates[candidates.length - 1].id;
}

export function runTick(state: SimSlice, ui: UISlice): SimSlice {
  const roadNodes = ROAD_GRAPH.nodes as Record<NodeId, { x: number; z: number; zoneId: ZoneId | null }>;

  const weights = ui.demandWeights;
  const totalWeight = weights.residential + weights.office + weights.commercial;
  const baseShare = totalWeight > 0 ? totalWeight / 3 : 100 / 3;

  const multiplier = {
    residential: weights.residential / baseShare,
    office: weights.office / baseShare,
    commercial: weights.commercial / baseShare,
  };

  // STEP 1.5 - Reset serving vehicles back to idle BEFORE routing
  const preProcessedVehicles = { ...state.vehicles };
  for (const id in preProcessedVehicles) {
    const v = preProcessedVehicles[id];
    if (v.state === 'serving') {
      preProcessedVehicles[id] = {
        ...v,
        state: 'idle',
        route: [],
        routeIndex: 0,
        targetZoneId: null
      };
    }
  }

  const vehiclesAfterCountAdjust: Record<string, VehicleState> = Object.fromEntries(
    Object.entries(preProcessedVehicles).map(([id, vehicle]) => [
      id,
      {
        ...vehicle,
        position: { ...vehicle.position },
        route: [...vehicle.route],
      },
    ])
  );

  const currentVehicleCount = Object.keys(vehiclesAfterCountAdjust).length;
  if (currentVehicleCount < ui.vehicleCount) {
    const missing = ui.vehicleCount - currentVehicleCount;
    for (let i = 0; i < missing; i++) {
      const allNodeIds = Object.keys(roadNodes);
      const spawnNodeId = allNodeIds[(currentVehicleCount + i) % allNodeIds.length];
      const spawnNode = roadNodes[spawnNodeId];
      if (!spawnNodeId || !spawnNode) continue;

      const id = `v_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      vehiclesAfterCountAdjust[id] = {
        id,
        position: { x: spawnNode.x, z: spawnNode.z },
        currentNodeId: spawnNodeId,
        targetZoneId: null,
        route: [],
        routeIndex: 0,
        state: 'idle',
      };
    }
  } else if (currentVehicleCount > ui.vehicleCount) {
    const keepCount = ui.vehicleCount;
    const keptVehicles = Object.values(vehiclesAfterCountAdjust).slice(0, keepCount);
    const trimmedVehicles: Record<string, VehicleState> = {};
    for (const vehicle of keptVehicles) {
      trimmedVehicles[vehicle.id] = vehicle;
    }
    Object.keys(vehiclesAfterCountAdjust).forEach((key) => {
      delete vehiclesAfterCountAdjust[key];
    });
    Object.assign(vehiclesAfterCountAdjust, trimmedVehicles);
  }

  const updatedZones: Record<ZoneId, ZoneState> = Object.fromEntries(
    Object.entries(state.zones).map(([zoneId, zone]) => [
      zoneId,
      {
        ...zone,
        position: { ...zone.position },
        demand: Math.min(
          12,
          Math.max(0, calcDemand(zone.type, ui.timeOfDay, ui.isRaining) * multiplier[zone.type])
        ),
        supply: 0,
        inboundVehicles: 0,
      },
    ])
  );

  const updatedVehicles: Record<string, VehicleState> = Object.fromEntries(
    Object.entries(vehiclesAfterCountAdjust).map(([id, vehicle]) => [
      id,
      {
        ...vehicle,
        position: { ...vehicle.position },
        route: [...vehicle.route],
      },
    ])
  );

  const newlyAssignedVehicleIds = new Set<string>();
  const routeCache = new Map<string, NodeId[]>();

  for (const vehicle of Object.values(updatedVehicles)) {
    if (!(vehicle.state === 'idle' || vehicle.state === 'serving' || vehicle.route.length === 0)) continue;

    const currentZoneId = roadNodes[vehicle.currentNodeId]?.zoneId ?? null;
    const targetZoneId = pickDestinationZone(updatedZones, currentZoneId);
    if (!targetZoneId || targetZoneId === currentZoneId) continue;

    const targetZone = updatedZones[targetZoneId];
    if (!targetZone) continue;

    const routeKey = `${vehicle.currentNodeId}|${targetZoneId}`;
    let route = routeCache.get(routeKey);
    if (!route) {
      route = noisyShortestRoute(ROAD_GRAPH, vehicle.currentNodeId, targetZoneId);
      routeCache.set(routeKey, route);
    }

    if (route.length <= 1) continue;

    vehicle.targetZoneId = targetZoneId;
    vehicle.route = route.slice();
    vehicle.routeIndex = 0;
    vehicle.state = 'moving';
    newlyAssignedVehicleIds.add(vehicle.id);

    targetZone.inboundVehicles += 1;
  }

  let newlyServingCount = 0;

  for (const vehicle of Object.values(updatedVehicles)) {
    if (!(vehicle.state === 'moving' && vehicle.route.length > 0)) continue;
    if (newlyAssignedVehicleIds.has(vehicle.id)) continue;

    const nextRouteIndex = vehicle.routeIndex + 1;

    if (nextRouteIndex >= vehicle.route.length) {
      const arrivalNodeId = vehicle.route[vehicle.route.length - 1];
      const arrivalNode = roadNodes[arrivalNodeId];
      if (!arrivalNode) continue;

      vehicle.currentNodeId = arrivalNodeId;
      vehicle.position = { x: arrivalNode.x, z: arrivalNode.z };
      vehicle.state = 'serving';
      vehicle.routeIndex = 0;
      vehicle.route = [];

      if (vehicle.targetZoneId && updatedZones[vehicle.targetZoneId]) {
        const targetZone = updatedZones[vehicle.targetZoneId];
        targetZone.inboundVehicles = Math.max(0, targetZone.inboundVehicles - 1);
      }

      newlyServingCount += 1;
    } else {
      const nextNodeId = vehicle.route[nextRouteIndex];
      const nextNode = roadNodes[nextNodeId];
      if (!nextNode) continue;

      vehicle.routeIndex = nextRouteIndex;
      vehicle.currentNodeId = nextNodeId;
      vehicle.position = { x: nextNode.x, z: nextNode.z };
    }
  }

  for (const zone of Object.values(updatedZones)) {
    zone.supply = 0;
  }

  const nodeVehicleCounts: Record<NodeId, number> = {};

  for (const vehicle of Object.values(updatedVehicles)) {
    nodeVehicleCounts[vehicle.currentNodeId] = (nodeVehicleCounts[vehicle.currentNodeId] ?? 0) + 1;

    if (vehicle.state !== 'serving' || !vehicle.targetZoneId) continue;
    const targetZone = updatedZones[vehicle.targetZoneId];
    if (!targetZone) continue;
    targetZone.supply += 1;
  }

  const roadCapacity = 3;
  for (const zone of Object.values(updatedZones)) {
    const vehiclesAtNode = nodeVehicleCounts[zone.nodeId] ?? 0;
    zone.congestion = calcCongestion(vehiclesAtNode, roadCapacity);
  }

  const zonesList = Object.values(updatedZones);
  const totalDemand = zonesList.reduce((sum, zone) => sum + zone.demand, 0);
  const totalSupply = zonesList.reduce((sum, zone) => sum + zone.supply, 0);
  const fulfillmentRate = totalDemand > 0 ? Math.min(100, (totalSupply / totalDemand) * 100) : 0;

  const avgWaitTime =
    zonesList.reduce((sum, zone) => sum + calcWaitTime(zone.demand, zone.supply), 0) /
    (zonesList.length || 1);

  const avgPrice =
    zonesList.reduce(
      (sum, zone) => sum + calcPrice(calcSurge(zone.demand, zone.supply) * ui.surgeMultiplier),
      0
    ) / (zonesList.length || 1);

  const avgCongestion =
    zonesList.reduce((sum, zone) => sum + zone.congestion, 0) / (zonesList.length || 1);

  const allVehicles = Object.values(updatedVehicles);
  let movingVehicles = 0;
  let servingVehicles = 0;

  for (const vehicle of allVehicles) {
    if (vehicle.state === 'moving') {
      movingVehicles += 1;
    } else if (vehicle.state === 'serving') {
      servingVehicles += 1;
    }
  }

  const idleVehicles = allVehicles.length - movingVehicles - servingVehicles;

  return {
    tick: state.tick + 1,
    zones: updatedZones,
    vehicles: updatedVehicles,
    kpis: {
      totalRides: state.kpis.totalRides + newlyServingCount,
      fulfillmentRate,
      avgWaitTime,
      avgPrice,
      avgCongestion,
      activeVehicles: allVehicles.length,
      movingVehicles,
      servingVehicles,
      idleVehicles,
    },
  };
}
