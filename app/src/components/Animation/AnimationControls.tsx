import { useEditorStore } from '../../store/editorStore';

export function AnimationControls() {
  const animationState = useEditorStore((s) => s.animationState);
  const animationSpeed = useEditorStore((s) => s.animationSpeed);
  const animationProgress = useEditorStore((s) => s.animationProgress);
  const setAnimationState = useEditorStore((s) => s.setAnimationState);
  const setAnimationSpeed = useEditorStore((s) => s.setAnimationSpeed);
  const saveInitialPositions = useEditorStore((s) => s.saveInitialPositions);
  const restoreInitialPositions = useEditorStore((s) => s.restoreInitialPositions);
  const collisions = useEditorStore((s) => s.collisions);
  const clearCollisions = useEditorStore((s) => s.clearCollisions);
  const trajectories = useEditorStore((s) => s.trajectories);

  const hasTrajectories = trajectories.length > 0;

  const handlePlay = () => {
    if (animationState === 'idle' || animationState === 'finished') {
      saveInitialPositions();
      clearCollisions();
      setAnimationState('playing');
    } else if (animationState === 'paused') {
      setAnimationState('playing');
    }
  };

  const handlePause = () => {
    if (animationState === 'playing') {
      setAnimationState('paused');
    }
  };

  const handleReset = () => {
    restoreInitialPositions();
    clearCollisions();
  };

  const handleLoop = () => {
    saveInitialPositions();
    clearCollisions();
    setAnimationState('playing');
  };

  return (
    <div className="animation-controls">
      <div className="anim-buttons">
        {animationState === 'playing' ? (
          <button className="btn btn-primary" onClick={handlePause} title="暂停">
            ⏸
          </button>
        ) : (
          <button className="btn btn-primary" onClick={handlePlay} disabled={!hasTrajectories} title="播放">
            ▶
          </button>
        )}
        <button className="btn btn-secondary" onClick={handleReset} title="重置">
          ⏮
        </button>
        <button className="btn btn-secondary" onClick={handleLoop} disabled={!hasTrajectories} title="循环">
          🔁
        </button>
      </div>

      <div className="anim-progress">
        <div className="anim-progress-bar">
          <div className="anim-progress-fill" style={{ width: `${animationProgress * 100}%` }} />
        </div>
        <span className="anim-progress-text">{Math.round(animationProgress * 100)}%</span>
      </div>

      <div className="anim-speed">
        <label>速度</label>
        <input
          type="range"
          min={0.25}
          max={3}
          step={0.25}
          value={animationSpeed}
          onChange={(e) => setAnimationSpeed(Number(e.target.value))}
        />
        <span>{animationSpeed}x</span>
      </div>

      {collisions.length > 0 && (
        <div className="anim-collision">
          ⚠️ 检测到碰撞！{collisions.length} 处
        </div>
      )}
    </div>
  );
}
