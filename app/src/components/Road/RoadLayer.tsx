import { useCallback } from 'react';
import { Group, Rect, Line, Circle, RegularPolygon, Text } from 'react-konva';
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

function roadFill(road: RoadConfig): string {
  return road.surface === 'dirt' ? '#caa26f' : '#e5e7eb';
}

function roadCenterFill(road: RoadConfig): string {
  return road.surface === 'dirt' ? '#b98d58' : '#d1d5db';
}

function roadLaneColor(road: RoadConfig): string {
  return road.surface === 'dirt' ? 'rgba(255,255,255,0.45)' : '#ffffff';
}

function DirtTexture({ x, y, width, height, horizontal = false }: {
  x: number; y: number; width: number; height: number; horizontal?: boolean;
}) {
  const nodes: React.ReactNode[] = [];
  const count = Math.max(4, Math.floor((horizontal ? width : height) / 42));
  for (let i = 0; i < count; i++) {
    const t = (i + 0.5) / count;
    const jitter = i % 2 === 0 ? -4 : 5;
    if (horizontal) {
      const sx = x + width * t;
      nodes.push(<Line key={i} points={[sx - 14, y + height * 0.38 + jitter, sx + 14, y + height * 0.55 - jitter]} stroke="rgba(90,62,38,0.18)" strokeWidth={2} lineCap="round" />);
    } else {
      const sy = y + height * t;
      nodes.push(<Line key={i} points={[x + width * 0.38 + jitter, sy - 14, x + width * 0.55 - jitter, sy + 14]} stroke="rgba(90,62,38,0.18)" strokeWidth={2} lineCap="round" />);
    }
  }
  return <>{nodes}</>;
}

function TrafficLight({ x, y, rotation = 0 }: { x: number; y: number; rotation?: number }) {
  return (
    <Group x={x} y={y} rotation={rotation}>
      <Rect x={-5} y={-15} width={10} height={30} fill="#1f2937" stroke="#0f172a" strokeWidth={1} cornerRadius={3} />
      <Circle x={0} y={-9} radius={3.2} fill="#ef4444" />
      <Circle x={0} y={0} radius={3.2} fill="#f59e0b" />
      <Circle x={0} y={9} radius={3.2} fill="#22c55e" />
      <Line points={[0, 15, 0, 25]} stroke="#475569" strokeWidth={2} />
    </Group>
  );
}

function YieldSign({ x, y, rotation = 0 }: { x: number; y: number; rotation?: number }) {
  return (
    <Group x={x} y={y} rotation={rotation}>
      <RegularPolygon sides={3} radius={15} rotation={180} fill="#ffffff" stroke="#ef4444" strokeWidth={3} />
      <Text text="让" fontSize={13} fontStyle="bold" fill="#ef4444" x={-7} y={-7} width={14} align="center" listening={false} />
      <Line points={[0, 15, 0, 26]} stroke="#64748b" strokeWidth={2} />
    </Group>
  );
}

function RoadFurniture({ road, width, length }: { road: RoadConfig; width: number; length: number }) {
  const halfW = width / 2;
  const halfL = length / 2;
  const nodes: React.ReactNode[] = [];

  if (road.hasTrafficLights) {
    nodes.push(
      <TrafficLight key="tl-a" x={-halfW - 18} y={-halfL + 28} />,
      <TrafficLight key="tl-b" x={halfW + 18} y={halfL - 28} rotation={180} />,
    );
  }

  if (road.edgeSign === 'yield') {
    nodes.push(
      <YieldSign key="ys-a" x={-halfW - 24} y={-halfL + 58} />,
      <YieldSign key="ys-b" x={halfW + 24} y={halfL - 58} rotation={180} />,
    );
  }

  return <>{nodes}</>;
}

