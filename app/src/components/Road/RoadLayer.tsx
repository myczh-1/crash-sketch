import { Group, Rect, Line } from 'react-konva';
import { useEditorStore } from '../../store/editorStore';
import type { RoadConfig, DividerType } from '../../types';

const LANE_WIDTH = 30;

function dividerLines(divider: DividerType, x: number, y: number, length: number): React.ReactNode[] {
  const lines: React.ReactNode[] = [];
  if (divider === 'none') return lines;

  const color = divider === 'green-belt' ? '#86efac'
    : divider === 'guardrail' ? '#94a3b8'
    : '#eab308';

  if (divider === 'green-belt' || divider === 'guardrail') {
    lines.push(
      <Rect key="divider-bg" x={x - 3} y={y} width={6} height={length} fill={color} cornerRadius={1} />
    );
  } else {
    lines.push(
      <Line key="line1" points={[x, y, x, y + length]} stroke={color} strokeWidth={2} />
    );
    if (divider === 'double-yellow') {
      lines.push(
        <Line key="line2" points={[x + 4, y, x + 4, y + length]} stroke={color} strokeWidth={2} />
      );
    }
  }
  return lines;
}

function RoadShape({ road }: { road: RoadConfig }) {
  const selection = useEditorStore((s) => s.selection);
  const setSelection = useEditorStore((s) => s.setSelection);
  const isSelected = selection?.id === road.id;

  const handleClick = (e: { cancelBubble: boolean }) => {
    e.cancelBubble = true;
    setSelection({ type: 'road', id: road.id });
  };

  const renderLanes = () => {
    const nodes: React.ReactNode[] = [];
    const totalLanes = road.laneCount * 2;
    const totalWidth = totalLanes * LANE_WIDTH;
    const halfLen = road.length / 2;

    nodes.push(
      <Rect
        key="bg"
        x={-totalWidth / 2}
        y={-halfLen}
        width={totalWidth}
        height={road.length}
        fill="#e5e7eb"
        stroke={isSelected ? '#3b82f6' : '#9ca3af'}
        strokeWidth={isSelected ? 3 : 1}
        cornerRadius={2}
      />
    );

    for (let i = 1; i < totalLanes; i++) {
      if (i === road.laneCount) continue;
      const lx = -totalWidth / 2 + i * LANE_WIDTH;
      nodes.push(
        <Line key={`lane-${i}`} points={[lx, -halfLen, lx, halfLen]} stroke="#ffffff" strokeWidth={1} dash={[10, 8]} />
      );
    }

    nodes.push(
      <Line key="edge-l" points={[-totalWidth / 2, -halfLen, -totalWidth / 2, halfLen]} stroke="#ffffff" strokeWidth={2} />,
      <Line key="edge-r" points={[totalWidth / 2, -halfLen, totalWidth / 2, halfLen]} stroke="#ffffff" strokeWidth={2} />
    );

    const dividerEls = dividerLines(road.divider, 0, -halfLen, road.length);
    dividerEls.forEach((el, idx) => nodes.push(<Group key={`div-${idx}`}>{el}</Group>));

    const arrowColor = '#9ca3af';
    for (let a = 0; a < road.laneCount; a++) {
      const ax = -totalWidth / 2 + a * LANE_WIDTH + LANE_WIDTH / 2;
      for (let rep = -1; rep <= 1; rep++) {
        const ay = rep * (road.length / 3);
        nodes.push(
          <Line key={`arr-l-${a}-${rep}`} points={[ax, ay + 10, ax, ay - 10, ax - 5, ay - 4, ax, ay - 10, ax + 5, ay - 4]} stroke={arrowColor} strokeWidth={1.5} />
        );
      }
    }
    for (let a = 0; a < road.laneCount; a++) {
      const ax = a * LANE_WIDTH + LANE_WIDTH / 2;
      for (let rep = -1; rep <= 1; rep++) {
        const ay = rep * (road.length / 3);
        nodes.push(
          <Line key={`arr-r-${a}-${rep}`} points={[ax, ay - 10, ax, ay + 10, ax - 5, ay + 4, ax, ay + 10, ax + 5, ay + 4]} stroke={arrowColor} strokeWidth={1.5} />
        );
      }
    }

    return nodes;
  };

  const renderCross = () => {
    const nodes: React.ReactNode[] = [];
    const totalLanes = road.laneCount * 2;
    const totalWidth = totalLanes * LANE_WIDTH;
    const halfLen = road.length / 2;

    nodes.push(
      <Rect key="h-bg" x={-halfLen} y={-totalWidth / 2} width={road.length} height={totalWidth} fill="#e5e7eb" stroke={isSelected ? '#3b82f6' : '#9ca3af'} strokeWidth={isSelected ? 3 : 1} cornerRadius={2} />,
      <Rect key="v-bg" x={-totalWidth / 2} y={-halfLen} width={totalWidth} height={road.length} fill="#e5e7eb" stroke={isSelected ? '#3b82f6' : '#9ca3af'} strokeWidth={isSelected ? 3 : 1} cornerRadius={2} />,
      <Rect key="center" x={-totalWidth / 2} y={-totalWidth / 2} width={totalWidth} height={totalWidth} fill="#d1d5db" />
    );

    for (let i = 1; i < totalLanes; i++) {
      if (i === road.laneCount) continue;
      const ly = -totalWidth / 2 + i * LANE_WIDTH;
      nodes.push(
        <Line key={`h-l-${i}`} points={[-halfLen, ly, -totalWidth / 2, ly]} stroke="#fff" strokeWidth={1} dash={[10, 8]} />,
        <Line key={`h-r-${i}`} points={[totalWidth / 2, ly, halfLen, ly]} stroke="#fff" strokeWidth={1} dash={[10, 8]} />
      );
    }
    for (let i = 1; i < totalLanes; i++) {
      if (i === road.laneCount) continue;
      const lx = -totalWidth / 2 + i * LANE_WIDTH;
      nodes.push(
        <Line key={`v-t-${i}`} points={[lx, -halfLen, lx, -totalWidth / 2]} stroke="#fff" strokeWidth={1} dash={[10, 8]} />,
        <Line key={`v-b-${i}`} points={[lx, totalWidth / 2, lx, halfLen]} stroke="#fff" strokeWidth={1} dash={[10, 8]} />
      );
    }

    nodes.push(
      <Line key="h-edge-t" points={[-halfLen, -totalWidth / 2, -totalWidth / 2, -totalWidth / 2]} stroke="#fff" strokeWidth={2} />,
      <Line key="h-edge-b" points={[-halfLen, totalWidth / 2, -totalWidth / 2, totalWidth / 2]} stroke="#fff" strokeWidth={2} />,
      <Line key="h-edge-t2" points={[totalWidth / 2, -totalWidth / 2, halfLen, -totalWidth / 2]} stroke="#fff" strokeWidth={2} />,
      <Line key="h-edge-b2" points={[totalWidth / 2, totalWidth / 2, halfLen, totalWidth / 2]} stroke="#fff" strokeWidth={2} />,
      <Line key="v-edge-l" points={[-totalWidth / 2, -halfLen, -totalWidth / 2, -totalWidth / 2]} stroke="#fff" strokeWidth={2} />,
      <Line key="v-edge-r" points={[totalWidth / 2, -halfLen, totalWidth / 2, -totalWidth / 2]} stroke="#fff" strokeWidth={2} />,
      <Line key="v-edge-l2" points={[-totalWidth / 2, totalWidth / 2, -totalWidth / 2, halfLen]} stroke="#fff" strokeWidth={2} />,
      <Line key="v-edge-r2" points={[totalWidth / 2, totalWidth / 2, totalWidth / 2, halfLen]} stroke="#fff" strokeWidth={2} />
    );

    return nodes;
  };

  const renderTJunction = () => {
    const nodes: React.ReactNode[] = [];
    const totalLanes = road.laneCount * 2;
    const totalWidth = totalLanes * LANE_WIDTH;
    const halfLen = road.length / 2;

    nodes.push(
      <Rect key="main" x={-halfLen} y={-totalWidth / 2} width={road.length} height={totalWidth} fill="#e5e7eb" stroke={isSelected ? '#3b82f6' : '#9ca3af'} strokeWidth={isSelected ? 3 : 1} cornerRadius={2} />,
      <Rect key="branch" x={-totalWidth / 2} y={0} width={totalWidth} height={halfLen} fill="#e5e7eb" stroke={isSelected ? '#3b82f6' : '#9ca3af'} strokeWidth={isSelected ? 3 : 1} cornerRadius={2} />,
      <Rect key="center" x={-totalWidth / 2} y={-totalWidth / 2} width={totalWidth} height={totalWidth} fill="#d1d5db" />
    );

    return nodes;
  };

  return (
    <Group x={road.x} y={road.y} rotation={road.rotation} onClick={handleClick} onTap={handleClick}>
      {road.template === 'straight' && renderLanes()}
      {road.template === 'cross' && renderCross()}
      {road.template === 't-junction' && renderTJunction()}
    </Group>
  );
}

export function RoadLayer() {
  const roads = useEditorStore((s) => s.roads);
  return (
    <>
      {roads.map((road) => (
        <RoadShape key={road.id} road={road} />
      ))}
    </>
  );
}
