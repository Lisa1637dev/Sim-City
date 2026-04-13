import type { SimSnapshot } from './InsightEngine'

export function forecastDemand(
  history: SimSnapshot[],
  horizonTicks: number = 20
): Array<{ tick: number; predicted: number; upper: number; lower: number }> {
  if (history.length < 10) return []

  const weights = history.slice(-10).map((_, i) => i + 1)
  const weightSum = weights.reduce((s, w) => s + w, 0)

  const recentAvgCongestion = history
    .slice(-10)
    .reduce((s, h, i) => s + h.avgCongestion * weights[i], 0) / weightSum

  const _recentAvgWait = history
    .slice(-10)
    .reduce((s, h, i) => s + h.avgWaitTime * weights[i], 0) / weightSum

  const n = Math.min(10, history.length)
  const recent = history.slice(-n)
  const xMean = (n - 1) / 2
  const yMean = recent.reduce((s, h) => s + h.avgCongestion, 0) / n

  let numerator = 0
  let denominator = 0
  recent.forEach((h, i) => {
    numerator += (i - xMean) * (h.avgCongestion - yMean)
    denominator += (i - xMean) ** 2
  })
  const slope = denominator !== 0 ? numerator / denominator : 0

  const variance = recent.reduce((s, h) => s + (h.avgCongestion - yMean) ** 2, 0) / n
  const stdDev = Math.sqrt(variance)

  const lastTick = history[history.length - 1].tick

  return Array.from({ length: horizonTicks }, (_, i) => {
    const tick = lastTick + i + 1
    const predicted = Math.min(1, Math.max(0, recentAvgCongestion + slope * (i + 1)))
    return {
      tick,
      predicted: +(predicted * 100).toFixed(1),
      upper: +(Math.min(100, (predicted + stdDev * 1.5) * 100)).toFixed(1),
      lower: +(Math.max(0, (predicted - stdDev * 1.5) * 100)).toFixed(1),
    }
  })
}

export type Anomaly = {
  tick: number
  type: 'congestion_spike' | 'demand_surge' | 'supply_collapse' | 'wait_explosion'
  severity: number
  zoneId?: string
  description: string
  value: number
  baseline: number
}

export function detectAnomalies(history: SimSnapshot[]): Anomaly[] {
  if (history.length < 15) return []

  const anomalies: Anomaly[] = []

  const baselineSlice = history.slice(0, Math.floor(history.length * 0.7))
  const baselineCongestion = baselineSlice.reduce((s, h) => s + h.avgCongestion, 0) / baselineSlice.length
  const baselineWait = baselineSlice.reduce((s, h) => s + h.avgWaitTime, 0) / baselineSlice.length

  const recentSlice = history.slice(Math.floor(history.length * 0.7))

  recentSlice.forEach((snapshot) => {
    const congestionZ = (snapshot.avgCongestion - baselineCongestion) / Math.max(0.01, baselineCongestion)
    if (congestionZ > 0.5) {
      anomalies.push({
        tick: snapshot.tick,
        type: 'congestion_spike',
        severity: Math.min(1, congestionZ / 2),
        description: `Congestion ${Math.round(congestionZ * 100)}% above baseline`,
        value: +(snapshot.avgCongestion * 100).toFixed(1),
        baseline: +((baselineCongestion * 100).toFixed(1)),
      })
    }

    const waitZ = (snapshot.avgWaitTime - baselineWait) / Math.max(1, baselineWait)
    if (waitZ > 0.6) {
      anomalies.push({
        tick: snapshot.tick,
        type: 'wait_explosion',
        severity: Math.min(1, waitZ / 3),
        description: `Wait time ${Math.round(waitZ * 100)}% above baseline`,
        value: Math.round(snapshot.avgWaitTime),
        baseline: Math.round(baselineWait),
      })
    }

    Object.values(snapshot.zones).forEach((zone) => {
      const zoneHistory = history
        .slice(0, Math.floor(history.length * 0.7))
        .map((h) => h.zones[zone.id]?.demand || 0)
      const zoneBaseline = zoneHistory.reduce((s, v) => s + v, 0) / Math.max(1, zoneHistory.length)
      if (zone.demand > zoneBaseline * 1.8 && zone.demand > 6) {
        anomalies.push({
          tick: snapshot.tick,
          type: 'demand_surge',
          severity: Math.min(1, (zone.demand - zoneBaseline) / 8),
          zoneId: zone.id,
          description: `${zone.id.replace('zone_', '')} demand surged ${Math.round((zone.demand / Math.max(1, zoneBaseline) - 1) * 100)}%`,
          value: zone.demand,
          baseline: +zoneBaseline.toFixed(1),
        })
      }
    })
  })

  const seen = new Map<string, Anomaly>()
  anomalies.forEach((a) => {
    const key = a.type + (a.zoneId || '')
    if (!seen.has(key) || (seen.get(key) as Anomaly).severity < a.severity) {
      seen.set(key, a)
    }
  })

  return Array.from(seen.values())
    .sort((a, b) => b.severity - a.severity)
    .slice(0, 6)
}

export type Correlation = {
  varA: string
  varB: string
  r: number
  label: string
}

function pearson(xs: number[], ys: number[]): number {
  const n = Math.min(xs.length, ys.length)
  if (n < 3) return 0
  const xm = xs.slice(0, n).reduce((s, v) => s + v, 0) / n
  const ym = ys.slice(0, n).reduce((s, v) => s + v, 0) / n
  let num = 0
  let dx = 0
  let dy = 0
  for (let i = 0; i < n; i++) {
    num += (xs[i] - xm) * (ys[i] - ym)
    dx += (xs[i] - xm) ** 2
    dy += (ys[i] - ym) ** 2
  }
  return dx && dy ? num / Math.sqrt(dx * dy) : 0
}

export function computeCorrelations(history: SimSnapshot[]): Correlation[] {
  if (history.length < 10) return []

  const congestion = history.map((h) => h.avgCongestion)
  const waitTime = history.map((h) => h.avgWaitTime)
  const vehicles = history.map((h) => h.vehicleCount)
  const timeOfDay = history.map((h) => h.timeOfDay)

  return [
    { varA: 'Fleet Size', varB: 'Wait Time', r: pearson(vehicles, waitTime), label: 'Fleet ↔ Wait' },
    { varA: 'Congestion', varB: 'Wait Time', r: pearson(congestion, waitTime), label: 'Congestion ↔ Wait' },
    { varA: 'Time of Day', varB: 'Congestion', r: pearson(timeOfDay, congestion), label: 'Time ↔ Congestion' },
    { varA: 'Fleet Size', varB: 'Congestion', r: pearson(vehicles, congestion), label: 'Fleet ↔ Congestion' },
    { varA: 'Time of Day', varB: 'Wait Time', r: pearson(timeOfDay, waitTime), label: 'Time ↔ Wait' },
  ]
}
