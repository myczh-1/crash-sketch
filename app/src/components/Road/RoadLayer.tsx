import { useCallback } from 'react';
import { Group, Rect, Line, Circle } from 'react-konva';
import type Konva from 'konva';
import { useEditorStore } from '../../store/editorStore';
import type { RoadConfig, DividerType } from '../../types';

const LANE_W = 30;

/* ── divider helpers ── */

function dividerColor(d: DividerType): string {
  if (d === 'green-belt') return '#86efac';
  if (d === 'guardrail') return '#94a3b8';
  return '#eab308';
}

/** Vertical center divider from y0 to y0+length */
function VDivider({ divider, y0, length }: { divider: DividerType; y0: number; length: number }) {
  if (divider === 'none') return null;
  const c = dividerColor(divider);
  if (divider === 'green-belt' || divider === 'guardrail') {
    return <Rect x={-3} y={y0} width={6} height={length} fill={c} cornerRadius={1} />;
  }
  return (
    <>
      <Line points={[0, y0, 0, y0 + length]} stroke={c} strokeWidth={2} />
      {divider === 'double-yellow' && <Line points={[4, y0, 4, y0 + length]} stroke={c} strokeWidth={2} />}
    </>
  );
}

/** Horizontal center divider from x0 to x0+length */
function HDivider({ divider, x0, length }: { divider: DividerType; x0: number; length: number }) {
  if (divider === 'none') return null;
  const c = dividerColor(divider);
  if (divider === 'green-belt' || divider === 'guardrail') {
    return <Rect x={x0} y={-3} width={length} height={6} fill={c} cornerRadius={1} />;
  }
  return (
    <>
      <Line points={[x0, 0, x0 + length, 0]} stroke={c} strokeWidth={2} />
      {divider === 'double-yellow' && <Line points={[x0, 4, x0 + length, 4]} stroke={c} strokeWidth={2} />}
    </>
  );
}

/* ── lane marks ── */


function dashedLane(x: number, y0: number, y1: number, key: string) {
  return <Line key={key} points={[x, y0, x, y1]} stroke="#ffffff" strokeWidth={1} dash={[10, 8]} />;
}

function stopLine(x0: number, x1: number, y: number, key: string) {
  return <Line key={key} points={[x0, y, x1, y]} stroke="#ffffff" strokeWidth={3} />;
}

/* ── arrow markers ── */

function dirArrows(x: number, y0: number, y1: number, direction: 'up' | 'down', key: string) {
  const nodes: React.ReactNode[] = [];
  const range = y1 - y0;
  for (let r = -1; r <= 1; r++) {
    const ay = y0 + range / 2 + r * (range / 3);
    const dy = direction === 'up' ? -1 : 1;
    nodes.push(
      <Line key={`${key}-${r}`}
        points={[x, ay + 10 * dy, x, ay - 10 * dy, x - 5, ay - 4 * dy, x, ay - 10 * dy, x + 5, ay - 4 * dy]}
        stroke="#9ca3af" strokeWidth={1.5} />
    );
  }
  return nodes;
}

/* ── straight road ── */

