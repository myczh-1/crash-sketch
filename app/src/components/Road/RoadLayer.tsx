import { useCallback } from 'react';
import { Group, Rect, Line, Circle } from 'react-konva';
import type Konva from 'konva';
import { useEditorStore } from '../../store/editorStore';
import type { RoadConfig, DividerType, EdgeType } from '../../types';

const LANE_W = 30;
const EDGE_W = 14; // width for bike lane / fence / sidewalk

/* ── helpers ── */

function dividerColor(d: DividerType): string {
  if (d === 'green-belt') return '#86efac';
  if (d === 'guardrail') return '#94a3b8';
  if (d === 'white-dashed' || d === 'white-solid') return '#ffffff';
  return '#eab308';
}

function edgeColor(e: EdgeType): string {
  if (e === 'bike-lane') return '#bbf7d0';
  if (e === 'fence') return '#a8a29e';
  if (e === 'sidewalk') return '#e2e8f0';
  return 'transparent';
}


/** Vertical center divider from y0 to y0+length */
function VDivider({ divider, y0, length }: { divider: DividerType; y0: number; length: number }) {
  if (divider === 'none') return null;
  const c = dividerColor(divider);
  if (divider === 'green-belt' || divider === 'guardrail') {
    return <Rect x={-3} y={y0} width={6} height={length} fill={c} cornerRadius={1} />;
  }
  const isDashed = divider === 'white-dashed';
  return (
    <>
      <Line points={[0, y0, 0, y0 + length]} stroke={c} strokeWidth={isDashed ? 1 : 2} dash={isDashed ? [8, 6] : undefined} />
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
  const isDashed = divider === 'white-dashed';
  return (
    <>
      <Line points={[x0, 0, x0 + length, 0]} stroke={c} strokeWidth={isDashed ? 1 : 2} dash={isDashed ? [8, 6] : undefined} />
      {divider === 'double-yellow' && <Line points={[x0, 4, x0 + length, 4]} stroke={c} strokeWidth={2} />}
    </>
  );
}

function dashedLane(x: number, y0: number, y1: number, key: string) {
  return <Line key={key} points={[x, y0, x, y1]} stroke="#ffffff" strokeWidth={1} dash={[10, 8]} />;
}

function dashedLaneH(y: number, x0: number, x1: number, key: string) {
  return <Line key={key} points={[x0, y, x1, y]} stroke="#ffffff" strokeWidth={1} dash={[10, 8]} />;
}

function stopLine(x0: number, x1: number, y: number, key: string) {
  return <Line key={key} points={[x0, y, x1, y]} stroke="#ffffff" strokeWidth={3} />;
}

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

function dirArrowsH(y: number, x0: number, x1: number, direction: 'left' | 'right', key: string) {
  const nodes: React.ReactNode[] = [];
  const range = x1 - x0;
  for (let r = -1; r <= 1; r++) {
    const ax = x0 + range / 2 + r * (range / 3);
    const dx = direction === 'right' ? 1 : -1;
    nodes.push(
      <Line key={`${key}-${r}`}
        points={[ax - 10 * dx, y, ax + 10 * dx, y, ax + 4 * dx, y - 5, ax + 10 * dx, y, ax + 4 * dx, y + 5]}
        stroke="#9ca3af" strokeWidth={1.5} />
    );
  }
  return nodes;
}

/** Edge strip: vertical (for straight road) */
function VEdge({ edge, x, y0, length, side }: { edge: EdgeType; x: number; y0: number; length: number; side: 'left' | 'right' }) {
  if (edge === 'none') return null;
  const offset = side === 'left' ? -EDGE_W : 0;
  const nodes: React.ReactNode[] = [
    <Rect key="bg" x={x + offset} y={y0} width={EDGE_W} height={length} fill={edgeColor(edge)} cornerRadius={1} />,
  ];
  if (edge === 'fence') {
    // Fence posts
    for (let i = 0; i < length; i += 20) {
      nodes.push(<Line key={`fp-${i}`} points={[x + offset, y0 + i, x + offset + EDGE_W, y0 + i]} stroke="#78716c" strokeWidth={1} />);
    }
    nodes.push(<Line key="rail" points={[x + offset + EDGE_W / 2, y0, x + offset + EDGE_W / 2, y0 + length]} stroke="#78716c" strokeWidth={2} />);
  }
  if (edge === 'bike-lane') {
    const cx = x + offset + EDGE_W / 2;
    for (let i = 0; i < length; i += 40) {
      nodes.push(<Line key={`bl-${i}`} points={[cx - 4, y0 + i + 10, cx, y0 + i, cx + 4, y0 + i + 10]} stroke="#16a34a" strokeWidth={1.5} />);
    }
  }
  if (edge === 'sidewalk') {
    const cx = x + offset + EDGE_W / 2;
    for (let i = 0; i < length; i += 15) {
      nodes.push(<Rect key={`sw-${i}`} x={cx - 5} y={y0 + i} width={10} height={8} fill="transparent" stroke="#94a3b8" strokeWidth={0.5} />);
    }
  }
  return <Group>{nodes}</Group>;
}

/** Edge strip: horizontal (for cross/T junction arms) */
function HEdge({ edge, y, x0, length, side }: { edge: EdgeType; y: number; x0: number; length: number; side: 'top' | 'bottom' }) {
  if (edge === 'none') return null;
  const offset = side === 'top' ? -EDGE_W : 0;
  const nodes: React.ReactNode[] = [
    <Rect key="bg" x={x0} y={y + offset} width={length} height={EDGE_W} fill={edgeColor(edge)} cornerRadius={1} />,
  ];
  if (edge === 'fence') {
    for (let i = 0; i < length; i += 20) {
      nodes.push(<Line key={`fp-${i}`} points={[x0 + i, y + offset, x0 + i, y + offset + EDGE_W]} stroke="#78716c" strokeWidth={1} />);
    }
    nodes.push(<Line key="rail" points={[x0, y + offset + EDGE_W / 2, x0 + length, y + offset + EDGE_W / 2]} stroke="#78716c" strokeWidth={2} />);
  }
  if (edge === 'bike-lane') {
    const cy = y + offset + EDGE_W / 2;
    for (let i = 0; i < length; i += 40) {
      nodes.push(<Line key={`bl-${i}`} points={[x0 + i, cy - 4, x0 + i + 10, cy, x0 + i, cy + 4]} stroke="#16a34a" strokeWidth={1.5} />);
    }
  }
  if (edge === 'sidewalk') {
    const cy = y + offset + EDGE_W / 2;
    for (let i = 0; i < length; i += 15) {
      nodes.push(<Rect key={`sw-${i}`} x={x0 + i} y={cy - 4} width={8} height={10} fill="transparent" stroke="#94a3b8" strokeWidth={0.5} />);
    }
  }
  return <Group>{nodes}</Group>;
}

/* ── straight road ── */

function StraightRoad({ road, selected }: { road: RoadConfig; selected: boolean }) {
  const total = road.laneCount * 2;
  const w = total * LANE_W;
  const halfW = w / 2;
  const halfL = road.length / 2;
  const edgeW = road.leftEdge !== 'none' || road.rightEdge !== 'none' ? EDGE_W : 0;

  const nodes: React.ReactNode[] = [
    <Rect key="bg" x={-halfW - (road.leftEdge !== 'none' ? EDGE_W : 0)} y={-halfL}
      width={w + edgeW + (road.rightEdge !== 'none' ? EDGE_W : 0)} height={road.length}
      fill="#e5e7eb" stroke={selected ? '#3b82f6' : '#9ca3af'} strokeWidth={selected ? 3 : 1} cornerRadius={2} />,
    <Line key="el" points={[-halfW, -halfL, -halfW, halfL]} stroke="#fff" strokeWidth={2} />,
    <Line key="er" points={[halfW, -halfL, halfW, halfL]} stroke="#fff" strokeWidth={2} />,
  ];

  for (let i = 1; i < total; i++) {
    if (i === road.laneCount) continue;
    const lx = -halfW + i * LANE_W;
    nodes.push(dashedLane(lx, -halfL, halfL, `ld-${i}`));
  }

  nodes.push(<VDivider key="cd" divider={road.divider} y0={-halfL} length={road.length} />);

  for (let a = 0; a < road.laneCount; a++) {
    const ax = -halfW + a * LANE_W + LANE_W / 2;
    nodes.push(...dirArrows(ax, -halfL, halfL, 'down', `al-${a}`));
  }
  for (let a = 0; a < road.laneCount; a++) {
    const ax = a * LANE_W + LANE_W / 2;
    nodes.push(...dirArrows(ax, -halfL, halfL, 'up', `ar-${a}`));
  }

  // Edges
  nodes.push(<VEdge key="edge-l" edge={road.leftEdge} x={-halfW} y0={-halfL} length={road.length} side="left" />);
  nodes.push(<VEdge key="edge-r" edge={road.rightEdge} x={halfW} y0={-halfL} length={road.length} side="right" />);

  return <>{nodes}</>;
}

/* ── cross intersection ── */

function CrossRoad({ road, selected }: { road: RoadConfig; selected: boolean }) {
  const hLanes = road.laneCount;
  const vLanes = road.crossLaneCount ?? road.laneCount;
  const hTotal = hLanes * 2;
  const vTotal = vLanes * 2;
  const hW = hTotal * LANE_W;
  const vW = vTotal * LANE_W;
  const halfHW = hW / 2;
  const halfVW = vW / 2;
  const halfL = road.length / 2;
  const bgStroke = selected ? '#3b82f6' : '#9ca3af';
  const bgStrokeW = selected ? 3 : 1;
  const nodes: React.ReactNode[] = [];

  // Background — horizontal road
  nodes.push(
    <Rect key="h" x={-halfL} y={-halfVW} width={road.length} height={vW}
      fill="#e5e7eb" stroke={bgStroke} strokeWidth={bgStrokeW} cornerRadius={2} />,
    // Vertical road
    <Rect key="v" x={-halfHW} y={-halfL} width={hW} height={road.length}
      fill="#e5e7eb" stroke={bgStroke} strokeWidth={bgStrokeW} cornerRadius={2} />,
    // Center intersection block
    <Rect key="cx" x={-halfHW} y={-halfVW} width={hW} height={vW} fill="#d1d5db" />,
  );

  // Edge lines — horizontal arms
  nodes.push(
    <Line key="h-et" points={[-halfL, -halfVW, -halfHW, -halfVW]} stroke="#fff" strokeWidth={2} />,
    <Line key="h-eb" points={[-halfL, halfVW, -halfHW, halfVW]} stroke="#fff" strokeWidth={2} />,
    <Line key="h2-et" points={[halfHW, -halfVW, halfL, -halfVW]} stroke="#fff" strokeWidth={2} />,
    <Line key="h2-eb" points={[halfHW, halfVW, halfL, halfVW]} stroke="#fff" strokeWidth={2} />,
  );
  // Edge lines — vertical arms
  nodes.push(
    <Line key="v-el" points={[-halfHW, -halfL, -halfHW, -halfVW]} stroke="#fff" strokeWidth={2} />,
    <Line key="v-er" points={[halfHW, -halfL, halfHW, -halfVW]} stroke="#fff" strokeWidth={2} />,
    <Line key="v2-el" points={[-halfHW, halfVW, -halfHW, halfL]} stroke="#fff" strokeWidth={2} />,
    <Line key="v2-er" points={[halfHW, halfVW, halfHW, halfL]} stroke="#fff" strokeWidth={2} />,
  );

  // Lane dashes — horizontal arms (uses hLanes)
  for (let i = 1; i < hTotal; i++) {
    if (i === hLanes) continue;
    const ly = -halfVW + i * LANE_W;
    nodes.push(dashedLaneH(ly, -halfL, -halfHW, `hl-${i}`));
    nodes.push(dashedLaneH(ly, halfHW, halfL, `hr-${i}`));
  }
  // Lane dashes — vertical arms (uses vLanes)
  for (let i = 1; i < vTotal; i++) {
    if (i === vLanes) continue;
    const lx = -halfHW + i * LANE_W;
    nodes.push(<Line key={`vt-${i}`} points={[lx, -halfL, lx, -halfVW]} stroke="#fff" strokeWidth={1} dash={[10, 8]} />);
    nodes.push(<Line key={`vb-${i}`} points={[lx, halfVW, lx, halfL]} stroke="#fff" strokeWidth={1} dash={[10, 8]} />);
  }

  // Center dividers — horizontal arms
  nodes.push(<HDivider key="hd-l" divider={road.divider} x0={-halfL} length={halfL - halfHW} />);
  nodes.push(<HDivider key="hd-r" divider={road.divider} x0={halfHW} length={halfL - halfHW} />);
  // Center dividers — vertical arms
  nodes.push(<VDivider key="vd-t" divider={road.divider} y0={-halfL} length={halfL - halfVW} />);
  nodes.push(<VDivider key="vd-b" divider={road.divider} y0={halfVW} length={halfL - halfVW} />);

  // Stop lines
  nodes.push(stopLine(-halfHW, halfHW, -halfVW, 'sl-t'));
  nodes.push(stopLine(-halfHW, halfHW, halfVW, 'sl-b'));
  nodes.push(<Line key="sl-l" points={[-halfHW, -halfVW, -halfHW, halfVW]} stroke="#fff" strokeWidth={3} />);
  nodes.push(<Line key="sl-r" points={[halfHW, -halfVW, halfHW, halfVW]} stroke="#fff" strokeWidth={3} />);

  // Direction arrows — horizontal arms
  for (let a = 0; a < hLanes; a++) {
    const ay = -halfVW + a * LANE_W + LANE_W / 2;
    nodes.push(...dirArrowsH(ay, -halfL, -halfHW, 'left', `hal-${a}`));
    nodes.push(...dirArrowsH(ay, halfHW, halfL, 'right', `har-${a}`));
  }

  // Edges
  nodes.push(<HEdge key="edge-t" edge={road.leftEdge} y={-halfVW} x0={-halfL} length={road.length} side="top" />);
  nodes.push(<HEdge key="edge-b" edge={road.rightEdge} y={halfVW} x0={-halfL} length={road.length} side="bottom" />);
  nodes.push(<VEdge key="edge-l" edge={road.leftEdge} x={-halfHW} y0={-halfL} length={road.length} side="left" />);
  nodes.push(<VEdge key="edge-r" edge={road.rightEdge} x={halfHW} y0={-halfL} length={road.length} side="right" />);

  return <>{nodes}</>;
}

/* ── T-junction ── */

function TJunctionRoad({ road, selected }: { road: RoadConfig; selected: boolean }) {
  const hLanes = road.laneCount;
  const vLanes = road.crossLaneCount ?? road.laneCount;
  const hTotal = hLanes * 2;
  const vTotal = vLanes * 2;
  const hW = hTotal * LANE_W;
  const vW = vTotal * LANE_W;
  const halfHW = hW / 2;
  const halfVW = vW / 2;
  const halfL = road.length / 2;
  const bgStroke = selected ? '#3b82f6' : '#9ca3af';
  const bgStrokeW = selected ? 3 : 1;
  const nodes: React.ReactNode[] = [];

  nodes.push(
    <Rect key="main" x={-halfL} y={-halfVW} width={road.length} height={vW}
      fill="#e5e7eb" stroke={bgStroke} strokeWidth={bgStrokeW} cornerRadius={2} />,
    <Rect key="branch" x={-halfHW} y={0} width={hW} height={halfL}
      fill="#e5e7eb" stroke={bgStroke} strokeWidth={bgStrokeW} cornerRadius={2} />,
    <Rect key="cx" x={-halfHW} y={-halfVW} width={hW} height={vW} fill="#d1d5db" />,
  );

  // Edge lines — main road
  nodes.push(
    <Line key="m-et" points={[-halfL, -halfVW, -halfHW, -halfVW]} stroke="#fff" strokeWidth={2} />,
    <Line key="m-eb" points={[-halfL, halfVW, -halfHW, halfVW]} stroke="#fff" strokeWidth={2} />,
    <Line key="m2-et" points={[halfHW, -halfVW, halfL, -halfVW]} stroke="#fff" strokeWidth={2} />,
    <Line key="m2-eb" points={[halfHW, halfVW, halfL, halfVW]} stroke="#fff" strokeWidth={2} />,
  );
  // Edge lines — branch
  nodes.push(
    <Line key="b-el" points={[-halfHW, halfVW, -halfHW, halfL]} stroke="#fff" strokeWidth={2} />,
    <Line key="b-er" points={[halfHW, halfVW, halfHW, halfL]} stroke="#fff" strokeWidth={2} />,
  );

  // Lane dashes — main road (hLanes)
  for (let i = 1; i < hTotal; i++) {
    if (i === hLanes) continue;
    const ly = -halfVW + i * LANE_W;
    nodes.push(dashedLaneH(ly, -halfL, -halfHW, `ml-${i}`));
    nodes.push(dashedLaneH(ly, halfHW, halfL, `mr-${i}`));
  }
  // Lane dashes — branch (vLanes)
  for (let i = 1; i < vTotal; i++) {
    if (i === vLanes) continue;
    const lx = -halfHW + i * LANE_W;
    nodes.push(<Line key={`bl-${i}`} points={[lx, halfVW, lx, halfL]} stroke="#fff" strokeWidth={1} dash={[10, 8]} />);
  }

  // Center dividers
  nodes.push(<HDivider key="hd-l" divider={road.divider} x0={-halfL} length={halfL - halfHW} />);
  nodes.push(<HDivider key="hd-r" divider={road.divider} x0={halfHW} length={halfL - halfHW} />);
  nodes.push(<VDivider key="vd-b" divider={road.divider} y0={halfVW} length={halfL - halfVW} />);

  // Stop line
  nodes.push(stopLine(-halfHW, halfHW, halfVW, 'sl-branch'));

  // Direction arrows — main road
  for (let a = 0; a < hLanes; a++) {
    const ay = -halfVW + a * LANE_W + LANE_W / 2;
    nodes.push(...dirArrowsH(ay, -halfL, -halfHW, 'left', `mal-${a}`));
    nodes.push(...dirArrowsH(ay, halfHW, halfL, 'right', `mar-${a}`));
  }

  // Edges
  nodes.push(<HEdge key="edge-t" edge={road.leftEdge} y={-halfVW} x0={-halfL} length={road.length} side="top" />);
  nodes.push(<HEdge key="edge-b" edge={road.rightEdge} y={halfVW} x0={-halfL} length={road.length} side="bottom" />);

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

  const arms = [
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
        {road.divider !== 'none' && road.divider !== 'white-dashed' && (
          <Line key="adiv" points={[0, -outerR - armLen, 0, -outerR]}
            stroke={dividerColor(road.divider)} strokeWidth={2} />
        )}
      </Group>
    );
  }

  nodes.push(<Circle key="outer" x={0} y={0} radius={outerR} fill="#e5e7eb" stroke={bgStroke} strokeWidth={bgStrokeW} />);
  nodes.push(<Circle key="inner" x={0} y={0} radius={innerR} fill="#86efac" stroke="#22c55e" strokeWidth={2} />);
  nodes.push(<Circle key="lane-ring" x={0} y={0} radius={(outerR + innerR) / 2} fill="transparent" stroke="#ffffff" strokeWidth={1} dash={[10, 8]} />);

  for (let a = 0; a < 4; a++) {
    const angle = a * 90 + 45;
    const rad = angle * Math.PI / 180;
    const midR = (outerR + innerR) / 2;
    const ax = midR * Math.cos(rad);
    const ay = midR * Math.sin(rad);
    nodes.push(
      <Line key={`ca-${a}`}
        points={[ax - 8 * Math.sin(rad), ay + 8 * Math.cos(rad), ax + 8 * Math.sin(rad), ay - 8 * Math.cos(rad)]}
        stroke="#9ca3af" strokeWidth={1.5} />
    );
  }

  return <>{nodes}</>;
}

