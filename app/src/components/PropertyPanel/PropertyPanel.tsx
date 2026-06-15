import { useEditorStore } from '../../store/editorStore';
import type { RoadConfig, Vehicle, Trajectory, TextElement, MarkerElement } from '../../types';

const COLORS = [
  '#3b82f6', '#ef4444', '#10b981', '#f59e0b', '#8b5cf6',
  '#ec4899', '#06b6d4', '#f97316', '#84cc16', '#6b7280',
  '#1e40af', '#dc2626', '#059669', '#d97706', '#7c3aed',
];

function SelectField({ label, value, options, onChange }: {
  label: string; value: string;
  options: { value: string; label: string }[];
  onChange: (v: string) => void;
}) {
  return (
    <div className="prop-field">
      <label>{label}</label>
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </div>
  );
}

function NumberField({ label, value, min, max, step, onChange }: {
  label: string; value: number; min?: number; max?: number; step?: number;
  onChange: (v: number) => void;
}) {
  return (
    <div className="prop-field">
      <label>{label}</label>
      <input type="number" value={value} min={min} max={max} step={step ?? 1} onChange={(e) => onChange(Number(e.target.value))} />
    </div>
  );
}

function ColorField({ label, value, onChange }: {
  label: string; value: string; onChange: (v: string) => void;
}) {
  return (
    <div className="prop-field">
      <label>{label}</label>
      <div className="color-grid">
        {COLORS.map((c) => (
          <button key={c} className={`color-swatch ${value === c ? 'active' : ''}`} style={{ backgroundColor: c }} onClick={() => onChange(c)} />
        ))}
      </div>
    </div>
  );
}

const isCrossLike = (t: string) => t === 'cross' || t === 't-junction';

function RoadProperties({ road }: { road: RoadConfig }) {
  const updateRoad = useEditorStore((s) => s.updateRoad);
  const removeRoad = useEditorStore((s) => s.removeRoad);
  const setSelection = useEditorStore((s) => s.setSelection);
  return (
    <div className="prop-panel-content">
      <h3>道路属性</h3>
      <SelectField label="路口类型" value={road.template} options={[
        { value: 'straight', label: '直路' },
        { value: 'cross', label: '十字路口' },
        { value: 't-junction', label: '丁字路口' },
        { value: 'roundabout', label: '环岛' },
        { value: 'curve', label: '弯道' },
      ]} onChange={(v) => updateRoad(road.id, { template: v as RoadConfig['template'] })} />
      <NumberField label="车道数（横）" value={road.laneCount} min={1} max={6} onChange={(v) => updateRoad(road.id, { laneCount: v })} />
      {isCrossLike(road.template) && (
        <NumberField label="车道数（纵）" value={road.crossLaneCount ?? road.laneCount} min={1} max={6} onChange={(v) => updateRoad(road.id, { crossLaneCount: v })} />
      )}
      <SelectField label="路面类型" value={road.surface} options={[
        { value: 'asphalt', label: '普通道路' },
        { value: 'dirt', label: '农村土路' },
      ]} onChange={(v) => updateRoad(road.id, { surface: v as RoadConfig['surface'] })} />
      <SelectField label="中央分隔" value={road.divider} options={[
        { value: 'none', label: '无' },
        { value: 'white-dashed', label: '白虚线' },
        { value: 'white-solid', label: '白实线' },
        { value: 'single-yellow', label: '单黄线' },
        { value: 'double-yellow', label: '双黄线' },
        { value: 'green-belt', label: '绿化带' },
        { value: 'guardrail', label: '护栏' },
      ]} onChange={(v) => updateRoad(road.id, { divider: v as RoadConfig['divider'] })} />
      <SelectField label="左侧边缘" value={road.leftEdge} options={[
        { value: 'none', label: '无' },
        { value: 'bike-lane', label: '非机动车道' },
        { value: 'fence', label: '栅栏' },
        { value: 'sidewalk', label: '人行道' },
      ]} onChange={(v) => updateRoad(road.id, { leftEdge: v as RoadConfig['leftEdge'] })} />
      <SelectField label="右侧边缘" value={road.rightEdge} options={[
        { value: 'none', label: '无' },
        { value: 'bike-lane', label: '非机动车道' },
        { value: 'fence', label: '栅栏' },
        { value: 'sidewalk', label: '人行道' },
      ]} onChange={(v) => updateRoad(road.id, { rightEdge: v as RoadConfig['rightEdge'] })} />
      <SelectField label="红绿灯" value={road.hasTrafficLights ? 'yes' : 'no'} options={[
        { value: 'no', label: '无' },
        { value: 'yes', label: '有' },
      ]} onChange={(v) => updateRoad(road.id, { hasTrafficLights: v === 'yes' })} />
      <SelectField label="边缘标识" value={road.edgeSign} options={[
        { value: 'none', label: '无' },
        { value: 'yield', label: '让' },
      ]} onChange={(v) => updateRoad(road.id, { edgeSign: v as RoadConfig['edgeSign'] })} />
      <NumberField label="旋转角度" value={road.rotation} min={0} max={359} onChange={(v) => updateRoad(road.id, { rotation: v })} />
      <NumberField label="长度" value={road.length} min={100} max={1200} step={10} onChange={(v) => updateRoad(road.id, { length: v })} />
      <div className="prop-actions">
        <button className="btn btn-danger" onClick={() => { removeRoad(road.id); setSelection(null); }}>删除道路</button>
      </div>
    </div>
  );
}

