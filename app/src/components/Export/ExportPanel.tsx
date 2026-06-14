import { useCallback, useRef } from 'react';
import { useEditorStore } from '../../store/editorStore';

export function ExportPanel() {
  const exportProject = useEditorStore((s) => s.exportProject);
  const importProject = useEditorStore((s) => s.importProject);
  const clearProject = useEditorStore((s) => s.clearProject);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleExportPNG = useCallback(() => {
    const stage = document.querySelector('.konvajs-content canvas') as HTMLCanvasElement | null;
    if (!stage) return;

    const link = document.createElement('a');
    link.download = 'crash-sketch.png';
    link.href = stage.toDataURL('image/png');
    link.click();
  }, []);

  const handleExportSVG = useCallback(() => {
    // For SVG export we serialize the project data as an SVG manually
    const data = exportProject();
    const w = data.canvasWidth;
    const h = data.canvasHeight;

    let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">`;
    svg += `<rect width="${w}" height="${h}" fill="#f8fafc"/>`;

    // Roads
    for (const road of data.roads) {
      const totalLanes = road.laneCount * 2;
      const laneW = 30;
      const totalW = totalLanes * laneW;
      svg += `<g transform="translate(${road.x},${road.y}) rotate(${road.rotation})">`;
      svg += `<rect x="${-totalW / 2}" y="${-road.length / 2}" width="${totalW}" height="${road.length}" fill="#e5e7eb" stroke="#9ca3af" stroke-width="1" rx="2"/>`;
      for (let i = 1; i < totalLanes; i++) {
        if (i === road.laneCount) continue;
        const lx = -totalW / 2 + i * laneW;
        svg += `<line x1="${lx}" y1="${-road.length / 2}" x2="${lx}" y2="${road.length / 2}" stroke="#ffffff" stroke-width="1" stroke-dasharray="10,8"/>`;
      }
      // Center divider
      if (road.divider !== 'none') {
        const divColor = road.divider === 'green-belt' ? '#86efac' : road.divider === 'guardrail' ? '#94a3b8' : '#eab308';
        if (road.divider === 'double-yellow') {
          svg += `<line x1="0" y1="${-road.length / 2}" x2="0" y2="${road.length / 2}" stroke="${divColor}" stroke-width="2"/>`;
          svg += `<line x1="4" y1="${-road.length / 2}" x2="4" y2="${road.length / 2}" stroke="${divColor}" stroke-width="2"/>`;
        } else if (road.divider === 'single-yellow') {
          svg += `<line x1="0" y1="${-road.length / 2}" x2="0" y2="${road.length / 2}" stroke="${divColor}" stroke-width="2"/>`;
        } else {
          svg += `<rect x="-3" y="${-road.length / 2}" width="6" height="${road.length}" fill="${divColor}" rx="1"/>`;
        }
      }
      svg += '</g>';
    }

    // Trajectories
    for (const t of data.trajectories) {
      if (t.points.length < 2) continue;
      const pts = t.points.map((p) => `${p.x},${p.y}`).join(' ');
      const dash = t.style === 'dashed' ? ' stroke-dasharray="12,8"' : '';
      svg += `<polyline points="${pts}" fill="none" stroke="${t.color}" stroke-width="${t.lineWidth}"${dash} stroke-linecap="round" stroke-linejoin="round"/>`;
    }

    // Vehicles
    for (const v of data.vehicles) {
      svg += `<g transform="translate(${v.x},${v.y}) rotate(${v.rotation})">`;
      svg += `<rect x="${-v.width / 2}" y="${-v.height / 2}" width="${v.width}" height="${v.height}" fill="${v.color}" rx="4"/>`;
      svg += `<text x="0" y="${v.height / 2 + 12}" text-anchor="middle" font-size="10" fill="#333" font-weight="bold">${v.label}</text>`;
      svg += '</g>';
    }

    // Texts
    for (const t of data.texts) {
      svg += `<text x="${t.x}" y="${t.y}" font-size="${t.fontSize}" fill="${t.color}" transform="rotate(${t.rotation},${t.x},${t.y})">${escapeXml(t.text)}</text>`;
    }

    // Markers
    for (const m of data.markers) {
      svg += `<g transform="translate(${m.x},${m.y})">`;
      if (m.type === 'cross') {
        svg += `<line x1="${-m.size / 2}" y1="${-m.size / 2}" x2="${m.size / 2}" y2="${m.size / 2}" stroke="${m.color}" stroke-width="3"/>`;
        svg += `<line x1="${m.size / 2}" y1="${-m.size / 2}" x2="${-m.size / 2}" y2="${m.size / 2}" stroke="${m.color}" stroke-width="3"/>`;
      } else if (m.type === 'circle') {
        svg += `<circle cx="0" cy="0" r="${m.size / 2}" fill="none" stroke="${m.color}" stroke-width="3"/>`;
      }
      svg += '</g>';
    }

    svg += '</svg>';

    const blob = new Blob([svg], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.download = 'crash-sketch.svg';
    link.href = url;
    link.click();
    URL.revokeObjectURL(url);
  }, [exportProject]);

  const handleSaveJSON = useCallback(() => {
    const data = exportProject();
    const json = JSON.stringify(data, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.download = 'crash-sketch.json';
    link.href = url;
    link.click();
    URL.revokeObjectURL(url);
  }, [exportProject]);

  const handleLoadJSON = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const handleFileChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(reader.result as string);
        importProject(data);
      } catch {
        alert('文件格式错误');
      }
    };
    reader.readAsText(file);
    // Reset input so same file can be loaded again
    e.target.value = '';
  }, [importProject]);

  const handleNewProject = useCallback(() => {
    if (confirm('确定要新建工程吗？当前未保存的内容将丢失。')) {
      clearProject();
    }
  }, [clearProject]);

  return (
    <div className="export-panel">
      <button className="btn btn-primary" onClick={handleExportPNG}>
        📸 导出 PNG
      </button>
      <button className="btn btn-secondary" onClick={handleExportSVG}>
        🖼 导出 SVG
      </button>
      <button className="btn btn-secondary" onClick={handleSaveJSON}>
        💾 保存工程
      </button>
      <button className="btn btn-secondary" onClick={handleLoadJSON}>
        📂 打开工程
      </button>
      <button className="btn btn-danger" onClick={handleNewProject}>
        🗑 新建
      </button>
      <input
        ref={fileInputRef}
        type="file"
        accept=".json"
        style={{ display: 'none' }}
        onChange={handleFileChange}
      />
    </div>
  );
}

function escapeXml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
