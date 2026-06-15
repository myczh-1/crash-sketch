import { useRef, useCallback, useEffect, useState } from 'react';
import { Group, Rect, Circle, Line, Text, RegularPolygon, Image as KonvaImage } from 'react-konva';
import type Konva from 'konva';
import { useEditorStore } from '../../store/editorStore';
import type { Vehicle, VehicleType } from '../../types';

const assetPath = (path: string) => `${import.meta.env.BASE_URL}${path}`;

const TRAFFIC_SPRITES: Record<VehicleType, string> = {
  car: assetPath('sprites/traffic/car.png'),
  suv: assetPath('sprites/traffic/suv.png'),
  truck: assetPath('sprites/traffic/truck.png'),
  bus: assetPath('sprites/traffic/bus.png'),
  construction: assetPath('sprites/traffic/construction.png'),
  'electric-bike': assetPath('sprites/traffic/electric-bike.png'),
  motorcycle: assetPath('sprites/traffic/motorcycle.png'),
  bicycle: assetPath('sprites/traffic/bicycle.png'),
  pedestrian: assetPath('sprites/traffic/pedestrian.png'),
  animal: assetPath('sprites/traffic/animal.png'),
  obstacle: assetPath('sprites/traffic/obstacle.png'),
};

const spriteCache = new Map<string, HTMLImageElement>();

function useTrafficSprite(src: string) {
  const [image, setImage] = useState<HTMLImageElement | null>(() => spriteCache.get(src) ?? null);

  useEffect(() => {
    const cached = spriteCache.get(src);
    if (cached) {
      setImage(cached);
      return;
    }

    let cancelled = false;
    const img = new window.Image();
    img.onload = () => {
      if (cancelled) return;
      spriteCache.set(src, img);
      setImage(img);
    };
    img.src = src;

    return () => {
      cancelled = true;
    };
  }, [src]);

  return image;
}

function VehicleSprite({ vehicle }: { vehicle: Vehicle }) {
  const w = vehicle.width * vehicle.scale;
  const h = vehicle.height * vehicle.scale;
  const image = useTrafficSprite(TRAFFIC_SPRITES[vehicle.type]);

  if (!image) {
    return <>{vehicleShape(vehicle.type, w, h, vehicle.color)}</>;
  }

  return (
    <>
      <VehicleColorFill vehicle={vehicle} width={w} height={h} />
      <KonvaImage
        image={image}
        x={-w / 2}
        y={-h / 2}
        width={w}
        height={h}
        listening={false}
        perfectDrawEnabled={false}
      />
    </>
  );
}

function VehicleColorFill({ vehicle, width: w, height: h }: { vehicle: Vehicle; width: number; height: number }) {
  switch (vehicle.type) {
    case 'car':
    case 'suv':
      return (
        <Rect
          x={-w * 0.32}
          y={-h * 0.43}
          width={w * 0.64}
          height={h * 0.86}
          fill={vehicle.color}
          cornerRadius={w * 0.22}
          listening={false}
        />
      );
    case 'truck':
    case 'construction':
      return (
        <Rect
          x={-w * 0.33}
          y={-h * 0.42}
          width={w * 0.66}
          height={h * 0.84}
          fill={vehicle.color}
          cornerRadius={w * 0.08}
          listening={false}
        />
      );
    case 'bus':
      return (
        <Rect
          x={-w * 0.34}
          y={-h * 0.43}
          width={w * 0.68}
          height={h * 0.86}
          fill={vehicle.color}
          cornerRadius={w * 0.12}
          listening={false}
        />
      );
    default:
      return null;
  }
}

/* ── Vehicle shapes — each type is visually distinct ── */