function VehicleProperties({ vehicle }: { vehicle: Vehicle }) {
  const updateVehicle = useEditorStore((s) => s.updateVehicle);
  const removeVehicle = useEditorStore((s) => s.removeVehicle);
  const copyVehicle = useEditorStore((s) => s.copyVehicle);

  return (
    <div className="prop-panel-content">
      <h3>交通工具属性</h3>
      <div className="prop-field">
        <label>名称</label>
        <input type="text" value={vehicle.label} onChange={(e) => updateVehicle(vehicle.id, { label: e.target.value })} />
      </div>
      <ColorField label="车身/轨迹颜色" value={vehicle.color} onChange={(c) => updateVehicle(vehicle.id, { color: c })} />
      <NumberField label="角度" value={vehicle.rotation} min={0} max={359} onChange={(v) => updateVehicle(vehicle.id, { rotation: v })} />
      <NumberField label="缩放" value={vehicle.scale} min={0.3} max={3} step={0.1} onChange={(v) => updateVehicle(vehicle.id, { scale: v })} />
      <div className="prop-actions">
        <button className="btn btn-secondary" onClick={() => copyVehicle(vehicle.id)}>复制</button>
        <button className="btn btn-danger" onClick={() => removeVehicle(vehicle.id)}>删除</button>
      </div>
    </div>
  );
}

function TrajectoryProperties({ trajectory }: { trajectory: Trajectory }) {
  const updateTrajectory = useEditorStore((s) => s.updateTrajectory);
  const removeTrajectory = useEditorStore((s) => s.removeTrajectory);

  return (
    <div className="prop-panel-content">
      <h3>轨迹属性</h3>
      <SelectField label="线条样式" value={trajectory.style} options={[
        { value: 'solid', label: '实线' },
        { value: 'dashed', label: '虚线' },
      ]} onChange={(v) => updateTrajectory(trajectory.id, { style: v as Trajectory['style'] })} />
      <SelectField label="箭头" value={trajectory.arrow} options={[
        { value: 'none', label: '无' },
        { value: 'single', label: '单箭头' },
        { value: 'double', label: '双箭头' },
      ]} onChange={(v) => updateTrajectory(trajectory.id, { arrow: v as Trajectory['arrow'] })} />
      <SelectField label="行驶方式" value={trajectory.motion} options={[
        { value: 'forward', label: '前进' },
        { value: 'reverse', label: '倒车' },
      ]} onChange={(v) => updateTrajectory(trajectory.id, { motion: v as Trajectory['motion'] })} />
      <NumberField label="线宽" value={trajectory.lineWidth} min={1} max={10} onChange={(v) => updateTrajectory(trajectory.id, { lineWidth: v })} />
      <div className="prop-field"><label>路径点数: {trajectory.points.length}</label></div>
      <ColorField label="颜色" value={trajectory.color} onChange={(c) => updateTrajectory(trajectory.id, { color: c })} />
      <div className="prop-actions">
        <button className="btn btn-danger" onClick={() => removeTrajectory(trajectory.id)}>删除轨迹</button>
      </div>
    </div>
  );
}

