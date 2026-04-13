export function calcSurge(demand: number, supply: number): number {
  if (supply <= 0) return 4.0;
  const surge = demand / supply;
  return Math.min(surge, 4.0);
}

export function calcPrice(surge: number, basePrice = 50): number {
  return Math.round(basePrice * (1 + surge));
}

export function calcWaitTime(demand: number, supply: number, baseWaitSeconds = 120): number {
  if (supply <= 0) return 9999;
  return (demand / supply) * baseWaitSeconds;
}

export function calcCongestion(vehiclesInZone: number, roadCapacity: number): number {
  if (roadCapacity <= 0) return 1.0;
  const congestion = vehiclesInZone / roadCapacity;
  return Math.min(congestion, 1.0);
}