function vehicleShape(type: VehicleType, w: number, h: number, color: string): React.ReactNode[] {
  const n: React.ReactNode[] = [];

  switch (type) {
    case 'pedestrian':
      // Top-down person: circle head + body + arms
      n.push(
        <Circle key="head" x={0} y={-4} radius={4} fill={color} />,
        <Rect key="body" x={-4} y={0} width={8} height={10} fill={color} cornerRadius={3} />,
        <Line key="larm" points={[-4, 2, -8, 6]} stroke={color} strokeWidth={2.5} lineCap="round" />,
        <Line key="rarm" points={[4, 2, 8, 6]} stroke={color} strokeWidth={2.5} lineCap="round" />,
      );
      break;

    case 'animal':
      n.push(
        <Rect key="body" x={-w / 2} y={-h / 2} width={w} height={h} fill={color} cornerRadius={h * 0.4} />,
        <Circle key="head" x={w / 2 - 1} y={0} radius={h * 0.35} fill={color} />,
        <Circle key="eye" x={w / 2 + 2} y={-2} radius={1.5} fill="#fff" />,
        <Line key="tail" points={[-w / 2, 0, -w / 2 - 5, -3]} stroke={color} strokeWidth={2} lineCap="round" />,
      );
      break;

    case 'obstacle':
      n.push(
        <Rect key="body" x={-w / 2} y={-h / 2} width={w} height={h} fill={color} cornerRadius={2} />,
        <Line key="x1" points={[-w / 2 + 3, -h / 2 + 3, w / 2 - 3, h / 2 - 3]} stroke="#fff" strokeWidth={2} />,
        <Line key="x2" points={[w / 2 - 3, -h / 2 + 3, -w / 2 + 3, h / 2 - 3]} stroke="#fff" strokeWidth={2} />,
      );
      break;

    case 'bicycle': {
      const wr = h * 0.4;
      n.push(
        <Circle key="wf" x={w * 0.35} y={0} radius={wr} stroke="#333" strokeWidth={2} fill="transparent" />,
        <Circle key="wr" x={-w * 0.35} y={0} radius={wr} stroke="#333" strokeWidth={2} fill="transparent" />,
        <Line key="frame" points={[-w * 0.35, 0, w * 0.35, 0]} stroke={color} strokeWidth={3} lineCap="round" />,
        <Line key="hbar" points={[w * 0.35, -h * 0.4, w * 0.35, h * 0.4]} stroke="#555" strokeWidth={2} lineCap="round" />,
        <Rect key="seat" x={-w * 0.15} y={-2.5} width={5} height={5} fill="#333" cornerRadius={1} />,
      );
      break;
    }

    case 'electric-bike': {
      const wr = h * 0.35;
      n.push(
        <Circle key="wf" x={w * 0.35} y={0} radius={wr} stroke="#333" strokeWidth={2} fill="transparent" />,
        <Circle key="wr" x={-w * 0.35} y={0} radius={wr} stroke="#333" strokeWidth={2} fill="transparent" />,
        <Rect key="deck" x={-w * 0.3} y={-h * 0.25} width={w * 0.6} height={h * 0.5} fill={color} cornerRadius={3} />,
        <Line key="hbar" points={[w * 0.35, -h * 0.4, w * 0.35, h * 0.4]} stroke="#555" strokeWidth={2} lineCap="round" />,
        <Rect key="seat" x={-w * 0.1} y={-3} width={6} height={4} fill="#333" cornerRadius={1} />,
        <Rect key="battery" x={-w * 0.25} y={h * 0.15} width={w * 0.3} height={3} fill="#fbbf24" cornerRadius={1} />,
      );
      break;
    }

    case 'motorcycle': {
      const wr = h * 0.38;
      n.push(
        <Circle key="wf" x={w * 0.35} y={0} radius={wr} stroke="#333" strokeWidth={2.5} fill="transparent" />,
        <Circle key="wr" x={-w * 0.35} y={0} radius={wr} stroke="#333" strokeWidth={2.5} fill="transparent" />,
        <Rect key="tank" x={-w * 0.15} y={-h * 0.3} width={w * 0.35} height={h * 0.6} fill={color} cornerRadius={4} />,
        <Line key="hbar" points={[w * 0.35, -h * 0.45, w * 0.35, h * 0.45]} stroke="#444" strokeWidth={2.5} lineCap="round" />,
        <Rect key="seat" x={-w * 0.3} y={-2} width={w * 0.2} height={4} fill="#333" cornerRadius={2} />,
        <Rect key="fender" x={w * 0.25} y={-h * 0.15} width={w * 0.15} height={h * 0.3} fill={color} cornerRadius={2} />,
      );
      break;
    }

    case 'car': {
      // Compact sedan — low, wide
      const bw = w * 0.9;
      const bh = h * 0.65;
      n.push(
        <Rect key="body" x={-bw / 2} y={-bh / 2} width={bw} height={bh} fill={color} cornerRadius={bh * 0.3} />,
        // Windshield
        <Line key="ws" points={[-bw * 0.15, -bh / 2 + 2, bw * 0.15, -bh / 2 + 2, bw * 0.12, -bh / 2 + 7, -bw * 0.12, -bh / 2 + 7]}
          closed fill="rgba(180,220,255,0.6)" stroke="rgba(255,255,255,0.4)" strokeWidth={0.5} />,
        // Rear window
        <Line key="rw" points={[-bw * 0.12, bh / 2 - 7, bw * 0.12, bh / 2 - 7, bw * 0.1, bh / 2 - 3, -bw * 0.1, bh / 2 - 3]}
          closed fill="rgba(180,220,255,0.4)" />,
        // Headlights
        <Circle key="hl-l" x={-bw * 0.3} y={-bh / 2 + 1} radius={2} fill="#fef3c7" />,
        <Circle key="hl-r" x={bw * 0.3} y={-bh / 2 + 1} radius={2} fill="#fef3c7" />,
        // Taillights
        <Rect key="tl-l" x={-bw * 0.35} y={bh / 2 - 3} width={5} height={2.5} fill="#ef4444" cornerRadius={1} />,
        <Rect key="tl-r" x={bw * 0.3 - 1} y={bh / 2 - 3} width={5} height={2.5} fill="#ef4444" cornerRadius={1} />,
        // Wheels
        <Rect key="wh-fl" x={-bw / 2 - 2} y={-bh * 0.3} width={4} height={6} fill="#1f2937" rx={1} />,
        <Rect key="wh-fr" x={bw / 2 - 2} y={-bh * 0.3} width={4} height={6} fill="#1f2937" rx={1} />,
        <Rect key="wh-rl" x={-bw / 2 - 2} y={bh * 0.15} width={4} height={6} fill="#1f2937" rx={1} />,
        <Rect key="wh-rr" x={bw / 2 - 2} y={bh * 0.15} width={4} height={6} fill="#1f2937" rx={1} />,
      );
      break;
    }

    case 'suv': {
      // Taller, boxier
      const bw = w * 0.88;
      const bh = h * 0.7;
      n.push(
        <Rect key="body" x={-bw / 2} y={-bh / 2} width={bw} height={bh} fill={color} cornerRadius={bh * 0.2} />,
        // Roof rails
        <Line key="rr-l" points={[-bw * 0.35, -bh / 2 - 1, -bw * 0.35, bh / 2 - 3]} stroke="rgba(0,0,0,0.2)" strokeWidth={1.5} />,
        <Line key="rr-r" points={[bw * 0.35, -bh / 2 - 1, bw * 0.35, bh / 2 - 3]} stroke="rgba(0,0,0,0.2)" strokeWidth={1.5} />,
        // Windshield (larger)
        <Line key="ws" points={[-bw * 0.2, -bh / 2 + 2, bw * 0.2, -bh / 2 + 2, bw * 0.17, -bh / 2 + 9, -bw * 0.17, -bh / 2 + 9]}
          closed fill="rgba(180,220,255,0.6)" />,
        // Rear window
        <Line key="rw" points={[-bw * 0.17, bh / 2 - 9, bw * 0.17, bh / 2 - 9, bw * 0.14, bh / 2 - 3, -bw * 0.14, bh / 2 - 3]}
          closed fill="rgba(180,220,255,0.4)" />,
        // Headlights
        <Rect key="hl-l" x={-bw * 0.35} y={-bh / 2} width={6} height={3} fill="#fef3c7" cornerRadius={1} />,
        <Rect key="hl-r" x={bw * 0.35 - 6} y={-bh / 2} width={6} height={3} fill="#fef3c7" cornerRadius={1} />,
        // Taillights
        <Rect key="tl-l" x={-bw * 0.35} y={bh / 2 - 3} width={6} height={2.5} fill="#ef4444" cornerRadius={1} />,
        <Rect key="tl-r" x={bw * 0.35 - 6} y={bh / 2 - 3} width={6} height={2.5} fill="#ef4444" cornerRadius={1} />,
        // Wheels (larger)
        <Rect key="wh-fl" x={-bw / 2 - 3} y={-bh * 0.3} width={5} height={8} fill="#1f2937" rx={1} />,
        <Rect key="wh-fr" x={bw / 2 - 2} y={-bh * 0.3} width={5} height={8} fill="#1f2937" rx={1} />,
        <Rect key="wh-rl" x={-bw / 2 - 3} y={bh * 0.12} width={5} height={8} fill="#1f2937" rx={1} />,
        <Rect key="wh-rr" x={bw / 2 - 2} y={bh * 0.12} width={5} height={8} fill="#1f2937" rx={1} />,
      );
      break;
    }

    case 'truck': {
      // Long cab + cargo
      const cabW = w * 0.35;
      const cabH = h * 0.7;
      const cargoW = w * 0.6;
      const cargoH = h * 0.85;
      n.push(
        // Cargo
        <Rect key="cargo" x={-w / 2} y={-cargoH / 2} width={cargoW} height={cargoH} fill={color} cornerRadius={2} stroke="rgba(0,0,0,0.15)" strokeWidth={1} />,
        // Cab
        <Rect key="cab" x={cargoW - w / 2} y={-cabH / 2} width={cabW} height={cabH} fill={color} cornerRadius={cabH * 0.2} />,
        // Cab windshield
        <Rect key="ws" x={cargoW - w / 2 + 2} y={-cabH / 2 + 2} width={cabW - 4} height={cabH * 0.4}
          fill="rgba(180,220,255,0.6)" cornerRadius={2} />,
        // Headlights
        <Rect key="hl-l" x={w / 2 - 4} y={-cabH * 0.25} width={3} height={4} fill="#fef3c7" cornerRadius={1} />,
        <Rect key="hl-r" x={w / 2 - 4} y={cabH * 0.1} width={3} height={4} fill="#fef3c7" cornerRadius={1} />,
        // Taillights
        <Rect key="tl" x={-w / 2} y={-cargoH / 2 + 2} width={3} height={cargoH - 4} fill="#ef4444" cornerRadius={1} />,
        // Wheels (6 wheels)
        <Rect key="wh-fl" x={w / 2 - 2} y={-cabH * 0.25} width={4} height={7} fill="#1f2937" rx={1} />,
        <Rect key="wh-fr" x={w / 2 - 2} y={cabH * 0.1} width={4} height={7} fill="#1f2937" rx={1} />,
        <Rect key="wh-ml" x={-w * 0.1} y={-cargoH / 2 - 2} width={4} height={7} fill="#1f2937" rx={1} />,
        <Rect key="wh-mr" x={-w * 0.1} y={cargoH / 2 - 5} width={4} height={7} fill="#1f2937" rx={1} />,
        <Rect key="wh-rl" x={-w / 2 + 5} y={-cargoH / 2 - 2} width={4} height={7} fill="#1f2937" rx={1} />,
        <Rect key="wh-rr" x={-w / 2 + 5} y={cargoH / 2 - 5} width={4} height={7} fill="#1f2937" rx={1} />,
      );
      break;
    }

    case 'bus': {
      // Long, uniform body
      const bw = w * 0.92;
      const bh = h * 0.75;
      n.push(
        <Rect key="body" x={-bw / 2} y={-bh / 2} width={bw} height={bh} fill={color} cornerRadius={bh * 0.15} />,
        // Windows (row)
        ...Array.from({ length: 5 }, (_, i) => {
          const wx = -bw / 2 + 8 + i * (bw - 16) / 5;
          return <Rect key={`win-${i}`} x={wx} y={-bh / 2 + 3} width={(bw - 20) / 6} height={bh * 0.35}
            fill="rgba(180,220,255,0.6)" cornerRadius={1} />;
        }),
        // Windshield
        <Rect key="ws" x={bw / 2 - 10} y={-bh / 2 + 3} width={7} height={bh - 6}
          fill="rgba(180,220,255,0.7)" cornerRadius={2} />,
        // Headlights
        <Rect key="hl" x={bw / 2 - 2} y={-bh * 0.2} width={2} height={bh * 0.4} fill="#fef3c7" />,
        // Taillights
        <Rect key="tl" x={-bw / 2} y={-bh * 0.25} width={3} height={bh * 0.2} fill="#ef4444" />,
        <Rect key="tl2" x={-bw / 2} y={bh * 0.05} width={3} height={bh * 0.2} fill="#ef4444" />,
        // Wheels
        <Rect key="wh-fl" x={bw / 2 - 8} y={-bh / 2 - 3} width={6} height={5} fill="#1f2937" rx={1} />,
        <Rect key="wh-fr" x={bw / 2 - 8} y={bh / 2 - 2} width={6} height={5} fill="#1f2937" rx={1} />,
        <Rect key="wh-rl" x={-bw / 2 + 5} y={-bh / 2 - 3} width={6} height={5} fill="#1f2937" rx={1} />,
        <Rect key="wh-rr" x={-bw / 2 + 5} y={bh / 2 - 2} width={6} height={5} fill="#1f2937" rx={1} />,
      );
      break;
    }

    case 'construction': {
      // Truck + warning marks
      const cabW = w * 0.35;
      const cabH = h * 0.7;
      const cargoW = w * 0.55;
      const cargoH = h * 0.85;
      n.push(
        <Rect key="cargo" x={-w / 2} y={-cargoH / 2} width={cargoW} height={cargoH} fill={color} cornerRadius={2} />,
        <Rect key="cab" x={cargoW - w / 2} y={-cabH / 2} width={cabW} height={cabH} fill={color} cornerRadius={cabH * 0.2} />,
        <Rect key="ws" x={cargoW - w / 2 + 2} y={-cabH / 2 + 2} width={cabW - 4} height={cabH * 0.4}
          fill="rgba(180,220,255,0.6)" cornerRadius={2} />,
        // Warning stripes
        <Line key="warn1" points={[-w / 2 + 3, -cargoH / 2 + 5, -w / 2 + cargoW - 3, -cargoH / 2 + 5]}
          stroke="#fbbf24" strokeWidth={4} dash={[8, 5]} />,
        <Line key="warn2" points={[-w / 2 + 3, cargoH / 2 - 5, -w / 2 + cargoW - 3, cargoH / 2 - 5]}
          stroke="#fbbf24" strokeWidth={4} dash={[8, 5]} />,
        // Beacon light
        <Circle key="beacon" x={cargoW - w / 2 + cabW / 2} y={-cabH / 2 - 3} radius={3} fill="#f97316" />,
        // Wheels
        <Rect key="wh-fl" x={w / 2 - 2} y={-cabH * 0.25} width={4} height={7} fill="#1f2937" rx={1} />,
        <Rect key="wh-fr" x={w / 2 - 2} y={cabH * 0.1} width={4} height={7} fill="#1f2937" rx={1} />,
        <Rect key="wh-rl" x={-w / 2 + 5} y={-cargoH / 2 - 2} width={4} height={7} fill="#1f2937" rx={1} />,
        <Rect key="wh-rr" x={-w / 2 + 5} y={cargoH / 2 - 5} width={4} height={7} fill="#1f2937" rx={1} />,
      );
      break;
    }
  }

  return n;
}

