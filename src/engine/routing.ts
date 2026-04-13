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

type VehiclePosition = {
  x: number;
  z: number;
};

export function calcDeficit(zone: ZoneState): number {
  return Math.max(0, zone.demand - zone.supply - zone.inboundVehicles);
}

export function selectTargetZone(
  vehiclePosition: VehiclePosition,
  zones: ZoneState[],
  currentTargetId: ZoneId | null
): ZoneId | null {
  if (zones.length === 0) return null;

  const distTo = (z: ZoneState) =>
    Math.max(1, Math.hypot(vehiclePosition.x - z.position.x, vehiclePosition.z - z.position.z));

  // Primary: zones with unmet deficit, scored by deficit/distance.
  // Prefer a different zone than the current one to avoid zero-length routes.
  const withDeficit = zones.filter(z => calcDeficit(z) > 0);
  const deficitPool = withDeficit.filter(z => z.id !== currentTargetId);
  const deficitCandidates = deficitPool.length > 0 ? deficitPool : withDeficit;
  
  if (deficitCandidates.length > 0) {
    return deficitCandidates
      .slice()
      .sort((a, b) => (calcDeficit(b) / distTo(b)) - (calcDeficit(a) / distTo(a)))[0].id;
  }

  // Fallback: NO deficit anywhere → send to highest demand/distance zone
  // This keeps vehicles cycling even when supply is sufficient
  // Exclude current zone so vehicle actually moves
  const others = zones.filter(z => z.id !== currentTargetId);
  const pool = others.length > 0 ? others : zones;
  
  return pool
    .slice()
    .sort((a, b) => (b.demand / distTo(b)) - (a.demand / distTo(a)))[0].id;
}