function StraightRoad({ road, selected }: { road: RoadConfig; selected: boolean }) {
  const total = road.laneCount * 2;
  const w = total * LANE_W;
  const halfW = w / 2;
  const halfL = road.length / 2;

  const nodes: React.ReactNode[] = [
    <Rect key="bg" x={-halfW} y={-halfL} width={w} height={road.length}
      fill="#e5e7eb" stroke={selected ? '#3b82f6' : '#9ca3af'} strokeWidth={selected ? 3 : 1} cornerRadius={2} />,
    // edge lines
    <Line key="el" points={[-halfW, -halfL, -halfW, halfL]} stroke="#fff" strokeWidth={2} />,
    <Line key="er" points={[halfW, -halfL, halfW, halfL]} stroke="#fff" strokeWidth={2} />,
  ];

  // lane dashes (skip center)
  for (let i = 1; i < total; i++) {
    if (i === road.laneCount) continue;
    const lx = -halfW + i * LANE_W;
    nodes.push(dashedLane(lx, -halfL, halfL, `ld-${i}`));
  }

  // center divider
  nodes.push(<VDivider key="cd" divider={road.divider} y0={-halfL} length={road.length} />);

  // direction arrows — left side goes down, right side goes up
  for (let a = 0; a < road.laneCount; a++) {
    const ax = -halfW + a * LANE_W + LANE_W / 2;
    nodes.push(...dirArrows(ax, -halfL, halfL, 'down', `al-${a}`));
  }
  for (let a = 0; a < road.laneCount; a++) {
    const ax = a * LANE_W + LANE_W / 2;
    nodes.push(...dirArrows(ax, -halfL, halfL, 'up', `ar-${a}`));
  }

  return <>{nodes}</>;
}

/* ── cross intersection ── */

function CrossRoad({ road, selected }: { road: RoadConfig; selected: boolean }) {
  const total = road.laneCount * 2;
  const w = total * LANE_W;
  const halfW = w / 2;
  const halfL = road.length / 2;
  const nodes: React.ReactNode[] = [];

  // Background rectangles for each arm
  const bgStroke = selected ? '#3b82f6' : '#9ca3af';
  const bgStrokeW = selected ? 3 : 1;
  nodes.push(
    <Rect key="h" x={-halfL} y={-halfW} width={road.length} height={w} fill="#e5e7eb" stroke={bgStroke} strokeWidth={bgStrokeW} cornerRadius={2} />,
    <Rect key="v" x={-halfW} y={-halfL} width={w} height={road.length} fill="#e5e7eb" stroke={bgStroke} strokeWidth={bgStrokeW} cornerRadius={2} />,
    <Rect key="cx" x={-halfW} y={-halfW} width={w} height={w} fill="#d1d5db" />,
  );

  // Edge lines for horizontal arms (left and right of intersection)
  nodes.push(
    <Line key="h-et" points={[-halfL, -halfW, -halfW, -halfW]} stroke="#fff" strokeWidth={2} />,
    <Line key="h-eb" points={[-halfL, halfW, -halfW, halfW]} stroke="#fff" strokeWidth={2} />,
    <Line key="h2-et" points={[halfW, -halfW, halfL, -halfW]} stroke="#fff" strokeWidth={2} />,
    <Line key="h2-eb" points={[halfW, halfW, halfL, halfW]} stroke="#fff" strokeWidth={2} />,
  );
  // Edge lines for vertical arms
  nodes.push(
    <Line key="v-el" points={[-halfW, -halfL, -halfW, -halfW]} stroke="#fff" strokeWidth={2} />,
    <Line key="v-er" points={[halfW, -halfL, halfW, -halfW]} stroke="#fff" strokeWidth={2} />,
    <Line key="v2-el" points={[-halfW, halfW, -halfW, halfL]} stroke="#fff" strokeWidth={2} />,
    <Line key="v2-er" points={[halfW, halfW, halfW, halfL]} stroke="#fff" strokeWidth={2} />,
  );

  // Lane dashes — horizontal arms
  for (let i = 1; i < total; i++) {
    if (i === road.laneCount) continue;
    const ly = -halfW + i * LANE_W;
    nodes.push(dashedLane(ly, -halfL, -halfW, `hl-${i}`));
    nodes.push(dashedLane(ly, halfW, halfL, `hr-${i}`));
  }
  // Lane dashes — vertical arms
  for (let i = 1; i < total; i++) {
    if (i === road.laneCount) continue;
    const lx = -halfW + i * LANE_W;
    nodes.push(<Line key={`vt-${i}`} points={[lx, -halfL, lx, -halfW]} stroke="#fff" strokeWidth={1} dash={[10, 8]} />);
    nodes.push(<Line key={`vb-${i}`} points={[lx, halfW, lx, halfL]} stroke="#fff" strokeWidth={1} dash={[10, 8]} />);
  }

  // Center dividers — horizontal
  nodes.push(<HDivider key="hd-l" divider={road.divider} x0={-halfL} length={halfL - halfW} />);
  nodes.push(<HDivider key="hd-r" divider={road.divider} x0={halfW} length={halfL - halfW} />);
  // Center dividers — vertical
  nodes.push(<VDivider key="vd-t" divider={road.divider} y0={-halfL} length={halfL - halfW} />);
  nodes.push(<VDivider key="vd-b" divider={road.divider} y0={halfW} length={halfL - halfW} />);

  // Stop lines before intersection
  nodes.push(stopLine(-halfW, halfW, -halfW, 'sl-t'));
  nodes.push(stopLine(-halfW, halfW, halfW, 'sl-b'));
  nodes.push(<Line key="sl-l" points={[-halfW, -halfW, -halfW, halfW]} stroke="#fff" strokeWidth={3} />);
  nodes.push(<Line key="sl-r" points={[halfW, -halfW, halfW, halfW]} stroke="#fff" strokeWidth={3} />);

  return <>{nodes}</>;
}

