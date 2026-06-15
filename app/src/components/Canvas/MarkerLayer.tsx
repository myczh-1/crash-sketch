import { useCallback } from 'react';
import { Group, Line, Circle, Star, RegularPolygon, Rect } from 'react-konva';
import { useEditorStore } from '../../store/editorStore';
import type { MarkerElement, MarkerType } from '../../types';

function markerShape(type: MarkerType, size: number, color: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  switch (type) {
    case 'cross':
      nodes.push(
        <Line key="c1" points={[-size / 2, -size / 2, size / 2, size / 2]} stroke={color} strokeWidth={3} lineCap="round" />,
        <Line key="c2" points={[size / 2, -size / 2, -size / 2, size / 2]} stroke={color} strokeWidth={3} lineCap="round" />,
      );
      break;
    case 'star':
      nodes.push(
        <Star key="star" x={0} y={0} numPoints={5} innerRadius={size * 0.3} outerRadius={size * 0.6} fill={color} />,
      );
      break;
    case 'circle':
      nodes.push(
        <Circle key="circ" x={0} y={0} radius={size / 2} stroke={color} strokeWidth={3} />,
      );
      break;
    case 'arrow':
      nodes.push(
        <RegularPolygon key="arr" x={0} y={0} sides={3} radius={size * 0.5} fill={color} rotation={0} />,
        <Rect key="stem" x={-size * 0.1} y={0} width={size * 0.2} height={size * 0.4} fill={color} />,
      );
      break;
  }
  return nodes;
}

function MarkerItem({ marker }: { marker: MarkerElement }) {
  const selection = useEditorStore((s) => s.selection);
  const setSelection = useEditorStore((s) => s.setSelection);
  const updateMarker = useEditorStore((s) => s.updateMarker);
  const toolMode = useEditorStore((s) => s.toolMode);
  const isSelected = selection?.id === marker.id;

  const handleClick = useCallback((e: { cancelBubble: boolean }) => {
    const state = useEditorStore.getState();
    if (state.pendingRoadType || state.pendingVehicleType || state.toolMode === 'trajectory') return;

    e.cancelBubble = true;
    setSelection({ type: 'marker', id: marker.id });
  }, [marker.id, setSelection]);

  return (
    <Group
      x={marker.x}
      y={marker.y}
      draggable={toolMode === 'select'}
      onClick={handleClick}
      onTap={handleClick}
      onDragEnd={(e) => {
        updateMarker(marker.id, { x: e.target.x(), y: e.target.y() });
      }}
    >
      {isSelected && (
        <Circle x={0} y={0} radius={marker.size} stroke="#3b82f6" strokeWidth={2} dash={[4, 3]} />
      )}
      {markerShape(marker.type, marker.size, marker.color)}
    </Group>
  );
}

export function MarkerLayer() {
  const markers = useEditorStore((s) => s.markers);
  return (
    <>
      {markers.map((m) => (
        <MarkerItem key={m.id} marker={m} />
      ))}
    </>
  );
}
