import { useCallback } from 'react';
import { Group, Line, Circle } from 'react-konva';
import { useEditorStore } from '../../store/editorStore';
import type { Trajectory } from '../../types';
import { arrowHeadPoints } from '../../utils/geometry';

function TrajectoryPath({ trajectory }: { trajectory: Trajectory }) {
  const selection = useEditorStore((s) => s.selection);
  const setSelection = useEditorStore((s) => s.setSelection);
  const updatePathPoint = useEditorStore((s) => s.updatePathPoint);
  const toolMode = useEditorStore((s) => s.toolMode);
  const isSelected = selection?.id === trajectory.id;

  const handleClick = useCallback((e: { cancelBubble: boolean }) => {
    const state = useEditorStore.getState();
    if (state.pendingRoadType || state.pendingVehicleType || state.toolMode === 'trajectory') return;

    e.cancelBubble = true;
    setSelection({ type: 'trajectory', id: trajectory.id });
  }, [trajectory.id, setSelection]);

  if (trajectory.points.length === 0) return null;

  const flatPoints: number[] = [];
  for (const p of trajectory.points) {
    flatPoints.push(p.x, p.y);
  }

  const dashArray = trajectory.style === 'dashed' ? [12, 8] : undefined;

  return (
    <Group onClick={handleClick} onTap={handleClick}>
      {trajectory.points.length >= 2 ? (
        <Line
          points={flatPoints}
          stroke={trajectory.color}
          strokeWidth={trajectory.lineWidth}
          dash={dashArray}
          lineCap="round"
          lineJoin="round"
          hitStrokeWidth={12}
        />
      ) : (
        <Circle
          x={trajectory.points[0].x}
          y={trajectory.points[0].y}
          radius={5}
          fill={trajectory.color}
          stroke="#ffffff"
          strokeWidth={2}
        />
      )}

      {trajectory.arrow !== 'none' && trajectory.points.length >= 2 && (() => {
        const first = trajectory.points[0];
        const second = trajectory.points[1];
        const last = trajectory.points[trajectory.points.length - 1];
        const prev = trajectory.points[trajectory.points.length - 2];
        const arrowSize = 12;
        const nodes: React.ReactNode[] = [];

        if (trajectory.arrow === 'double' || trajectory.arrow === 'single') {
          const headPts = arrowHeadPoints(prev.x, prev.y, last.x, last.y, arrowSize);
          nodes.push(
            <Line key="head" points={headPts} closed fill={trajectory.color} stroke={trajectory.color} strokeWidth={1} />
          );
        }

        if (trajectory.arrow === 'double') {
          const tailPts = arrowHeadPoints(second.x, second.y, first.x, first.y, arrowSize);
          nodes.push(
            <Line key="tail" points={tailPts} closed fill={trajectory.color} stroke={trajectory.color} strokeWidth={1} />
          );
        }

        return nodes;
      })()}

      {isSelected && toolMode === 'trajectory' && trajectory.points.map((pt, idx) => (
        <Circle
          key={`cp-${idx}`}
          x={pt.x}
          y={pt.y}
          radius={6}
          fill="#ffffff"
          stroke="#3b82f6"
          strokeWidth={2}
          draggable
          onDragEnd={(e) => {
            updatePathPoint(trajectory.id, idx, {
              x: e.target.x(),
              y: e.target.y(),
            });
          }}
        />
      ))}

      {isSelected && trajectory.points.length >= 2 && (
        <Line
          points={flatPoints}
          stroke="#3b82f6"
          strokeWidth={trajectory.lineWidth + 4}
          opacity={0.3}
          lineCap="round"
          lineJoin="round"
          listening={false}
        />
      )}
    </Group>
  );
}

export function TrajectoryLayer() {
  const trajectories = useEditorStore((s) => s.trajectories);
  return (
    <>
      {trajectories.map((t) => (
        <TrajectoryPath key={t.id} trajectory={t} />
      ))}
    </>
  );
}
