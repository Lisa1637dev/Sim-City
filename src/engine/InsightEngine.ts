type ZoneSnapshot = {
  id: string
  type: 'residential' | 'office' | 'commercial'
  demand: number
  supply: number
  congestion: number
}

export type SimSnapshot = {
  tick: number
  timeOfDay: number
  zones: Record<string, ZoneSnapshot>
  avgCongestion: number
  avgWaitTime: number
  vehicleCount: number
}

export type Insight = {
  id: string
  severity: 'info' | 'warning' | 'critical'
  text: string
  detail: string
}

export function recordSnapshot(
  history: SimSnapshot[],
  snapshot: SimSnapshot,
  maxTicks = 60
): SimSnapshot[] {
  const next = [...history, snapshot]
  return next.slice(Math.max(0, next.length - maxTicks))
}

export function generateInsights(history: SimSnapshot[]): Insight[] {
  if (history.length < 5) return []

  const insights: Insight[] = []
  const recent = history.slice(-20)
  const latest = history[history.length - 1]
  let topUndersupply: { insight: Insight; score: number } | null = null

  // INSIGHT 1 - Undersupplied zones
  for (const zone of Object.values(latest.zones)) {
    const count = recent.reduce((sum, snapshot) => {
      const z = snapshot.zones[zone.id]
      return sum + (z && z.demand > z.supply * 1.5 ? 1 : 0)
    }, 0)

    if (count >= 12) {
      const severity: Insight['severity'] = count >= 16 ? 'critical' : 'warning'
      const ratio = zone.demand / Math.max(1, zone.supply)
      const undersupplyInsight: Insight = {
        id: 'undersupply_' + zone.id,
        severity,
        text: zone.id.replace('zone_', '') + ' is consistently undersupplied',
        detail: `Demand exceeds supply by ${Math.round((ratio - 1) * 100)}% on average`,
      }
      const score = ratio + count / 100
      if (!topUndersupply || score > topUndersupply.score) {
        topUndersupply = { insight: undersupplyInsight, score }
      }
    }
  }

  // INSIGHT 2 - Congestion trend
  if (history.length >= 10) {
    const oldAvg = history.slice(-20, -10).reduce((s, h) => s + h.avgCongestion, 0) / 10
    const newAvg = history.slice(-10).reduce((s, h) => s + h.avgCongestion, 0) / 10
    const delta = newAvg - oldAvg

    if (delta > 0.15) {
      insights.push({
        id: 'congestion_rising',
        severity: 'warning',
        text: 'Congestion rising sharply',
        detail: `+${Math.round(delta * 100)}% over last ${Math.round(10 * 0.8)}min sim time`,
      })
    } else if (delta < -0.15) {
      insights.push({
        id: 'congestion_falling',
        severity: 'info',
        text: 'Congestion clearing',
        detail: `-${Math.round(Math.abs(delta) * 100)}% over last ${Math.round(10 * 0.8)}min sim time`,
      })
    }
  }

  // INSIGHT 3 - Wait time spike
  const avgWait = recent.reduce((s, h) => s + h.avgWaitTime, 0) / recent.length
  if (avgWait > 400) {
    insights.push({
      id: 'wait_high',
      severity: avgWait > 800 ? 'critical' : 'warning',
      text: 'High passenger wait times',
      detail: `Avg ${Math.round(avgWait)}s - consider increasing fleet size`,
    })
  }

  // INSIGHT 4 - Demand peak detection
  const zoneIds = Object.keys(latest.zones)
  if (zoneIds.length > 0) {
    const peakZone = zoneIds.reduce((best, id) => {
      const z = latest.zones[id]
      return z.demand > (latest.zones[best]?.demand ?? 0) ? id : best
    }, zoneIds[0])

    if (latest.zones[peakZone]?.demand >= 10) {
      insights.push({
        id: 'peak_zone',
        severity: 'info',
        text: peakZone.replace('zone_', '') + ' at peak demand',
        detail: `Demand: ${latest.zones[peakZone].demand} - highest active zone`,
      })
    }
  }

  // INSIGHT 5 - Fleet efficiency
  const totalSupply = Object.values(latest.zones).reduce((s, z) => s + z.supply, 0)
  const totalDemand = Math.max(1, Object.values(latest.zones).reduce((s, z) => s + z.demand, 0))
  const fulfillment = totalSupply / totalDemand

  if (fulfillment < 0.3 && latest.vehicleCount < 60) {
    insights.push({
      id: 'fleet_low',
      severity: 'critical',
      text: 'Fleet critically undersized',
      detail: `Only ${Math.round(fulfillment * 100)}% demand met - add ${Math.round((0.6 - fulfillment) * latest.vehicleCount)} vehicles`,
    })
  }

  // Add at most one undersupply insight so critical operational alerts remain visible.
  if (topUndersupply && insights.length < 4) {
    insights.push(topUndersupply.insight)
  }

  return insights.slice(0, 4)
}

export function getPeakHour(history: SimSnapshot[]): string {
  if (history.length === 0) return '--:--'

  const peak = history.reduce(
    (best, h) => (h.avgCongestion > best.avgCongestion ? h : best),
    history[0]
  )

  const hours = Math.floor(peak.timeOfDay)
  const mins = Math.round((peak.timeOfDay % 1) * 60)
  return hours.toString().padStart(2, '0') + ':' + mins.toString().padStart(2, '0')
}