/* ── Rotation handle ── */

function RotationHandle({ vehicle }: { vehicle: Vehicle }) {
  const updateVehicle = useEditorStore((s) => s.updateVehicle);
  const [dragging, setDragging] = useState(false);

  const handleDist = Math.max(vehicle.width, vehicle.height) * vehicle.scale / 2 + 22;

  const handleDragMove = useCallback((e: Konva.KonvaEventObject<DragEvent>) => {
    e.cancelBubble = true;
    const stage = e.target.getStage();
    if (!stage) return;
    const pointer = stage.getPointerPosition();
    if (!pointer) return;
    const stagePoint = stage.getAbsoluteTransform().copy().invert().point(pointer);
    const dx = stagePoint.x - vehicle.x;
    const dy = stagePoint.y - vehicle.y;
    const angle = Math.atan2(dy, dx) * (180 / Math.PI) + 90;
    updateVehicle(vehicle.id, { rotation: ((angle % 360) + 360) % 360 });
  }, [vehicle.id, vehicle.x, vehicle.y, updateVehicle]);

  return (
    <Group>
      <Line points={[0, 0, 0, -handleDist]} stroke="#3b82f6" strokeWidth={1.5} dash={[4, 3]} listening={false} />
      <Circle
        x={0} y={-handleDist} radius={10}
        fill={dragging ? '#2563eb' : '#3b82f6'} stroke="#ffffff" strokeWidth={2}
        draggable
        onDragStart={(e) => { e.cancelBubble = true; setDragging(true); }}
        onDragMove={handleDragMove}
        onDragEnd={(e) => { e.cancelBubble = true; setDragging(false); handleDragMove(e); }}
      />
      <Text text="↻" fontSize={9} fill="#fff" x={-4} y={-handleDist - 5} listening={false} />
    </Group>
  );
}

