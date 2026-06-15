import { useEffect } from 'react';
import { EditorCanvas } from './components/Canvas/EditorCanvas';
import { Toolbar } from './components/Toolbar/Toolbar';
import { PropertyPanel } from './components/PropertyPanel/PropertyPanel';
import { AnimationControls } from './components/Animation/AnimationControls';
import { ExportPanel } from './components/Export/ExportPanel';
import { useEditorStore } from './store/editorStore';
import './App.css';

function App() {
  const zoom = useEditorStore((s) => s.zoom);
  const setZoom = useEditorStore((s) => s.setZoom);
  const setToolMode = useEditorStore((s) => s.setToolMode);

  // Escape to cancel placement mode
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        useEditorStore.setState({
          pendingRoadType: null,
          pendingVehicleType: null,
        });
        setToolMode('select');
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [setToolMode]);

  return (
    <div className="app">
      <header className="top-bar">
        <div className="logo">
          <span className="logo-icon">💥</span>
          <span className="logo-text">CrashSketch</span>
          <span className="logo-sub">事故示意图工具</span>
        </div>
        <ExportPanel />
        <div className="zoom-controls">
          <button className="btn btn-sm" onClick={() => setZoom(zoom / 1.2)}>−</button>
          <span className="zoom-label">{Math.round(zoom * 100)}%</span>
          <button className="btn btn-sm" onClick={() => setZoom(zoom * 1.2)}>+</button>
          <button className="btn btn-sm" onClick={() => setZoom(1)}>重置</button>
        </div>
      </header>

      <div className="main-layout">
        <Toolbar />
        <main className="canvas-area">
          <EditorCanvas />
          <AnimationControls />
        </main>
        <aside className="sidebar">
          <PropertyPanel />
        </aside>
      </div>
    </div>
  );
}

export default App;
