export interface TourStep {
  id: string
  title: string
  description: string
  increases?: string
  decreases?: string
  target: string
  placement: 'top' | 'bottom' | 'left' | 'right' | 'center'
  icon: string
  category: 'welcome' | 'control' | 'metric' | 'analytics'
}

export const TOUR_STEPS: TourStep[] = [
  {
    id: 'welcome',
    icon: '🏙️',
    title: 'Welcome to CityFlow',
    description:
      "This is a real-time city logistics simulation. You control the city - fleet size, demand, time of day, and weather. Every decision ripples through traffic, wait times, and revenue. Let's walk through the controls.",
    target: 'center',
    placement: 'center',
    category: 'welcome',
  },
  {
    id: 'time-of-day',
    icon: '🕐',
    title: 'Time of Day',
    description:
      'Simulates the current hour in the city (0-24h). Affects how busy streets are, demand spikes, and lighting conditions.',
    increases: 'Rush hours (7-9 AM, 5-7 PM) spike demand dramatically. Night hours reduce traffic but increase wait times.',
    decreases: 'Mid-day and late night see lowest congestion and demand.',
    target: '#slider-timeofday',
    placement: 'right',
    category: 'control',
  },
  {
    id: 'fleet-size',
    icon: '🚗',
    title: 'Fleet Size',
    description:
      'Total number of vehicles active in the city. More vehicles = better coverage and lower wait times, but operational cost scales up.',
    increases: 'More vehicles -> lower avg wait time, better zone coverage.',
    decreases: 'Fewer vehicles -> longer queues, higher surge pricing triggered.',
    target: '#slider-fleetsize',
    placement: 'right',
    category: 'control',
  },
  {
    id: 'surge',
    icon: '⚡',
    title: 'Surge Multiplier',
    description:
      'Dynamic pricing multiplier applied during high-demand periods. Mirrors real-world surge pricing (like Uber surge).',
    increases: 'Higher surge -> more revenue per trip, but demand drops as riders opt out.',
    decreases: 'Lower surge -> more ride requests, but revenue per trip decreases.',
    target: '#slider-surge',
    placement: 'right',
    category: 'control',
  },
  {
    id: 'weather',
    icon: '🌦️',
    title: 'Weather Conditions',
    description:
      'Toggle between weather conditions using the buttons. Each mode changes vehicle speeds, demand patterns, and accident probability across the simulation.',
    increases: 'Rain/storm -> demand spikes (people avoid walking) + speed drops + congestion worsens.',
    decreases: 'Clear weather -> faster trips, lower wait times, smoother traffic flow.',
    target: '#select-weather',
    placement: 'right',
    category: 'control',
  },
  {
    id: 'demand-weights',
    icon: '🏘️',
    title: 'Zone Demand Weights',
    description:
      'Controls how much demand each zone type generates. Residential zones = commuters, Commercial = shoppers, Industrial = workers.',
    increases: 'Higher residential weight during morning rush = more pickup requests from suburbs.',
    decreases: 'Reducing commercial weight = fewer downtown trips, less central congestion.',
    target: '#demand-weights',
    placement: 'right',
    category: 'control',
  },
  {
    id: 'vehicle-status',
    icon: '📊',
    title: 'Fleet Status',
    description:
      'Live count of your fleet: Moving vehicles are en route, Serving vehicles are with passengers, Idle vehicles are waiting for requests.',
    increases: 'High idle count = fleet is over-provisioned for current demand.',
    decreases: 'Low idle count + high serving = fleet is fully utilized - consider increasing fleet size.',
    target: '#bottom-bar',
    placement: 'top',
    category: 'metric',
  },
  {
    id: 'kpi-wait',
    icon: '⏱️',
    title: 'Avg Wait Time',
    description:
      'Average time (seconds) a passenger waits for a vehicle to arrive. The most important service quality metric.',
    increases:
      'Increases when: fleet is too small, demand spikes (rush hour/rain), high surge discouraging supply.',
    decreases: 'Decreases when: fleet size increases, off-peak hours, good weather, low demand zones.',
    target: '#kpi-waittime',
    placement: 'bottom',
    category: 'metric',
  },
  {
    id: 'kpi-revenue',
    icon: '💰',
    title: 'Revenue',
    description:
      'Total revenue generated per simulation cycle. Calculated as: trips completed x base fare x surge multiplier.',
    increases: 'Increases with: higher surge, more completed trips, commercial zone demand, rain (more rides).',
    decreases:
      'Decreases when: high idle fleet (cost without trips), surge too high (kills demand), low fleet utilization.',
    target: '#kpi-revenue',
    placement: 'bottom',
    category: 'metric',
  },
  {
    id: 'kpi-congestion',
    icon: '🚦',
    title: 'Congestion Index',
    description:
      'Measures overall traffic density across city roads. 0% = empty roads, 100% = gridlock. Affects all vehicle speeds.',
    increases: 'Increases with: rush hours, large fleet, rain/storm, high demand weights.',
    decreases: 'Decreases with: off-peak hours, reduced fleet, clear weather, lower demand.',
    target: '#kpi-congestion',
    placement: 'bottom',
    category: 'metric',
  },
  {
    id: 'analytics',
    icon: '📈',
    title: 'Analytics Dashboard',
    description:
      'Opens the full analytics panel with historical charts. Track how your decisions affect metrics over time - congestion trends, revenue graphs, zone demand heatmaps.',
    increases: 'Use this to spot patterns: does revenue drop every time congestion exceeds 70%?',
    decreases: 'Look for: wait time spikes after fleet size drops, revenue correlation with surge settings.',
    target: '#btn-analytics',
    placement: 'bottom',
    category: 'analytics',
  },
  {
    id: 'done',
    icon: '🎯',
    title: "You're Ready!",
    description:
      'The city is alive and waiting. Tweak the controls, watch the ripple effects, and find the optimal balance between cost, coverage, and revenue. Good luck, City Manager.',
    target: 'center',
    placement: 'center',
    category: 'welcome',
  },
]

export const TOUR_KEY = 'cityflow_tour_done'

export const hasDoneTour = () => {
  try {
    return !!localStorage.getItem(TOUR_KEY)
  } catch {
    return false
  }
}

export const markTourDone = () => {
  try {
    localStorage.setItem(TOUR_KEY, '1')
  } catch {
    // no-op in restricted storage environments
  }
}
