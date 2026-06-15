import { create } from 'zustand';
import { v4 as uuidv4 } from 'uuid';
import type {
  RoadConfig, Vehicle, Trajectory, ToolMode, EditorSelection,
  AnimationState, CollisionEvent, TextElement, MarkerElement, ProjectData,
  RoadTemplate, VehicleType, PathPoint,
} from '../types';

const VEHICLE_DEFAULTS: Record<VehicleType, { width: number; height: number; color: string; label: string }> = {
  'car':           { width: 28, height: 58, color: '#3b82f6', label: 'A车' },
  'suv':           { width: 30, height: 60, color: '#10b981', label: 'B车' },
  'truck':         { width: 34, height: 64, color: '#f59e0b', label: 'C车' },
  'bus':           { width: 34, height: 88, color: '#8b5cf6', label: 'D车' },
  'construction':  { width: 38, height: 82, color: '#f97316', label: 'E车' },
  'electric-bike': { width: 18, height: 46, color: '#06b6d4', label: 'F车' },
  'motorcycle':    { width: 22, height: 48, color: '#ec4899', label: 'G车' },
  'bicycle':       { width: 18, height: 44, color: '#84cc16', label: 'H车' },
  'pedestrian':    { width: 22, height: 34, color: '#ef4444', label: '行人' },
  'animal':        { width: 34, height: 34, color: '#a855f7', label: '动物' },
  'obstacle':      { width: 18, height: 32, color: '#6b7280', label: '障碍物' },
};

const ROAD_DEFAULTS: Record<RoadTemplate, { length: number }> = {
  'straight':   { length: 500 },
  'cross':      { length: 500 },
  't-junction': { length: 500 },
  'roundabout': { length: 360 },
  'curve':      { length: 460 },
};

function nextVehicleLabel(type: VehicleType, existing: string[]): string {
  if (type === 'pedestrian' || type === 'animal' || type === 'obstacle') {
    return VEHICLE_DEFAULTS[type].label;
  }
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  for (const ch of letters) {
    const candidate = `${ch}车`;
    if (!existing.includes(candidate)) return candidate;
  }
  return `${existing.length + 1}号车`;
}

interface EditorState {
  toolMode: ToolMode;
  setToolMode: (mode: ToolMode) => void;

  selection: EditorSelection | null;
  setSelection: (sel: EditorSelection | null) => void;

  // Pending placement state
  pendingRoadType: RoadTemplate | null;
  pendingVehicleType: VehicleType | null;
  setPendingRoadType: (t: RoadTemplate | null) => void;
  setPendingVehicleType: (t: VehicleType | null) => void;

  // Roads
  roads: RoadConfig[];
  addRoad: (template: RoadTemplate, x?: number, y?: number) => string;
  updateRoad: (id: string, updates: Partial<RoadConfig>) => void;
  removeRoad: (id: string) => void;

  // Vehicles
  vehicles: Vehicle[];
  addVehicle: (type: VehicleType, x?: number, y?: number) => string;
  updateVehicle: (id: string, updates: Partial<Vehicle>) => void;
  removeVehicle: (id: string) => void;
  copyVehicle: (id: string) => string;

  // Trajectories
  trajectories: Trajectory[];
  addTrajectory: (vehicleId: string) => string;
  updateTrajectory: (id: string, updates: Partial<Trajectory>) => void;
  removeTrajectory: (id: string) => void;
  addPathPoint: (trajectoryId: string, point: PathPoint) => void;
  updatePathPoint: (trajectoryId: string, index: number, point: Partial<PathPoint>) => void;
  removePathPoint: (trajectoryId: string, index: number) => void;

  // Texts
  texts: TextElement[];
  addText: (x: number, y: number) => string;
  updateText: (id: string, updates: Partial<TextElement>) => void;
  removeText: (id: string) => void;

  // Markers
  markers: MarkerElement[];
  addMarker: (x: number, y: number) => string;
  updateMarker: (id: string, updates: Partial<MarkerElement>) => void;
  removeMarker: (id: string) => void;

  // Animation
  animationState: AnimationState;
  animationSpeed: number;
  animationProgress: number;
  collisions: CollisionEvent[];
  setAnimationState: (s: AnimationState) => void;
  setAnimationSpeed: (s: number) => void;
  setAnimationProgress: (p: number) => void;
  addCollision: (c: CollisionEvent) => void;
  clearCollisions: () => void;
  initialPositions: Map<string, { x: number; y: number; rotation: number }>;
  saveInitialPositions: () => void;
  restoreInitialPositions: () => void;

  // Canvas
  canvasWidth: number;
  canvasHeight: number;
  zoom: number;
  panX: number;
  panY: number;
  setZoom: (z: number) => void;
  setPan: (x: number, y: number) => void;

