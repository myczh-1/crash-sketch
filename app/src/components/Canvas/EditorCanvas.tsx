import { useRef, useCallback, useEffect, useState } from 'react';
import { Stage, Layer, Line, Circle, Text, Group } from 'react-konva';
import type Konva from 'konva';
import { useEditorStore } from '../../store/editorStore';
import { RoadLayer } from '../Road/RoadLayer';
import { VehicleLayer } from '../Vehicle/VehicleLayer';
import { TrajectoryLayer } from '../Trajectory/TrajectoryLayer';
import { TextLayer } from './TextLayer';
import { MarkerLayer } from './MarkerLayer';
import { checkRectCollision, getPointOnPath } from '../../utils/geometry';

export function EditorCanvas() {
  const stageRef = useRef<Konva.Stage>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const animRef = useRef<number>(0);

  const toolMode = useEditorStore((s) => s.toolMode);
  const zoom = useEditorStore((s) => s.zoom);
  const panX = useEditorStore((s) => s.panX);
  const panY = useEditorStore((s) => s.panY);
  const setZoom = useEditorStore((s) => s.setZoom);
  const setPan = useEditorStore((s) => s.setPan);
  const setSelection = useEditorStore((s) => s.setSelection);
  const addRoad = useEditorStore((s) => s.addRoad);
  const addVehicle = useEditorStore((s) => s.addVehicle);
  const addTrajectory = useEditorStore((s) => s.addTrajectory);
  const addText = useEditorStore((s) => s.addText);
  const addMarker = useEditorStore((s) => s.addMarker);
  const addPathPoint = useEditorStore((s) => s.addPathPoint);
  const selection = useEditorStore((s) => s.selection);
  const animationState = useEditorStore((s) => s.animationState);
  const setAnimationState = useEditorStore((s) => s.setAnimationState);
  const animationSpeed = useEditorStore((s) => s.animationSpeed);
  const setAnimationProgress = useEditorStore((s) => s.setAnimationProgress);
  const addCollision = useEditorStore((s) => s.addCollision);
  const updateVehicle = useEditorStore((s) => s.updateVehicle);
  const removeRoad = useEditorStore((s) => s.removeRoad);
  const removeVehicle = useEditorStore((s) => s.removeVehicle);
  const removeTrajectory = useEditorStore((s) => s.removeTrajectory);
  const removeText = useEditorStore((s) => s.removeText);
  const removeMarker = useEditorStore((s) => s.removeMarker);
  const pendingRoadType = useEditorStore((s) => s.pendingRoadType);
  const pendingVehicleType = useEditorStore((s) => s.pendingVehicleType);

  const [stageSize, setStageSize] = useState({ width: 800, height: 600 });
  const [isPanMode, setIsPanMode] = useState(false);

  // Space key for pan mode
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !e.repeat) {
        e.preventDefault();
        setIsPanMode(true);
      }
      if ((e.key === 'Delete' || e.key === 'Backspace') && !e.repeat) {
        const tag = document.activeElement?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA') return;
        const sel = useEditorStore.getState().selection;
        if (!sel) return;
        switch (sel.type) {
          case 'road': removeRoad(sel.id); break;
          case 'vehicle': removeVehicle(sel.id); break;
          case 'trajectory': removeTrajectory(sel.id); break;
          case 'text': removeText(sel.id); break;
          case 'marker': removeMarker(sel.id); break;
        }
        setSelection(null);
      }
    };
    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') setIsPanMode(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [removeRoad, removeVehicle, removeTrajectory, removeText, removeMarker, setSelection]);

  useEffect(() => {
    const updateSize = () => {
      if (containerRef.current) {
        setStageSize({
          width: containerRef.current.offsetWidth,
          height: containerRef.current.offsetHeight,
        });
      }
    };
    updateSize();
    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, []);

  // Animation loop
  useEffect(() => {
    if (animationState !== 'playing') {
      cancelAnimationFrame(animRef.current);
      return;
    }

    let startTime = 0;
    const duration = 3000 / animationSpeed;

    const animate = (timestamp: number) => {
      if (!startTime) startTime = timestamp;
      const elapsed = timestamp - startTime;
      const t = Math.min(elapsed / duration, 1);
      setAnimationProgress(t);

      const state = useEditorStore.getState();
      for (const traj of state.trajectories) {
        if (traj.points.length < 2) continue;
        const pos = getPointOnPath(traj.points, t);
        const rotation = (traj.motion ?? 'forward') === 'reverse' ? (pos.angle + 180) % 360 : pos.angle;
        updateVehicle(traj.vehicleId, { x: pos.x, y: pos.y, rotation });
      }

      const vehs = useEditorStore.getState().vehicles;
      for (let i = 0; i < vehs.length; i++) {
        for (let j = i + 1; j < vehs.length; j++) {
          const a = vehs[i];
          const b = vehs[j];
          if (checkRectCollision(
            a.x, a.y, a.width * a.scale, a.height * a.scale, a.rotation,
            b.x, b.y, b.width * b.scale, b.height * b.scale, b.rotation,
          )) {
            addCollision({ vehicleAId: a.id, vehicleBId: b.id, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, time: t });
            setAnimationState('paused');
            return;
          }
        }
      }

      if (t >= 1) {
        setAnimationState('finished');
        return;
      }

      animRef.current = requestAnimationFrame(animate);
    };

    animRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animRef.current);
  }, [animationState, animationSpeed, setAnimationProgress, setAnimationState, updateVehicle, addCollision]);

  const handleWheel = useCallback((e: Konva.KonvaEventObject<WheelEvent>) => {
    e.evt.preventDefault();
    setZoom(e.evt.deltaY > 0 ? zoom / 1.05 : zoom * 1.05);
  }, [zoom, setZoom]);

  const handleStageDragEnd = useCallback((e: Konva.KonvaEventObject<DragEvent>) => {
    // Only persist pan when we're actually in pan mode
    if (isPanMode) {
      setPan(e.target.x(), e.target.y());
    }
  }, [setPan, isPanMode]);

  const handleStageClick = useCallback((e: Konva.KonvaEventObject<MouseEvent | TouchEvent>) => {
    const stage = stageRef.current;
    if (!stage) return;
    const pointer = stage.getPointerPosition();
    if (!pointer) return;

    const x = (pointer.x - panX) / zoom;
    const y = (pointer.y - panY) / zoom;

    const clickedOnEmpty = e.target === e.target.getStage();

    // If we have a pending road/vehicle type, place it on click
    const state = useEditorStore.getState();

    if (state.pendingRoadType) {
      const id = addRoad(state.pendingRoadType, x, y);
      setSelection({ type: 'road', id });
      return;
    }

    if (state.pendingVehicleType) {
      const id = addVehicle(state.pendingVehicleType, x, y);
      setSelection({ type: 'vehicle', id });
      return;
    }

    switch (toolMode) {
      case 'text':
        addText(x, y);
        return;
      case 'marker':
        addMarker(x, y);
        return;
      case 'trajectory':
        if (selection?.type === 'trajectory') {
          addPathPoint(selection.id, { x, y });
          setSelection({ type: 'trajectory', id: selection.id });
        } else if (selection?.type === 'vehicle') {
          const tId = addTrajectory(selection.id);
          setSelection({ type: 'trajectory', id: tId });
        }
        return;
    }

    if (clickedOnEmpty) {
      setSelection(null);
    }
  }, [toolMode, addRoad, addVehicle, addText, addMarker, addTrajectory, addPathPoint, selection, setSelection, zoom, panX, panY]);

  const collisions = useEditorStore.getState().collisions;
  const isPlacing = pendingRoadType !== null || pendingVehicleType !== null;

  return (
    <div ref={containerRef} className="editor-canvas-container">
      {isPlacing && (
        <div className="placement-hint">
          点击画布放置{pendingRoadType ? '道路' : '交通工具'}，按 Esc 取消
        </div>
      )}
      <Stage
        ref={stageRef}
        width={stageSize.width}
        height={stageSize.height}
        scaleX={zoom}
        scaleY={zoom}
        x={panX}
        y={panY}
        onWheel={handleWheel}
        onClick={handleStageClick}
        onTap={handleStageClick}
        draggable={isPanMode}
        onDragEnd={handleStageDragEnd}
      >
        <Layer>
          <CanvasGrid width={2000} height={2000} />
        </Layer>

        <Layer>
          <RoadLayer />
          <TrajectoryLayer />
          <VehicleLayer />
          <TextLayer />
          <MarkerLayer />

          {collisions.map((c, idx) => (
            <Group key={`collision-${idx}`}>
              <Circle x={c.x} y={c.y} radius={16} fill="rgba(239,68,68,0.3)" stroke="#ef4444" strokeWidth={2} />
              <Text x={c.x - 4} y={c.y - 6} text="✕" fontSize={14} fill="#ef4444" />
            </Group>
          ))}
        </Layer>
      </Stage>
    </div>
  );
}

function CanvasGrid({ width, height }: { width: number; height: number }) {
  const gridSize = 30;
  const lines: React.ReactNode[] = [];

  for (let i = 0; i <= width / gridSize; i++) {
    lines.push(
      <Line key={`v-${i}`} points={[i * gridSize, 0, i * gridSize, height]} stroke="#e5e7eb" strokeWidth={0.5} />
    );
  }
  for (let i = 0; i <= height / gridSize; i++) {
    lines.push(
      <Line key={`h-${i}`} points={[0, i * gridSize, width, i * gridSize]} stroke="#e5e7eb" strokeWidth={0.5} />
    );
  }

  return <Group>{lines}</Group>;
}
