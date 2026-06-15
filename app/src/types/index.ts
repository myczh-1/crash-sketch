// Road types
export type RoadTemplate = 'straight' | 'cross' | 't-junction' | 'roundabout' | 'curve';
export type LaneDirection = 'left' | 'straight' | 'right' | 'u-turn' | 'bus' | 'bike';
export type DividerType =
  | 'none'
  | 'white-dashed' | 'white-solid'
  | 'single-yellow' | 'double-yellow'
  | 'green-belt' | 'guardrail';
export type EdgeType = 'none' | 'bike-lane' | 'fence' | 'sidewalk';
export type RoadSurface = 'asphalt' | 'dirt';
export type RoadEdgeSign = 'none' | 'yield';

export interface RoadConfig {
  id: string;
  template: RoadTemplate;
  x: number;
  y: number;
  rotation: number;
  laneCount: number;        // lanes per direction (horizontal for cross/T)
  crossLaneCount?: number;  // vertical lanes for cross/T-junction (defaults to laneCount)
  divider: DividerType;
  leftEdge: EdgeType;       // left/top edge of road
  rightEdge: EdgeType;      // right/bottom edge of road
  surface: RoadSurface;
  hasTrafficLights: boolean;
  edgeSign: RoadEdgeSign;
  length: number;
}

// Vehicle types
export type VehicleType =
  | 'car' | 'suv' | 'truck' | 'bus' | 'construction'
  | 'electric-bike' | 'motorcycle' | 'bicycle'
  | 'pedestrian' | 'animal' | 'obstacle';

export interface Vehicle {
  id: string;
  type: VehicleType;
  x: number;
  y: number;
  rotation: number;
  scale: number;
  color: string;
  label: string;
  width: number;
  height: number;
}

// Trajectory types
export interface PathPoint {
  x: number;
  y: number;
  cp1x?: number;
  cp1y?: number;
  cp2x?: number;
  cp2y?: number;
}

export type PathStyle = 'solid' | 'dashed';
export type ArrowType = 'none' | 'single' | 'double';
export type MotionDirection = 'forward' | 'reverse';

export interface Trajectory {
  id: string;
  vehicleId: string;
  points: PathPoint[];
  style: PathStyle;
  arrow: ArrowType;
  motion: MotionDirection;
  lineWidth: number;
  color: string;
}

// Editor state
export type ToolMode = 'select' | 'road' | 'vehicle' | 'trajectory' | 'text' | 'marker';
export type SelectedObjectType = 'road' | 'vehicle' | 'trajectory' | 'text' | 'marker' | null;

export interface EditorSelection {
  type: SelectedObjectType;
  id: string;
}

// Animation
export type AnimationState = 'idle' | 'playing' | 'paused' | 'finished';

export interface CollisionEvent {
  vehicleAId: string;
  vehicleBId: string;
  x: number;
  y: number;
  time: number;
}

// Text & Marker
export interface TextElement {
  id: string;
  x: number;
  y: number;
  text: string;
  fontSize: number;
  color: string;
  rotation: number;
}

export type MarkerType = 'cross' | 'star' | 'circle' | 'arrow';

export interface MarkerElement {
  id: string;
  x: number;
  y: number;
  type: MarkerType;
  color: string;
  size: number;
}

// Export
export interface ProjectData {
  roads: RoadConfig[];
  vehicles: Vehicle[];
  trajectories: Trajectory[];
  texts: TextElement[];
  markers: MarkerElement[];
  canvasWidth: number;
  canvasHeight: number;
}
