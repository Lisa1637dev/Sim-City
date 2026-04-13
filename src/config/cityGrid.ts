export type NodeId = string;
export type ZoneId = string;

export type RoadNode = {
  id: NodeId;
  x: number;
  z: number;
  zoneId: ZoneId | null;
};

export type RoadGraph = {
  nodes: Record<NodeId, RoadNode>;
  adjacency: Record<NodeId, NodeId[]>;
};

export const ROAD_GRAPH: RoadGraph = {
  nodes: {
    // Residential area � NW, large sparse blocks
    'n_r1': { id: 'n_r1', x: -420, z: -320, zoneId: 'zone_residential' },
    'n_r2': { id: 'n_r2', x: -150, z: -320, zoneId: null },
    'n_r3': { id: 'n_r3', x: -420, z: -120, zoneId: 'zone_suburb' },
    'n_r4': { id: 'n_r4', x: -150, z: -120, zoneId: 'zone_midtown' },

    // Business district � NE, tight dense grid
    'n_b1': { id: 'n_b1', x:  120, z: -320, zoneId: 'zone_office' },
    'n_b2': { id: 'n_b2', x:  320, z: -320, zoneId: null },
    'n_b3': { id: 'n_b3', x:  120, z: -180, zoneId: 'zone_plaza' },
    'n_b4': { id: 'n_b4', x:  320, z: -180, zoneId: 'zone_commercial' },
    'n_b5': { id: 'n_b5', x:  120, z:  -50, zoneId: 'zone_tech' },
    'n_b6': { id: 'n_b6', x:  320, z:  -50, zoneId: null },

    // Main boulevard � horizontal artery through center
    'n_m1': { id: 'n_m1', x: -420, z:   60, zoneId: null },
    'n_m2': { id: 'n_m2', x: -150, z:   60, zoneId: 'zone_boulevard_w' },
    'n_m3': { id: 'n_m3', x:  120, z:   60, zoneId: 'zone_boulevard_e' },
    'n_m4': { id: 'n_m4', x:  320, z:   60, zoneId: null },
    'n_m5': { id: 'n_m5', x:  480, z:   60, zoneId: 'zone_hub' },

    // Commercial strip � south
    'n_c1': { id: 'n_c1', x: -150, z:  260, zoneId: 'zone_office_east' },
    'n_c2': { id: 'n_c2', x:  120, z:  260, zoneId: 'zone_market' },
    'n_c3': { id: 'n_c3', x:  320, z:  260, zoneId: null },
  },
  adjacency: {
    'n_r1': ['n_r2', 'n_r3'],
    'n_r2': ['n_r1', 'n_r4', 'n_b1'],
    'n_r3': ['n_r1', 'n_r4', 'n_m1'],
    'n_r4': ['n_r2', 'n_r3', 'n_m2'],

    'n_b1': ['n_r2', 'n_b2', 'n_b3'],
    'n_b2': ['n_b1', 'n_b4'],
    'n_b3': ['n_b1', 'n_b4', 'n_b5'],
    'n_b4': ['n_b2', 'n_b3', 'n_b6'],
    'n_b5': ['n_b3', 'n_b6', 'n_m3'],
    'n_b6': ['n_b4', 'n_b5', 'n_m4'],

    'n_m1': ['n_r3', 'n_m2'],
    'n_m2': ['n_m1', 'n_m3', 'n_r4', 'n_c1'],
    'n_m3': ['n_m2', 'n_m4', 'n_b5', 'n_c2'],
    'n_m4': ['n_m3', 'n_m5', 'n_b6', 'n_c3'],
    'n_m5': ['n_m4'],

    'n_c1': ['n_m2', 'n_c2'],
    'n_c2': ['n_c1', 'n_c3', 'n_m3'],
    'n_c3': ['n_c2', 'n_m4'],
  }
};

export const ZONES = {
  zone_residential: { id: 'zone_residential', type: 'residential' as const, nodeId: 'n_r1' },
  zone_office:      { id: 'zone_office',      type: 'office'      as const, nodeId: 'n_b1' },
  zone_office_east: { id: 'zone_office_east', type: 'office'      as const, nodeId: 'n_c1' },
  zone_suburb:      { id: 'zone_suburb',      type: 'residential' as const, nodeId: 'n_r3' },
  zone_midtown:     { id: 'zone_midtown',     type: 'residential' as const, nodeId: 'n_r4' },
  zone_plaza:       { id: 'zone_plaza',       type: 'commercial'  as const, nodeId: 'n_b3' },
  zone_tech:        { id: 'zone_tech',        type: 'office'      as const, nodeId: 'n_b5' },
  zone_boulevard_w: { id: 'zone_boulevard_w', type: 'commercial'  as const, nodeId: 'n_m2' },
  zone_boulevard_e: { id: 'zone_boulevard_e', type: 'commercial'  as const, nodeId: 'n_m3' },
  zone_market:      { id: 'zone_market',      type: 'commercial'  as const, nodeId: 'n_c2' },
  zone_hub:         { id: 'zone_hub',         type: 'commercial'  as const, nodeId: 'n_m5' },
  zone_commercial:  { id: 'zone_commercial',  type: 'commercial'  as const, nodeId: 'n_b4' },
};

