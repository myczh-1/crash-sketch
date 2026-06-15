import { useRef, useCallback, useState } from 'react';
import { Group, Rect, Circle, Line, Text, RegularPolygon } from 'react-konva';
import type Konva from 'konva';
import { useEditorStore } from '../../store/editorStore';
import type { Vehicle, VehicleType } from '../../types';

/* ── Top-down vehicle shapes ── */

function vehicleShape(type: VehicleType, w: number, h: number, color: string): React.ReactNode[] {
  const n: React.ReactNode[] = [];

  if (type === 'pedestrian') {
    // Head + body (top-down person)
    n.push(
      <Circle key="head" x={0} y={-3} radius={4} fill={color} />,
      <Rect key="torso" x={-4} y={1} width={8} height={10} fill={color} cornerRadius={3} />,
      // Arms
      <Line key="arms" points={[-7, 3, 7, 3]} stroke={color} strokeWidth={3} lineCap="round" />,
    );
    return n;
  }

  if (type === 'animal') {
    n.push(
      <Rect key="body" x={-w / 2} y={-h / 2} width={w} height={h} fill={color} cornerRadius={h * 0.4} />,
      <Circle key="head" x={w / 2 - 2} y={0} radius={h * 0.3} fill={color} />,
      <Circle key="eye" x={w / 2 + 1} y={-1} radius={1.5} fill="#fff" />,
    );
    return n;
  }

  if (type === 'obstacle') {
    n.push(
      <Rect key="body" x={-w / 2} y={-h / 2} width={w} height={h} fill={color} cornerRadius={2} />,
      <Line key="x1" points={[-w / 2, -h / 2, w / 2, h / 2]} stroke="#fff" strokeWidth={1.5} />,
      <Line key="x2" points={[w / 2, -h / 2, -w / 2, h / 2]} stroke="#fff" strokeWidth={1.5} />,
    );
    return n;
  }

  if (type === 'bicycle' || type === 'electric-bike' || type === 'motorcycle') {
    // 2-wheeler top-down
    const wheelR = h * 0.35;
    n.push(
      // Wheels
      <Circle key="wf" x={w / 2 - wheelR - 1} y={0} radius={wheelR} stroke="#333" strokeWidth={2} fill="transparent" />,
      <Circle key="wr" x={-w / 2 + wheelR + 1} y={0} radius={wheelR} stroke="#333" strokeWidth={2} fill="transparent" />,
      // Frame
      <Line key="frame" points={[-w / 2 + wheelR, 0, w / 2 - wheelR, 0]} stroke={color} strokeWidth={3} lineCap="round" />,
      // Handlebar
      <Line key="hbar" points={[w / 2 - wheelR, -h * 0.4, w / 2 - wheelR, h * 0.4]} stroke="#555" strokeWidth={2} lineCap="round" />,
      // Seat
      <Rect key="seat" x={-w / 4} y={-2} width={6} height={4} fill="#333" cornerRadius={1} />,
    );
    if (type === 'motorcycle' || type === 'electric-bike') {
      // Wider body
      n.push(
        <Rect key="body" x={-w / 3} y={-h * 0.3} width={w * 0.5} height={h * 0.6} fill={color} cornerRadius={3} />
      );
    }
    return n;
  }

  // ── Motor vehicles: top-down car/truck/bus ──
  const bodyH = h * 0.75;
  const cabinW = w * 0.5;
  const cabinH = h * 0.35;
  const wheelW = w * 0.15;
  const wheelH = h * 0.15;

  // Body (rounded rectangle)
  n.push(
    <Rect key="body" x={-w / 2} y={-bodyH / 2} width={w} height={bodyH} fill={color} cornerRadius={h * 0.15} />,
  );

  // Windshield (front, lighter)
  n.push(
    <Rect key="ws-front" x={-cabinW / 2 + 2} y={-bodyH / 2 + 3} width={cabinW - 4} height={cabinH * 0.6}
      fill="rgba(255,255,255,0.4)" cornerRadius={2} />,
  );

  // Rear window
  n.push(
    <Rect key="ws-rear" x={-cabinW / 2 + 2} y={bodyH / 2 - cabinH * 0.6 - 3} width={cabinW - 4} height={cabinH * 0.5}
      fill="rgba(255,255,255,0.3)" cornerRadius={2} />,
  );

  // Front indicator strip
  n.push(
    <Rect key="front-ind" x={-w / 2 + 4} y={-bodyH / 2} width={w - 8} height={2.5}
      fill="rgba(255,255,255,0.6)" cornerRadius={1} />,
  );

  // Rear lights
  n.push(
    <Rect key="rl-l" x={-w / 2 + 3} y={bodyH / 2 - 3} width={6} height={2.5} fill="#ef4444" cornerRadius={1} />,
    <Rect key="rl-r" x={w / 2 - 9} y={bodyH / 2 - 3} width={6} height={2.5} fill="#ef4444" cornerRadius={1} />,
  );

  // 4 wheels (protruding from body)
  const wy1 = -bodyH / 2 + wheelH * 0.5;
  const wy2 = bodyH / 2 - wheelH * 1.5;
  const wx1 = -w / 2 - wheelW * 0.3;
  const wx2 = w / 2 - wheelW * 0.7;
  n.push(
    <Rect key="wh-fl" x={wx1} y={wy1} width={wheelW} height={wheelH * 2} fill="#1f2937" cornerRadius={2} />,
    <Rect key="wh-fr" x={wx2} y={wy1} width={wheelW} height={wheelH * 2} fill="#1f2937" cornerRadius={2} />,
    <Rect key="wh-rl" x={wx1} y={wy2} width={wheelW} height={wheelH * 2} fill="#1f2937" cornerRadius={2} />,
    <Rect key="wh-rr" x={wx2} y={wy2} width={wheelW} height={wheelH * 2} fill="#1f2937" cornerRadius={2} />,
  );

  // Truck/bus: cargo area overlay
  if (type === 'truck' || type === 'bus' || type === 'construction') {
    n.push(
      <Rect key="cargo" x={-w / 2 + 2} y={-bodyH / 2 + cabinH} width={w - 4} height={bodyH - cabinH - 4}
        fill={color} cornerRadius={3} stroke="rgba(0,0,0,0.15)" strokeWidth={1} />,
    );
  }

  // Construction: warning stripes
  if (type === 'construction') {
    n.push(
      <Line key="warn" points={[-w / 4, -bodyH / 2 + cabinH + 2, w / 4, -bodyH / 2 + cabinH + 2]}
        stroke="#fbbf24" strokeWidth={3} dash={[6, 4]} />,
    );
  }

  // SUV: slightly taller roof area
  if (type === 'suv') {
    n.push(
      <Rect key="roof-mark" x={-cabinW / 2 + 4} y={-2} width={cabinW - 8} height={4}
        fill="rgba(0,0,0,0.08)" cornerRadius={2} />,
    );
  }

  return n;
}