function TextProperties({ element }: { element: TextElement }) {
  const updateText = useEditorStore((s) => s.updateText);
  const removeText = useEditorStore((s) => s.removeText);

  return (
    <div className="prop-panel-content">
      <h3>文字属性</h3>
      <div className="prop-field">
        <label>内容</label>
        <textarea value={element.text} rows={3} onChange={(e) => updateText(element.id, { text: e.target.value })} />
      </div>
      <NumberField label="字号" value={element.fontSize} min={8} max={72} onChange={(v) => updateText(element.id, { fontSize: v })} />
      <ColorField label="颜色" value={element.color} onChange={(c) => updateText(element.id, { color: c })} />
      <NumberField label="旋转" value={element.rotation} min={0} max={359} onChange={(v) => updateText(element.id, { rotation: v })} />
      <div className="prop-actions">
        <button className="btn btn-danger" onClick={() => removeText(element.id)}>删除</button>
      </div>
    </div>
  );
}

function MarkerProperties({ marker }: { marker: MarkerElement }) {
  const updateMarker = useEditorStore((s) => s.updateMarker);
  const removeMarker = useEditorStore((s) => s.removeMarker);

  return (
    <div className="prop-panel-content">
      <h3>标记属性</h3>
      <SelectField label="类型" value={marker.type} options={[
        { value: 'cross', label: '叉' },
        { value: 'star', label: '星' },
        { value: 'circle', label: '圆' },
        { value: 'arrow', label: '箭头' },
      ]} onChange={(v) => updateMarker(marker.id, { type: v as MarkerElement['type'] })} />
      <NumberField label="大小" value={marker.size} min={8} max={60} onChange={(v) => updateMarker(marker.id, { size: v })} />
      <ColorField label="颜色" value={marker.color} onChange={(c) => updateMarker(marker.id, { color: c })} />
      <div className="prop-actions">
        <button className="btn btn-danger" onClick={() => removeMarker(marker.id)}>删除</button>
      </div>
    </div>
  );
}

export function PropertyPanel() {
  const selection = useEditorStore((s) => s.selection);
  const roads = useEditorStore((s) => s.roads);
  const vehicles = useEditorStore((s) => s.vehicles);
  const trajectories = useEditorStore((s) => s.trajectories);
  const texts = useEditorStore((s) => s.texts);
  const markers = useEditorStore((s) => s.markers);

  if (!selection) {
    return (
      <div className="property-panel">
        <div className="prop-panel-content empty">
          <div className="prop-empty-icon">🎯</div>
          <p>选择对象查看属性</p>
          <p className="prop-hint">点击画布上的道路、交通工具或轨迹</p>
        </div>
      </div>
    );
  }

  const renderContent = () => {
    switch (selection.type) {
      case 'road': {
        const road = roads.find((r) => r.id === selection.id);
        return road ? <RoadProperties road={road} /> : null;
      }
      case 'vehicle': {
        const vehicle = vehicles.find((v) => v.id === selection.id);
        return vehicle ? <VehicleProperties vehicle={vehicle} /> : null;
      }
      case 'trajectory': {
        const trajectory = trajectories.find((t) => t.id === selection.id);
        return trajectory ? <TrajectoryProperties trajectory={trajectory} /> : null;
      }
      case 'text': {
        const text = texts.find((t) => t.id === selection.id);
        return text ? <TextProperties element={text} /> : null;
      }
      case 'marker': {
        const marker = markers.find((m) => m.id === selection.id);
        return marker ? <MarkerProperties marker={marker} /> : null;
      }
      default: return null;
    }
  };

  return <div className="property-panel">{renderContent()}</div>;
}