/* ── curve road ── */

function CurveRoad({ road, selected }: { road: RoadConfig; selected: boolean }) {
  const total = road.laneCount * 2;
  const w = total * LANE_W;
  const halfW = w / 2;
  const halfL = road.length / 2;
  const bgStroke = selected ? '#3b82f6' : '#9ca3af';
  const bgStrokeW = selected ? 3 : 1;
  const bendX = halfL * 0.5;
  const nodes: React.ReactNode[] = [];

  nodes.push(
    <Rect key="h" x={-halfL} y={-halfW} width={halfL + bendX} height={w}
      fill="#e5e7eb" stroke={bgStroke} strokeWidth={bgStrokeW} cornerRadius={2} />,
    <Rect key="v" x={bendX - halfW} y={-halfW} width={w} height={halfL + halfW}
      fill="#e5e7eb" stroke={bgStroke} strokeWidth={bgStrokeW} cornerRadius={2} />,
    <Rect key="corner" x={bendX - halfW} y={-halfW} width={w} height={w} fill="#d1d5db" />,
  );

  nodes.push(
    <Line key="et" points={[-halfL, -halfW, bendX - halfW, -halfW]} stroke="#fff" strokeWidth={2} />,
    <Line key="eb" points={[-halfL, halfW, bendX - halfW, halfW]} stroke="#fff" strokeWidth={2} />,
    <Line key="el" points={[bendX - halfW, halfW, bendX - halfW, halfL]} stroke="#fff" strokeWidth={2} />,
    <Line key="er" points={[bendX + halfW, -halfW, bendX + halfW, halfL]} stroke="#fff" strokeWidth={2} />,
  );

  nodes.push(<HDivider key="hd" divider={road.divider} x0={-halfL} length={halfL + bendX - halfW} />);
  nodes.push(<VDivider key="vd" divider={road.divider} y0={-halfW} length={halfL + halfW} />);

  return <>{nodes}</>;
}

/* ── RoadShape ── */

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