/* ── Rotation handle ── */

function RotationHandle({ vehicle }: { vehicle: Vehicle }) {
  const updateVehicle = useEditorStore((s) => s.updateVehicle);
  const [dragging, setDragging] = useState(false);

  const handleDist = Math.max(vehicle.width, vehicle.height) * vehicle.scale / 2 + 22;

  const handleDragMove = useCallback((e: Konva.KonvaEventObject<DragEvent>) => {
    const stage = e.target.getStage();
    if (!stage) return;
    const pointer = stage.getPointerPosition();
    if (!pointer) return;
    // Convert to vehicle-local coordinates
    const dx = pointer.x - vehicle.x;
    const dy = pointer.y - vehicle.y;
    const angle = Math.atan2(dy, dx) * (180 / Math.PI) + 90; // +90 because handle is above
    updateVehicle(vehicle.id, { rotation: ((angle % 360) + 360) % 360 });
  }, [vehicle.id, vehicle.x, vehicle.y, updateVehicle]);

  return (
    <Group>
      {/* Connecting line from vehicle center to handle */}
      <Line
        points={[0, 0, 0, -handleDist]}
        stroke="#3b82f6"
        strokeWidth={1.5}
        dash={[4, 3]}
        listening={false}
      />
      {/* Handle circle */}
      <Circle
        x={0}
        y={-handleDist}
        radius={8}
        fill={dragging ? '#2563eb' : '#3b82f6'}
        stroke="#ffffff"
        strokeWidth={2}
        draggable
        onDragStart={() => setDragging(true)}
        onDragMove={handleDragMove}
        onDragEnd={(e) => {
          setDragging(false);
          handleDragMove(e);
        }}
        onMouseEnter={(e) => {
          const container = e.target.getStage()?.container();
          if (container) container.style.cursor = 'grab';
        }}
        onMouseLeave={(e) => {
          const container = e.target.getStage()?.container();
          if (container) container.style.cursor = 'default';
        }}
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
  const toolMode = useEditorStore((s) => s.toolMode);
  const isSelected = selection?.id === vehicle.id;
  const nodeRef = useRef<Konva.Group>(null);

  const handleDragEnd = useCallback((e: Konva.KonvaEventObject<DragEvent>) => {
    updateVehicle(vehicle.id, { x: e.target.x(), y: e.target.y() });
  }, [vehicle.id, updateVehicle]);

  const handleClick = useCallback((e: Konva.KonvaEventObject<MouseEvent | TouchEvent>) => {
    e.cancelBubble = true;
    if (toolMode === 'trajectory') return;
    setSelection({ type: 'vehicle', id: vehicle.id });
  }, [vehicle.id, setSelection, toolMode]);

  const shapes = vehicleShape(vehicle.type, vehicle.width * vehicle.scale, vehicle.height * vehicle.scale, vehicle.color);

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
      {/* Selection highlight */}
      {isSelected && (
        <Rect
          x={-vehicle.width * vehicle.scale / 2 - 4}
          y={-vehicle.height * vehicle.scale / 2 - 4}
          width={vehicle.width * vehicle.scale + 8}
          height={vehicle.height * vehicle.scale + 8}
          stroke="#3b82f6"
          strokeWidth={2}
          dash={[5, 3]}
          cornerRadius={4}
        />
      )}
      {shapes}
      {/* Label */}
      <Text
        text={vehicle.label}
        fontSize={10}
        fill="#ffffff"
        fontStyle="bold"
        align="center"
        x={-15}
        y={vehicle.height * vehicle.scale / 2 + 2}
        width={30}
      />
      {/* Rotation handle (when selected) */}
      {isSelected && <RotationHandle vehicle={vehicle} />}
      {/* Direction indicator (front triangle) */}
      <RegularPolygon
        x={0}
        y={-vehicle.height * vehicle.scale / 2 - 5}
        sides={3}
        radius={4}
        fill={vehicle.color}
        rotation={0}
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