/* ── VehicleItem ── */

function VehicleItem({ vehicle }: { vehicle: Vehicle }) {
  const selection = useEditorStore((s) => s.selection);
  const setSelection = useEditorStore((s) => s.setSelection);
  const updateVehicle = useEditorStore((s) => s.updateVehicle);
  const addTrajectory = useEditorStore((s) => s.addTrajectory);
  const trajectories = useEditorStore((s) => s.trajectories);
  const toolMode = useEditorStore((s) => s.toolMode);
  const isSelected = selection?.id === vehicle.id;
  const nodeRef = useRef<Konva.Group>(null);

  const handleDragEnd = useCallback((e: Konva.KonvaEventObject<DragEvent>) => {
    if (e.target !== nodeRef.current) return;
    updateVehicle(vehicle.id, { x: e.target.x(), y: e.target.y() });
  }, [vehicle.id, updateVehicle]);

  const handleClick = useCallback((e: Konva.KonvaEventObject<MouseEvent | TouchEvent>) => {
    const state = useEditorStore.getState();
    if (state.pendingRoadType || state.pendingVehicleType) return;
    if (toolMode === 'trajectory' && selection?.type === 'trajectory') return;

    e.cancelBubble = true;
    if (toolMode === 'trajectory') {
      const existing = trajectories.find((t) => t.vehicleId === vehicle.id);
      const id = existing?.id ?? addTrajectory(vehicle.id);
      setSelection({ type: 'trajectory', id });
      return;
    }
    setSelection({ type: 'vehicle', id: vehicle.id });
  }, [addTrajectory, trajectories, selection?.type, vehicle.id, setSelection, toolMode]);

  return (
    <Group
      ref={nodeRef}
      x={vehicle.x}
      y={vehicle.y}
      rotation={vehicle.rotation}
      draggable={toolMode === 'select'}
      onDragEnd={handleDragEnd}
      onClick={handleClick}
      onTap={handleClick}
    >
      {isSelected && (
        <Rect
          x={-vehicle.width * vehicle.scale / 2 - 4}
          y={-vehicle.height * vehicle.scale / 2 - 4}
          width={vehicle.width * vehicle.scale + 8}
          height={vehicle.height * vehicle.scale + 8}
          stroke="#3b82f6" strokeWidth={2} dash={[5, 3]} cornerRadius={4}
        />
      )}
      <Rect
        x={-vehicle.width * vehicle.scale / 2}
        y={-vehicle.height * vehicle.scale / 2}
        width={vehicle.width * vehicle.scale}
        height={vehicle.height * vehicle.scale}
        fill="rgba(0,0,0,0.01)"
      />
      <VehicleSprite vehicle={vehicle} />
      <Text
        text={vehicle.label}
        fontSize={10} fill="#ffffff" fontStyle="bold" align="center"
        x={-15} y={vehicle.height * vehicle.scale / 2 + 2} width={30}
      />
      {isSelected && <RotationHandle vehicle={vehicle} />}
      {/* Front direction triangle */}
      <RegularPolygon
        x={0} y={-vehicle.height * vehicle.scale / 2 - 5}
        sides={3} radius={4} fill={vehicle.color} rotation={0}
      />
    </Group>
  );
}

export function VehicleLayer() {
  const vehicles = useEditorStore((s) => s.vehicles);
  return (
    <>
      {vehicles.map((v) => (
        <VehicleItem key={v.id} vehicle={v} />
      ))}
    </>
  );
}