/* ── T-junction ── */

function TJunctionRoad({ road, selected }: { road: RoadConfig; selected: boolean }) {
  const total = road.laneCount * 2;
  const w = total * LANE_W;
  const halfW = w / 2;
  const halfL = road.length / 2;
  const bgStroke = selected ? '#3b82f6' : '#9ca3af';
  const bgStrokeW = selected ? 3 : 1;
  const nodes: React.ReactNode[] = [];

  // Main horizontal road
  nodes.push(
    <Rect key="main" x={-halfL} y={-halfW} width={road.length} height={w} fill="#e5e7eb" stroke={bgStroke} strokeWidth={bgStrokeW} cornerRadius={2} />,
    // Branch going downward
    <Rect key="branch" x={-halfW} y={0} width={w} height={halfL} fill="#e5e7eb" stroke={bgStroke} strokeWidth={bgStrokeW} cornerRadius={2} />,
    <Rect key="cx" x={-halfW} y={-halfW} width={w} height={w} fill="#d1d5db" />,
  );

  // Edge lines for main road
  nodes.push(
    <Line key="m-et" points={[-halfL, -halfW, -halfW, -halfW]} stroke="#fff" strokeWidth={2} />,
    <Line key="m-eb" points={[-halfL, halfW, -halfW, halfW]} stroke="#fff" strokeWidth={2} />,
    <Line key="m2-et" points={[halfW, -halfW, halfL, -halfW]} stroke="#fff" strokeWidth={2} />,
    <Line key="m2-eb" points={[halfW, halfW, halfL, halfW]} stroke="#fff" strokeWidth={2} />,
  );
  // Edge lines for branch
  nodes.push(
    <Line key="b-el" points={[-halfW, halfW, -halfW, halfL]} stroke="#fff" strokeWidth={2} />,
    <Line key="b-er" points={[halfW, halfW, halfW, halfL]} stroke="#fff" strokeWidth={2} />,
  );

  // Lane dashes — main road
  for (let i = 1; i < total; i++) {
    if (i === road.laneCount) continue;
    const ly = -halfW + i * LANE_W;
    nodes.push(dashedLane(ly, -halfL, -halfW, `ml-${i}`));
    nodes.push(dashedLane(ly, halfW, halfL, `mr-${i}`));
  }
  // Lane dashes — branch
  for (let i = 1; i < total; i++) {
    if (i === road.laneCount) continue;
    const lx = -halfW + i * LANE_W;
    nodes.push(<Line key={`bl-${i}`} points={[lx, halfW, lx, halfL]} stroke="#fff" strokeWidth={1} dash={[10, 8]} />);
  }

  // Center dividers
  nodes.push(<HDivider key="hd-l" divider={road.divider} x0={-halfL} length={halfL - halfW} />);
  nodes.push(<HDivider key="hd-r" divider={road.divider} x0={halfW} length={halfL - halfW} />);
  nodes.push(<VDivider key="vd-b" divider={road.divider} y0={halfW} length={halfL - halfW} />);

  // Stop line at branch entrance
  nodes.push(stopLine(-halfW, halfW, halfW, 'sl-branch'));

  return <>{nodes}</>;
}

