import { useRef, useCallback } from 'react';
import { Group, Rect, Circle, Line, Text, RegularPolygon } from 'react-konva';
import type Konva from 'konva';
import { useEditorStore } from '../../store/editorStore';
import type { Vehicle, VehicleType } from '../../types';

function vehicleShape(type: VehicleType, w: number, h: number, color: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];

  if (type === 'pedestrian') {
    nodes.push(
      <Circle key="body" x={0} y={-2} radius={5} fill={color} />,
      <Rect key="legs" x={-3} y={3} width={6} height={6} fill={color} cornerRadius={1} />,
    );
    return nodes;
  }

  if (type === 'animal') {
    nodes.push(
      <Rect key="body" x={-w / 2} y={-h / 2} width={w} height={h} fill={color} cornerRadius={6} />,
      <Circle key="head" x={w / 2 - 3} y={0} radius={4} fill={color} />,
    );
    return nodes;
  }

  if (type === 'obstacle') {
    nodes.push(
      <Rect key="body" x={-w / 2} y={-h / 2} width={w} height={h} fill={color} cornerRadius={2} />,
      <Line key="x1" points={[-w / 2, -h / 2, w / 2, h / 2]} stroke="#fff" strokeWidth={1.5} />,
      <Line key="x2" points={[w / 2, -h / 2, -w / 2, h / 2]} stroke="#fff" strokeWidth={1.5} />,
    );
    return nodes;
  }

  if (type === 'bicycle' || type === 'electric-bike' || type === 'motorcycle') {
    nodes.push(
      <Rect key="body" x={-w / 2} y={-h / 2} width={w} height={h} fill={color} cornerRadius={4} />,
      <Circle key="wheel-f" x={w / 2 - 4} y={0} radius={3} stroke="#333" strokeWidth={1.5} fill="transparent" />,
      <Circle key="wheel-r" x={-w / 2 + 4} y={0} radius={3} stroke="#333" strokeWidth={1.5} fill="transparent" />,
    );
    return nodes;
  }

  // Motor vehicles
  const bodyH = h * 0.7;
  const roofH = h * 0.35;
  const roofW = w * 0.5;
  nodes.push(
    <Rect key="body" x={-w / 2} y={-bodyH / 2} width={w} height={bodyH} fill={color} cornerRadius={4} />,
    <Rect key="roof" x={-roofW / 2} y={-bodyH / 2 - roofH + 2} width={roofW} height={roofH} fill={color} cornerRadius={3} stroke="rgba(255,255,255,0.3)" strokeWidth={1} />,
    <Rect key="front" x={w / 2 - 4} y={-bodyH / 2 + 2} width={3} height={bodyH - 4} fill="rgba(255,255,255,0.4)" cornerRadius={1} />,
    <Rect key="wh-fl" x={-w / 2 + 4} y={-bodyH / 2 - 2} width={8} height={3} fill="#1f2937" />,
    <Rect key="wh-fr" x={w / 2 - 12} y={-bodyH / 2 - 2} width={8} height={3} fill="#1f2937" />,
    <Rect key="wh-rl" x={-w / 2 + 4} y={bodyH / 2 - 1} width={8} height={3} fill="#1f2937" />,
    <Rect key="wh-rr" x={w / 2 - 12} y={bodyH / 2 - 1} width={8} height={3} fill="#1f2937" />,
  );

  if (type === 'truck' || type === 'construction') {
    nodes.push(
      <Rect key="cargo" x={-w / 2} y={-h / 2} width={w * 0.6} height={h} fill={color} cornerRadius={2} stroke="rgba(0,0,0,0.2)" strokeWidth={1} />,
    );
  }

  return nodes;
}

function VehicleItem({ vehicle }: { vehicle: Vehicle }) {
  const selection = useEditorStore((s) => s.selection);
  const setSelection = useEditorStore((s) => s.setSelection);
  const updateVehicle = useEditorStore((s) => s.updateVehicle);
  const toolMode = useEditorStore((s) => s.toolMode);
  const isSelected = selection?.id === vehicle.id;
  const nodeRef = useRef<Konva.Group>(null);

  const handleDragEnd = useCallback((e: Konva.KonvaEventObject<DragEvent>) => {
    updateVehicle(vehicle.id, {
      x: e.target.x(),
      y: e.target.y(),
    });
  }, [vehicle.id, updateVehicle]);

  const handleClick = useCallback((e: Konva.KonvaEventObject<MouseEvent | TouchEvent>) => {
    e.cancelBubble = true;
    if (toolMode === 'trajectory') return;
    setSelection({ type: 'vehicle', id: vehicle.id });
  }, [vehicle.id, setSelection, toolMode]);

  const handleDblClick = useCallback((e: Konva.KonvaEventObject<MouseEvent | TouchEvent>) => {
    e.cancelBubble = true;
    updateVehicle(vehicle.id, { rotation: (vehicle.rotation + 90) % 360 });
  }, [vehicle.id, vehicle.rotation, updateVehicle]);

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
      onDblClick={handleDblClick}
      onDblTap={handleDblClick}
    >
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
      {isSelected && (
        <Group>
          <Circle
            x={0}
            y={-vehicle.height * vehicle.scale / 2 - 16}
            radius={6}
            fill="#3b82f6"
            stroke="#ffffff"
            strokeWidth={1.5}
            onClick={(e) => {
              e.cancelBubble = true;
              updateVehicle(vehicle.id, { rotation: (vehicle.rotation + 45) % 360 });
            }}
          />
          <Text text="↻" fontSize={8} fill="#fff" x={-4} y={-vehicle.height * vehicle.scale / 2 - 20} />
        </Group>
      )}
      <RegularPolygon
        x={vehicle.width * vehicle.scale / 2 + 6}
        y={0}
        sides={3}
        radius={5}
        fill={vehicle.color}
        rotation={90}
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
