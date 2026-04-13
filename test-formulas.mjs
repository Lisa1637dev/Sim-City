function calcSurge(demand, supply) {
  if (supply <= 0) return 4.0;
  const surge = demand / supply;
  return Math.min(surge, 4.0);
}

function calcPrice(surge, basePrice = 50) {
  return Math.round(basePrice * (1 + surge));
}

function calcWaitTime(demand, supply, baseWaitSeconds = 120) {
  if (supply <= 0) return 9999;
  return (demand / supply) * baseWaitSeconds;
}

function calcCongestion(vehiclesInZone, roadCapacity) {
  if (roadCapacity <= 0) return 1.0;
  const congestion = vehiclesInZone / roadCapacity;
  return Math.min(congestion, 1.0);
}

console.log(calcSurge(10, 5));
console.log(calcSurge(10, 0));
console.log(calcSurge(100, 10));
console.log(calcPrice(2));
console.log(calcWaitTime(10, 5));
console.log(calcWaitTime(10, 0));
console.log(calcCongestion(8, 10));
console.log(calcCongestion(15, 10));
console.log(calcCongestion(5, 0));