/* ── roundabout ── */

function RoundaboutRoad({ road, selected }: { road: RoadConfig; selected: boolean }) {
  const total = road.laneCount * 2;
  const w = total * LANE_W;
  const halfW = w / 2;
  const halfL = road.length / 2;
  const outerR = Math.min(halfW, halfL) * 0.8;
  const innerR = outerR * 0.45;
  const armLen = halfL - outerR;
  const bgStroke = selected ? '#3b82f6' : '#9ca3af';
  const bgStrokeW = selected ? 3 : 1;
  const nodes: React.ReactNode[] = [];

  // Approach roads (4 arms: top, right, bottom, left)
  const arms: { rotation: number; label: string }[] = [
    { rotation: 0, label: 't' },
    { rotation: 90, label: 'r' },
    { rotation: 180, label: 'b' },
    { rotation: 270, label: 'l' },
  ];

  for (const arm of arms) {
    nodes.push(
      <Group key={`arm-${arm.label}`} rotation={arm.rotation}>
        <Rect x={-halfW / 2} y={-outerR - armLen} width={halfW} height={armLen} fill="#e5e7eb" stroke={bgStroke} strokeWidth={bgStrokeW} cornerRadius={2} />
        <Line key="ale" points={[-halfW / 2, -outerR - armLen, -halfW / 2, -outerR]} stroke="#fff" strokeWidth={2} />
        <Line key="are" points={[halfW / 2, -outerR - armLen, halfW / 2, -outerR]} stroke="#fff" strokeWidth={2} />
        {road.divider !== 'none' && (
          <Line key="adiv" points={[0, -outerR - armLen, 0, -outerR]}
            stroke={dividerColor(road.divider)} strokeWidth={2} />
        )}
      </Group>
    );
  }

  // Outer ring (road surface)
  nodes.push(
    <Circle key="outer" x={0} y={0} radius={outerR} fill="#e5e7eb" stroke={bgStroke} strokeWidth={bgStrokeW} />
  );

  // Inner island (green)
  nodes.push(
    <Circle key="inner" x={0} y={0} radius={innerR} fill="#86efac" stroke="#22c55e" strokeWidth={2} />
  );

  // Lane marking ring
  const midR = (outerR + innerR) / 2;
  nodes.push(
    <Circle key="lane-ring" x={0} y={0} radius={midR} fill="transparent" stroke="#ffffff" strokeWidth={1} dash={[10, 8]} />
  );

  // Direction arrows (counterclockwise, showing as curved marks)
  for (let a = 0; a < 4; a++) {
    const angle = a * 90 + 45;
    const rad = angle * Math.PI / 180;
    const ax = midR * Math.cos(rad);
    const ay = midR * Math.sin(rad);
    // Small curved arrow indicator
    nodes.push(
      <Line key={`ca-${a}`}
        points={[
          ax - 8 * Math.sin(rad), ay + 8 * Math.cos(rad),
          ax + 8 * Math.sin(rad), ay - 8 * Math.cos(rad),
          ax + 8 * Math.sin(rad) - 4 * Math.cos(rad), ay - 8 * Math.cos(rad) - 4 * Math.sin(rad),
          ax + 8 * Math.sin(rad), ay - 8 * Math.cos(rad),
          ax + 8 * Math.sin(rad) + 4 * Math.cos(rad), ay - 8 * Math.cos(rad) + 4 * Math.sin(rad),
        ]}
        stroke="#9ca3af" strokeWidth={1.5} fill="transparent" />
    );
  }

  return <>{nodes}</>;
}

