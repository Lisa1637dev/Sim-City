import { create } from 'zustand'

export type NodeId = string;
export type ZoneId = string;

export type ZoneState = {
  id: ZoneId;
  type: 'residential' | 'office' | 'commercial';
  nodeId: NodeId;
  position: { x: number; z: number };
  demand: number;
  supply: number;
  inboundVehicles: number;
  congestion: number;
};

export type VehicleState = {
  id: string;
  position: { x: number; z: number };
  currentNodeId: NodeId;
  targetZoneId: ZoneId | null;
  route: NodeId[];
  routeIndex: number;
  state: 'idle' | 'moving' | 'serving';
};

export type KPISnapshot = {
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

export type UISlice = {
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

export type SimSlice = {
  tick: number;
  zones: Record<ZoneId, ZoneState>;
  vehicles: Record<string, VehicleState>;
  kpis: KPISnapshot;
};

export type SimStore = {
  ui: UISlice;
  sim: SimSlice;
  setUI: (partial: Partial<UISlice>) => void;
  setDemandWeights: (weights: { residential: number; office: number; commercial: number }) => void;
  updateSim: (partial: Partial<SimSlice>) => void;
  incrementTick: () => void;
};

export const useSimStore = create<SimStore>((set) => ({
  ui: {
    timeOfDay: 8,
    isRaining: false,
    vehicleCount: 20,
    surgeMultiplier: 1,
    demandWeights: { residential: 33, office: 34, commercial: 33 },
  },
  sim: {
    tick: 0,
    zones: {
      zone_residential: {
        id: 'zone_residential', type: 'residential', nodeId: 'n_r1',
        position: { x: -420, z: -320 },
        demand: 10, supply: 0, inboundVehicles: 0, congestion: 0
      },
      zone_office: {
        id: 'zone_office', type: 'office', nodeId: 'n_b1',
        position: { x: 120, z: -320 },
        demand: 8, supply: 0, inboundVehicles: 0, congestion: 0
      },
      zone_office_east: {
        id: 'zone_office_east', type: 'office', nodeId: 'n_c1',
        position: { x: -150, z: 260 },
        demand: 6, supply: 0, inboundVehicles: 0, congestion: 0
      },
      zone_suburb: {
        id: 'zone_suburb', type: 'residential', nodeId: 'n_r3',
        position: { x: -420, z: -120 },
        demand: 6, supply: 0, inboundVehicles: 0, congestion: 0
      },
      zone_midtown: {
        id: 'zone_midtown', type: 'residential', nodeId: 'n_r4',
        position: { x: -150, z: -120 },
        demand: 7, supply: 0, inboundVehicles: 0, congestion: 0
      },
      zone_plaza: {
        id: 'zone_plaza', type: 'commercial', nodeId: 'n_b3',
        position: { x: 120, z: -180 },
        demand: 5, supply: 0, inboundVehicles: 0, congestion: 0
      },
      zone_tech: {
        id: 'zone_tech', type: 'office', nodeId: 'n_b5',
        position: { x: 120, z: -50 },
        demand: 8, supply: 0, inboundVehicles: 0, congestion: 0
      },
      zone_boulevard_w: {
        id: 'zone_boulevard_w', type: 'commercial', nodeId: 'n_m2',
        position: { x: -150, z: 60 },
        demand: 4, supply: 0, inboundVehicles: 0, congestion: 0
      },
      zone_boulevard_e: {
        id: 'zone_boulevard_e', type: 'commercial', nodeId: 'n_m3',
        position: { x: 120, z: 60 },
        demand: 4, supply: 0, inboundVehicles: 0, congestion: 0
      },
      zone_market: {
        id: 'zone_market', type: 'commercial', nodeId: 'n_c2',
        position: { x: 120, z: 260 },
        demand: 6, supply: 0, inboundVehicles: 0, congestion: 0
      },
      zone_hub: {
        id: 'zone_hub', type: 'commercial', nodeId: 'n_m5',
        position: { x: 480, z: 60 },
        demand: 7, supply: 0, inboundVehicles: 0, congestion: 0
      },
      zone_commercial: {
        id: 'zone_commercial', type: 'commercial', nodeId: 'n_b4',
        position: { x: 320, z: -180 },
        demand: 5, supply: 0, inboundVehicles: 0, congestion: 0
      }
    },
    vehicles: {},
    kpis: {
      totalRides: 0,
      fulfillmentRate: 0,
      avgWaitTime: 0,
      avgPrice: 0,
      avgCongestion: 0,
      activeVehicles: 0,
      movingVehicles: 0,
      servingVehicles: 0,
      idleVehicles: 0,
    },
  },
  setUI: (partial) =>
    set((state) => ({
      ui: { ...state.ui, ...partial },
    })),
  setDemandWeights: (weights) =>
    set((state) => ({
      ui: { ...state.ui, demandWeights: weights },
    })),
  updateSim: (partial) =>
    set((state) => ({
      sim: { ...state.sim, ...partial },
    })),
  incrementTick: () =>
    set((state) => ({
      sim: {
        ...state.sim,
        tick: state.sim.tick + 1,
      },
    })),
}));

export const getSimState = () => useSimStore.getState();
