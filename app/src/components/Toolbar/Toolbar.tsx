import { useEditorStore } from '../../store/editorStore';
import type { ToolMode, RoadTemplate, VehicleType } from '../../types';

const TOOLS: { mode: ToolMode; icon: string; label: string }[] = [
  { mode: 'select', icon: '↖', label: '选择' },
  { mode: 'road', icon: '🛣', label: '道路' },
  { mode: 'vehicle', icon: '🚗', label: '交通工具' },
  { mode: 'trajectory', icon: '✏️', label: '轨迹' },
  { mode: 'text', icon: 'A', label: '文字' },
  { mode: 'marker', icon: '📌', label: '标记' },
];

const ROAD_TEMPLATES: { template: RoadTemplate; label: string }[] = [
  { template: 'straight', label: '直路' },
  { template: 'cross', label: '十字路口' },
  { template: 't-junction', label: '丁字路口' },
  { template: 'roundabout', label: '环岛' },
  { template: 'curve', label: '弯道' },
];

const VEHICLE_TYPES: { type: VehicleType; icon: string; label: string }[] = [
  { type: 'car', icon: '🚗', label: '轿车' },
  { type: 'suv', icon: '🚙', label: 'SUV' },
  { type: 'truck', icon: '🚛', label: '货车' },
  { type: 'bus', icon: '🚌', label: '客车' },
  { type: 'electric-bike', icon: '🛵', label: '电动车' },
  { type: 'motorcycle', icon: '🏍', label: '摩托车' },
  { type: 'bicycle', icon: '🚲', label: '自行车' },
  { type: 'pedestrian', icon: '🚶', label: '行人' },
  { type: 'obstacle', icon: '⚠️', label: '障碍物' },
];

export function Toolbar() {
  const toolMode = useEditorStore((s) => s.toolMode);
  const setToolMode = useEditorStore((s) => s.setToolMode);
  const setPendingRoadType = useEditorStore((s) => s.setPendingRoadType);
  const setPendingVehicleType = useEditorStore((s) => s.setPendingVehicleType);
  const pendingRoadType = useEditorStore((s) => s.pendingRoadType);
  const pendingVehicleType = useEditorStore((s) => s.pendingVehicleType);
  const selection = useEditorStore((s) => s.selection);
  const addTrajectory = useEditorStore((s) => s.addTrajectory);
  const setSelection = useEditorStore((s) => s.setSelection);

  const handleRoadClick = (template: RoadTemplate) => {
    setPendingRoadType(template);
  };

  const handleVehicleClick = (type: VehicleType) => {
    setPendingVehicleType(type);
  };

  const handleTrajectoryClick = () => {
    if (selection?.type === 'vehicle') {
      const id = addTrajectory(selection.id);
      setSelection({ type: 'trajectory', id });
    }
  };

  return (
    <div className="toolbar">
      <div className="toolbar-section">
        <div className="toolbar-title">工具</div>
        {TOOLS.map((t) => (
          <button
            key={t.mode}
            className={`toolbar-btn ${toolMode === t.mode ? 'active' : ''}`}
            onClick={() => setToolMode(t.mode)}
            title={t.label}
          >
            <span className="toolbar-btn-icon">{t.icon}</span>
            <span className="toolbar-btn-label">{t.label}</span>
          </button>
        ))}
      </div>

      {toolMode === 'road' && (
        <div className="toolbar-section">
          <div className="toolbar-title">路口模板</div>
          <div className="toolbar-hint">选择后点击画布放置</div>
          {ROAD_TEMPLATES.map((r) => (
            <button
              key={r.template}
              className={`toolbar-btn sub ${pendingRoadType === r.template ? 'active' : ''}`}
              onClick={() => handleRoadClick(r.template)}
            >
              {r.label}
            </button>
          ))}
        </div>
      )}

      {toolMode === 'vehicle' && (
        <div className="toolbar-section">
          <div className="toolbar-title">交通工具类型</div>
          <div className="toolbar-hint">选择后点击画布放置</div>
          {VEHICLE_TYPES.map((v) => (
            <button
              key={v.type}
              className={`toolbar-btn sub ${pendingVehicleType === v.type ? 'active' : ''}`}
              onClick={() => handleVehicleClick(v.type)}
            >
              <span>{v.icon}</span>
              <span>{v.label}</span>
            </button>
          ))}
        </div>
      )}

      {toolMode === 'trajectory' && (
        <div className="toolbar-section">
          <div className="toolbar-title">轨迹</div>
          <button
            className="toolbar-btn sub"
            onClick={handleTrajectoryClick}
            disabled={selection?.type !== 'vehicle'}
          >
            为选中交通工具创建轨迹
          </button>
          <div className="toolbar-hint">
            {selection?.type === 'vehicle'
              ? '点击画布添加路径点'
              : '请先选择一个交通工具'}
          </div>
        </div>
      )}

      <div className="toolbar-section" style={{ marginTop: 'auto', paddingTop: 12, borderTop: '1px solid #e2e8f0' }}>
        <div className="toolbar-title">快捷键</div>
        <div className="toolbar-hint">空格: 拖动画布</div>
        <div className="toolbar-hint">Delete: 删除选中</div>
        <div className="toolbar-hint">滚轮: 缩放</div>
      </div>
    </div>
  );
}