/* ── curve road (L-shape polyline approximation) ── */

function CurveRoad({ road, selected }: { road: RoadConfig; selected: boolean }) {
  const total = road.laneCount * 2;
  const w = total * LANE_W;
  const halfW = w / 2;
  const halfL = road.length / 2;
  const bgStroke = selected ? '#3b82f6' : '#9ca3af';
  const bgStrokeW = selected ? 3 : 1;

  // L-shaped bend: horizontal then turns downward
  const bendX = halfL * 0.5;
  const nodes: React.ReactNode[] = [];

  // Road surface — horizontal segment
  nodes.push(
    <Rect key="h" x={-halfL} y={-halfW} width={halfL + bendX} height={w}
      fill="#e5e7eb" stroke={bgStroke} strokeWidth={bgStrokeW} cornerRadius={2} />,
  );
  // Road surface — vertical segment (turning down)
  nodes.push(
    <Rect key="v" x={bendX - halfW} y={-halfW} width={w} height={halfL + halfW}
      fill="#e5e7eb" stroke={bgStroke} strokeWidth={bgStrokeW} cornerRadius={2} />,
  );
  // Corner fill
  nodes.push(
    <Rect key="corner" x={bendX - halfW} y={-halfW} width={w} height={w} fill="#d1d5db" />,
  );

  // Edge lines
  nodes.push(
    <Line key="et" points={[-halfL, -halfW, bendX - halfW, -halfW]} stroke="#fff" strokeWidth={2} />,
    <Line key="eb" points={[-halfL, halfW, bendX - halfW, halfW]} stroke="#fff" strokeWidth={2} />,
    <Line key="el" points={[bendX - halfW, halfW, bendX - halfW, halfL]} stroke="#fff" strokeWidth={2} />,
    <Line key="er" points={[bendX + halfW, -halfW, bendX + halfW, halfL]} stroke="#fff" strokeWidth={2} />,
  );

  // Center dividers
  nodes.push(<HDivider key="hd" divider={road.divider} x0={-halfL} length={halfL + bendX - halfW} />);
  nodes.push(<VDivider key="vd" divider={road.divider} y0={-halfW} length={halfL + halfW} />);

  return <>{nodes}</>;
}

/* ── RoadShape (main component per road) ── */

function RoadShape({ road }: { road: RoadConfig }) {
  const selection = useEditorStore((s) => s.selection);
  const setSelection = useEditorStore((s) => s.setSelection);
  const updateRoad = useEditorStore((s) => s.updateRoad);
  const toolMode = useEditorStore((s) => s.toolMode);
  const isSelected = selection?.id === road.id;

  const handleClick = useCallback((e: Konva.KonvaEventObject<MouseEvent | TouchEvent>) => {
    e.cancelBubble = true;
    setSelection({ type: 'road', id: road.id });
  }, [road.id, setSelection]);

  const handleDragEnd = useCallback((e: Konva.KonvaEventObject<DragEvent>) => {
    updateRoad(road.id, { x: e.target.x(), y: e.target.y() });
  }, [road.id, updateRoad]);

  return (
    <Group
      x={road.x}
      y={road.y}
      rotation={road.rotation}
      draggable={toolMode === 'select'}
      onDragEnd={handleDragEnd}
      onClick={handleClick}
      onTap={handleClick}
    >
      {road.template === 'straight' && <StraightRoad road={road} selected={isSelected} />}
      {road.template === 'cross' && <CrossRoad road={road} selected={isSelected} />}
      {road.template === 't-junction' && <TJunctionRoad road={road} selected={isSelected} />}
      {road.template === 'roundabout' && <RoundaboutRoad road={road} selected={isSelected} />}
      {road.template === 'curve' && <CurveRoad road={road} selected={isSelected} />}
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