function IntersectionFurniture({ road, halfHW, halfVW }: { road: RoadConfig; halfHW: number; halfVW: number }) {
  const nodes: React.ReactNode[] = [];
  if (road.hasTrafficLights) {
    nodes.push(
      <TrafficLight key="tl-nw" x={-halfHW - 18} y={-halfVW - 18} />,
      <TrafficLight key="tl-ne" x={halfHW + 18} y={-halfVW - 18} rotation={90} />,
      <TrafficLight key="tl-se" x={halfHW + 18} y={halfVW + 18} rotation={180} />,
      <TrafficLight key="tl-sw" x={-halfHW - 18} y={halfVW + 18} rotation={270} />,
    );
  }
  if (road.edgeSign === 'yield') {
    nodes.push(
      <YieldSign key="ys-nw" x={-halfHW - 28} y={-halfVW - 28} />,
      <YieldSign key="ys-ne" x={halfHW + 28} y={-halfVW - 28} rotation={90} />,
      <YieldSign key="ys-se" x={halfHW + 28} y={halfVW + 28} rotation={180} />,
      <YieldSign key="ys-sw" x={-halfHW - 28} y={halfVW + 28} rotation={270} />,
    );
  }
  return <>{nodes}</>;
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

function laneLine(x: number, y0: number, y1: number, key: string, road: RoadConfig) {
  return <Line key={key} points={[x, y0, x, y1]} stroke={roadLaneColor(road)} strokeWidth={1} dash={road.surface === 'dirt' ? [14, 10] : [10, 8]} />;
}

function laneLineH(y: number, x0: number, x1: number, key: string, road: RoadConfig) {
  return <Line key={key} points={[x0, y, x1, y]} stroke={roadLaneColor(road)} strokeWidth={1} dash={road.surface === 'dirt' ? [14, 10] : [10, 8]} />;
}

function stopLine(x0: number, x1: number, y: number, key: string) {
  return <Line key={key} points={[x0, y, x1, y]} stroke="#ffffff" strokeWidth={3} />;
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
      fill={roadFill(road)} stroke={selected ? '#3b82f6' : '#9ca3af'} strokeWidth={selected ? 3 : 1} cornerRadius={2} />,
    road.surface === 'dirt' && <DirtTexture key="texture" x={-halfW} y={-halfL} width={w} height={road.length} />,
    <Line key="el" points={[-halfW, -halfL, -halfW, halfL]} stroke={roadLaneColor(road)} strokeWidth={2} />,
    <Line key="er" points={[halfW, -halfL, halfW, halfL]} stroke={roadLaneColor(road)} strokeWidth={2} />,
  ];

  for (let i = 1; i < total; i++) {
    if (i === road.laneCount) continue;
    const lx = -halfW + i * LANE_W;
    nodes.push(laneLine(lx, -halfL, halfL, `ld-${i}`, road));
  }

  nodes.push(<VDivider key="cd" divider={road.divider} y0={-halfL} length={road.length} />);

  // Edges
  nodes.push(<VEdge key="edge-l" edge={road.leftEdge} x={-halfW} y0={-halfL} length={road.length} side="left" />);
  nodes.push(<VEdge key="edge-r" edge={road.rightEdge} x={halfW} y0={-halfL} length={road.length} side="right" />);
  nodes.push(<RoadFurniture key="furniture" road={road} width={w} length={road.length} />);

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
      fill={roadFill(road)} stroke={bgStroke} strokeWidth={bgStrokeW} cornerRadius={2} />,
    // Vertical road
    <Rect key="v" x={-halfHW} y={-halfL} width={hW} height={road.length}
      fill={roadFill(road)} stroke={bgStroke} strokeWidth={bgStrokeW} cornerRadius={2} />,
    // Center intersection block
    <Rect key="cx" x={-halfHW} y={-halfVW} width={hW} height={vW} fill={roadCenterFill(road)} />,
    road.surface === 'dirt' && <DirtTexture key="texture-h" x={-halfL} y={-halfVW} width={road.length} height={vW} horizontal />,
    road.surface === 'dirt' && <DirtTexture key="texture-v" x={-halfHW} y={-halfL} width={hW} height={road.length} />,
  );

  // Edge lines — horizontal arms
  nodes.push(
    <Line key="h-et" points={[-halfL, -halfVW, -halfHW, -halfVW]} stroke={roadLaneColor(road)} strokeWidth={2} />,
    <Line key="h-eb" points={[-halfL, halfVW, -halfHW, halfVW]} stroke={roadLaneColor(road)} strokeWidth={2} />,
    <Line key="h2-et" points={[halfHW, -halfVW, halfL, -halfVW]} stroke={roadLaneColor(road)} strokeWidth={2} />,
    <Line key="h2-eb" points={[halfHW, halfVW, halfL, halfVW]} stroke={roadLaneColor(road)} strokeWidth={2} />,
  );
  // Edge lines — vertical arms
  nodes.push(
    <Line key="v-el" points={[-halfHW, -halfL, -halfHW, -halfVW]} stroke={roadLaneColor(road)} strokeWidth={2} />,
    <Line key="v-er" points={[halfHW, -halfL, halfHW, -halfVW]} stroke={roadLaneColor(road)} strokeWidth={2} />,
    <Line key="v2-el" points={[-halfHW, halfVW, -halfHW, halfL]} stroke={roadLaneColor(road)} strokeWidth={2} />,
    <Line key="v2-er" points={[halfHW, halfVW, halfHW, halfL]} stroke={roadLaneColor(road)} strokeWidth={2} />,
  );

  // Lane dashes — horizontal arms (uses hLanes)
  for (let i = 1; i < hTotal; i++) {
    if (i === hLanes) continue;
    const ly = -halfVW + i * LANE_W;
    nodes.push(laneLineH(ly, -halfL, -halfHW, `hl-${i}`, road));
    nodes.push(laneLineH(ly, halfHW, halfL, `hr-${i}`, road));
  }
  // Lane dashes — vertical arms (uses vLanes)
  for (let i = 1; i < vTotal; i++) {
    if (i === vLanes) continue;
    const lx = -halfHW + i * LANE_W;
    nodes.push(laneLine(lx, -halfL, -halfVW, `vt-${i}`, road));
    nodes.push(laneLine(lx, halfVW, halfL, `vb-${i}`, road));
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
  nodes.push(<Line key="sl-l" points={[-halfHW, -halfVW, -halfHW, halfVW]} stroke={roadLaneColor(road)} strokeWidth={3} />);
  nodes.push(<Line key="sl-r" points={[halfHW, -halfVW, halfHW, halfVW]} stroke={roadLaneColor(road)} strokeWidth={3} />);

  // Edges
  nodes.push(<HEdge key="edge-t" edge={road.leftEdge} y={-halfVW} x0={-halfL} length={road.length} side="top" />);
  nodes.push(<HEdge key="edge-b" edge={road.rightEdge} y={halfVW} x0={-halfL} length={road.length} side="bottom" />);
  nodes.push(<VEdge key="edge-l" edge={road.leftEdge} x={-halfHW} y0={-halfL} length={road.length} side="left" />);
  nodes.push(<VEdge key="edge-r" edge={road.rightEdge} x={halfHW} y0={-halfL} length={road.length} side="right" />);
  nodes.push(<IntersectionFurniture key="furniture" road={road} halfHW={halfHW} halfVW={halfVW} />);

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
      fill={roadFill(road)} stroke={bgStroke} strokeWidth={bgStrokeW} cornerRadius={2} />,
    <Rect key="branch" x={-halfHW} y={0} width={hW} height={halfL}
      fill={roadFill(road)} stroke={bgStroke} strokeWidth={bgStrokeW} cornerRadius={2} />,
    <Rect key="cx" x={-halfHW} y={-halfVW} width={hW} height={vW} fill={roadCenterFill(road)} />,
    road.surface === 'dirt' && <DirtTexture key="texture-main" x={-halfL} y={-halfVW} width={road.length} height={vW} horizontal />,
    road.surface === 'dirt' && <DirtTexture key="texture-branch" x={-halfHW} y={0} width={hW} height={halfL} />,
  );

  // Edge lines — main road
  nodes.push(
    <Line key="m-et" points={[-halfL, -halfVW, -halfHW, -halfVW]} stroke={roadLaneColor(road)} strokeWidth={2} />,
    <Line key="m-eb" points={[-halfL, halfVW, -halfHW, halfVW]} stroke={roadLaneColor(road)} strokeWidth={2} />,
    <Line key="m2-et" points={[halfHW, -halfVW, halfL, -halfVW]} stroke={roadLaneColor(road)} strokeWidth={2} />,
    <Line key="m2-eb" points={[halfHW, halfVW, halfL, halfVW]} stroke={roadLaneColor(road)} strokeWidth={2} />,
  );
  // Edge lines — branch
  nodes.push(
    <Line key="b-el" points={[-halfHW, halfVW, -halfHW, halfL]} stroke={roadLaneColor(road)} strokeWidth={2} />,
    <Line key="b-er" points={[halfHW, halfVW, halfHW, halfL]} stroke={roadLaneColor(road)} strokeWidth={2} />,
  );

  // Lane dashes — main road (hLanes)
  for (let i = 1; i < hTotal; i++) {
    if (i === hLanes) continue;
    const ly = -halfVW + i * LANE_W;
    nodes.push(laneLineH(ly, -halfL, -halfHW, `ml-${i}`, road));
    nodes.push(laneLineH(ly, halfHW, halfL, `mr-${i}`, road));
  }
  // Lane dashes — branch (vLanes)
  for (let i = 1; i < vTotal; i++) {
    if (i === vLanes) continue;
    const lx = -halfHW + i * LANE_W;
    nodes.push(laneLine(lx, halfVW, halfL, `bl-${i}`, road));
  }

  // Center dividers
  nodes.push(<HDivider key="hd-l" divider={road.divider} x0={-halfL} length={halfL - halfHW} />);
  nodes.push(<HDivider key="hd-r" divider={road.divider} x0={halfHW} length={halfL - halfHW} />);
  nodes.push(<VDivider key="vd-b" divider={road.divider} y0={halfVW} length={halfL - halfVW} />);

  // Stop line
  nodes.push(stopLine(-halfHW, halfHW, halfVW, 'sl-branch'));

  // Edges
  nodes.push(<HEdge key="edge-t" edge={road.leftEdge} y={-halfVW} x0={-halfL} length={road.length} side="top" />);
  nodes.push(<HEdge key="edge-b" edge={road.rightEdge} y={halfVW} x0={-halfL} length={road.length} side="bottom" />);
  nodes.push(<IntersectionFurniture key="furniture" road={road} halfHW={halfHW} halfVW={halfVW} />);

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
        <Rect x={-halfW / 2} y={-outerR - armLen} width={halfW} height={armLen} fill={roadFill(road)} stroke={bgStroke} strokeWidth={bgStrokeW} cornerRadius={2} />
        {road.surface === 'dirt' && <DirtTexture x={-halfW / 2} y={-outerR - armLen} width={halfW} height={armLen} />}
        <Line key="ale" points={[-halfW / 2, -outerR - armLen, -halfW / 2, -outerR]} stroke={roadLaneColor(road)} strokeWidth={2} />
        <Line key="are" points={[halfW / 2, -outerR - armLen, halfW / 2, -outerR]} stroke={roadLaneColor(road)} strokeWidth={2} />
        {road.divider !== 'none' && road.divider !== 'white-dashed' && (
          <Line key="adiv" points={[0, -outerR - armLen, 0, -outerR]}
            stroke={dividerColor(road.divider)} strokeWidth={2} />
        )}
      </Group>
    );
  }

  nodes.push(<Circle key="outer" x={0} y={0} radius={outerR} fill={roadFill(road)} stroke={bgStroke} strokeWidth={bgStrokeW} />);
  nodes.push(<Circle key="inner" x={0} y={0} radius={innerR} fill="#86efac" stroke="#22c55e" strokeWidth={2} />);
  nodes.push(<Circle key="lane-ring" x={0} y={0} radius={(outerR + innerR) / 2} fill="transparent" stroke={roadLaneColor(road)} strokeWidth={1} dash={[10, 8]} />);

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

  nodes.push(<IntersectionFurniture key="furniture" road={road} halfHW={outerR} halfVW={outerR} />);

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
      fill={roadFill(road)} stroke={bgStroke} strokeWidth={bgStrokeW} cornerRadius={2} />,
    <Rect key="v" x={bendX - halfW} y={-halfW} width={w} height={halfL + halfW}
      fill={roadFill(road)} stroke={bgStroke} strokeWidth={bgStrokeW} cornerRadius={2} />,
    <Rect key="corner" x={bendX - halfW} y={-halfW} width={w} height={w} fill={roadCenterFill(road)} />,
    road.surface === 'dirt' && <DirtTexture key="texture-h" x={-halfL} y={-halfW} width={halfL + bendX} height={w} horizontal />,
    road.surface === 'dirt' && <DirtTexture key="texture-v" x={bendX - halfW} y={-halfW} width={w} height={halfL + halfW} />,
  );

  nodes.push(
    <Line key="et" points={[-halfL, -halfW, bendX - halfW, -halfW]} stroke={roadLaneColor(road)} strokeWidth={2} />,
    <Line key="eb" points={[-halfL, halfW, bendX - halfW, halfW]} stroke={roadLaneColor(road)} strokeWidth={2} />,
    <Line key="el" points={[bendX - halfW, halfW, bendX - halfW, halfL]} stroke={roadLaneColor(road)} strokeWidth={2} />,
    <Line key="er" points={[bendX + halfW, -halfW, bendX + halfW, halfL]} stroke={roadLaneColor(road)} strokeWidth={2} />,
  );

  nodes.push(<HDivider key="hd" divider={road.divider} x0={-halfL} length={halfL + bendX - halfW} />);
  nodes.push(<VDivider key="vd" divider={road.divider} y0={-halfW} length={halfL + halfW} />);
  nodes.push(<RoadFurniture key="furniture" road={road} width={w} length={road.length} />);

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
    const state = useEditorStore.getState();
    if (state.pendingRoadType || state.pendingVehicleType || state.toolMode === 'trajectory') return;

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