  // Project
  exportProject: () => ProjectData;
  importProject: (data: ProjectData) => void;
  clearProject: () => void;
}

export const useEditorStore = create<EditorState>((set, get) => ({
  toolMode: 'select',
  setToolMode: (mode) => set({
    toolMode: mode,
    pendingRoadType: null,
    pendingVehicleType: null,
  }),

  selection: null,
  setSelection: (sel) => set({ selection: sel }),

  pendingRoadType: null,
  pendingVehicleType: null,
  setPendingRoadType: (t) => set({ pendingRoadType: t, toolMode: 'road' }),
  setPendingVehicleType: (t) => set({ pendingVehicleType: t, toolMode: 'vehicle' }),

  // Roads
  roads: [],
  addRoad: (template, x, y) => {
    const id = uuidv4();
    const d = ROAD_DEFAULTS[template];
    const count = get().roads.length;
    const road: RoadConfig = {
      id, template,
      x: x ?? 500 + count * 100,
      y: y ?? 400 + count * 60,
      rotation: 0,
      laneCount: 2,
      crossLaneCount: 2,
      divider: 'double-yellow',
      leftEdge: 'none',
      rightEdge: 'none',
      surface: 'asphalt',
      hasTrafficLights: false,
      edgeSign: 'none',
      length: d.length,
    };
    set((s) => ({ roads: [...s.roads, road], pendingRoadType: null, toolMode: 'select' }));
    return id;
  },
  updateRoad: (id, updates) => {
    set((s) => ({
      roads: s.roads.map((r) => (r.id === id ? { ...r, ...updates } : r)),
    }));
  },
  removeRoad: (id) => {
    set((s) => ({
      roads: s.roads.filter((r) => r.id !== id),
      selection: s.selection?.id === id ? null : s.selection,
    }));
  },

  // Vehicles
  vehicles: [],
  addVehicle: (type, x, y) => {
    const id = uuidv4();
    const d = VEHICLE_DEFAULTS[type];
    const existing = get().vehicles.map((v) => v.label);
    const label = nextVehicleLabel(type, existing);
    const vehicle: Vehicle = {
      id, type,
      x: x ?? 500 + Math.random() * 80,
      y: y ?? 400 + Math.random() * 80,
      rotation: 0, scale: 1,
      color: d.color, label,
      width: d.width, height: d.height,
    };
    set((s) => ({ vehicles: [...s.vehicles, vehicle], pendingVehicleType: null, toolMode: 'select' }));
    return id;
  },
  updateVehicle: (id, updates) => {
    set((s) => ({
      vehicles: s.vehicles.map((v) => (v.id === id ? { ...v, ...updates } : v)),
      trajectories: updates.color
        ? s.trajectories.map((t) => (t.vehicleId === id ? { ...t, color: updates.color! } : t))
        : s.trajectories,
    }));
  },
  removeVehicle: (id) => {
    set((s) => ({
      vehicles: s.vehicles.filter((v) => v.id !== id),
      trajectories: s.trajectories.filter((t) => t.vehicleId !== id),
      selection: s.selection?.id === id ? null : s.selection,
    }));
  },
  copyVehicle: (id) => {
    const v = get().vehicles.find((v) => v.id === id);
    if (!v) return '';
    const newId = uuidv4();
    const existing = get().vehicles.map((x) => x.label);
    const newV: Vehicle = {
      ...v, id: newId,
      x: v.x + 30, y: v.y + 30,
      label: nextVehicleLabel(v.type, existing),
    };
    set((s) => ({ vehicles: [...s.vehicles, newV] }));
    return newId;
  },

  // Trajectories
  trajectories: [],
  addTrajectory: (vehicleId) => {
    const vehicle = get().vehicles.find((v) => v.id === vehicleId);
    const id = uuidv4();
    const t: Trajectory = {
      id, vehicleId,
      points: [{ x: vehicle?.x ?? 500, y: vehicle?.y ?? 400 }],
      style: 'solid', arrow: 'single',
      motion: 'forward',
      lineWidth: 3,
      color: vehicle?.color ?? '#3b82f6',
    };
    set((s) => ({ trajectories: [...s.trajectories, t] }));
    return id;
  },
  updateTrajectory: (id, updates) => {
    set((s) => ({
      trajectories: s.trajectories.map((t) => (t.id === id ? { ...t, ...updates } : t)),
    }));
  },
  removeTrajectory: (id) => {
    set((s) => ({
      trajectories: s.trajectories.filter((t) => t.id !== id),
      selection: s.selection?.id === id ? null : s.selection,
    }));
  },
  addPathPoint: (trajectoryId, point) => {
    set((s) => ({
      trajectories: s.trajectories.map((t) =>
        t.id === trajectoryId ? { ...t, points: [...t.points, point] } : t
      ),
    }));
  },
  updatePathPoint: (trajectoryId, index, point) => {
    set((s) => ({
      trajectories: s.trajectories.map((t) =>
        t.id === trajectoryId
          ? { ...t, points: t.points.map((p, i) => (i === index ? { ...p, ...point } : p)) }
          : t
      ),
    }));
  },
  removePathPoint: (trajectoryId, index) => {
    set((s) => ({
      trajectories: s.trajectories.map((t) =>
        t.id === trajectoryId
          ? { ...t, points: t.points.filter((_, i) => i !== index) }
          : t
      ),
    }));
  },

  // Texts
  texts: [],
  addText: (x, y) => {
    const id = uuidv4();
    const te: TextElement = { id, x, y, text: '文字', fontSize: 16, color: '#000000', rotation: 0 };
    set((s) => ({ texts: [...s.texts, te] }));
    return id;
  },
  updateText: (id, updates) => {
    set((s) => ({
      texts: s.texts.map((t) => (t.id === id ? { ...t, ...updates } : t)),
    }));
  },
  removeText: (id) => {
    set((s) => ({
      texts: s.texts.filter((t) => t.id !== id),
      selection: s.selection?.id === id ? null : s.selection,
    }));
  },

  // Markers
  markers: [],
  addMarker: (x, y) => {
    const id = uuidv4();
    const m: MarkerElement = { id, x, y, type: 'cross', color: '#ef4444', size: 20 };
    set((s) => ({ markers: [...s.markers, m] }));
    return id;
  },
  updateMarker: (id, updates) => {
    set((s) => ({
      markers: s.markers.map((m) => (m.id === id ? { ...m, ...updates } : m)),
    }));
  },
  removeMarker: (id) => {
    set((s) => ({
      markers: s.markers.filter((m) => m.id !== id),
      selection: s.selection?.id === id ? null : s.selection,
    }));
  },

  // Animation
  animationState: 'idle',
  animationSpeed: 1,
  animationProgress: 0,
  collisions: [],
  initialPositions: new Map(),
  setAnimationState: (st) => set({ animationState: st }),
  setAnimationSpeed: (sp) => set({ animationSpeed: sp }),
  setAnimationProgress: (p) => set({ animationProgress: p }),
  addCollision: (c) => set((s) => ({ collisions: [...s.collisions, c] })),
  clearCollisions: () => set({ collisions: [] }),
  saveInitialPositions: () => {
    const map = new Map<string, { x: number; y: number; rotation: number }>();
    get().vehicles.forEach((v) => map.set(v.id, { x: v.x, y: v.y, rotation: v.rotation }));
    set({ initialPositions: map });
  },
  restoreInitialPositions: () => {
    const map = get().initialPositions;
    set((s) => ({
      vehicles: s.vehicles.map((v) => {
        const p = map.get(v.id);
        return p ? { ...v, x: p.x, y: p.y, rotation: p.rotation } : v;
      }),
      animationState: 'idle',
      animationProgress: 0,
      collisions: [],
    }));
  },

  // Canvas
  canvasWidth: 1200,
  canvasHeight: 800,
  zoom: 1,
  panX: 0,
  panY: 0,
  setZoom: (z) => set({ zoom: Math.max(0.1, Math.min(5, z)) }),
  setPan: (x, y) => set({ panX: x, panY: y }),

  // Project
  exportProject: () => {
    const s = get();
    return {
      roads: s.roads,
      vehicles: s.vehicles,
      trajectories: s.trajectories,
      texts: s.texts,
      markers: s.markers,
      canvasWidth: s.canvasWidth,
      canvasHeight: s.canvasHeight,
    };
  },
  importProject: (data) => {
    set({
      roads: data.roads.map((r) => ({
        ...r,
        surface: r.surface ?? 'asphalt',
        hasTrafficLights: r.hasTrafficLights ?? false,
        edgeSign: r.edgeSign ?? 'none',
      })),
      vehicles: data.vehicles,
      trajectories: data.trajectories.map((t) => ({
        ...t,
        motion: t.motion ?? 'forward',
      })),
      texts: data.texts || [],
      markers: data.markers || [],
      canvasWidth: data.canvasWidth,
      canvasHeight: data.canvasHeight,
      selection: null,
      animationState: 'idle',
      animationProgress: 0,
      collisions: [],
    });
  },
  clearProject: () => {
    set({
      roads: [],
      vehicles: [],
      trajectories: [],
      texts: [],
      markers: [],
      selection: null,
      animationState: 'idle',
      animationProgress: 0,
      collisions: [],
    });
  },
}));
