import { Undo2, Redo2, Save } from 'lucide-react';

export default function EditorToolbar({
  onUndo,
  onRedo,
  canUndo,
  canRedo,
  viewMode,
  onViewModeChange,
  onSave,
  saving,
}) {
  return (
    <div className="studio-toolbar">
      {/* Undo / Redo */}
      <div className="toolbar-group">
        <button className="toolbar-btn" onClick={onUndo} disabled={!canUndo} title="Undo (Ctrl+Z)">
          <Undo2 size={16} />
        </button>
        <button className="toolbar-btn" onClick={onRedo} disabled={!canRedo} title="Redo (Ctrl+Y)">
          <Redo2 size={16} />
        </button>
      </div>

      {/* View mode & Save — pushed to right */}
      <div className="toolbar-group" style={{ marginLeft: 'auto', borderRight: 'none' }}>
        <div className="view-toggle-wrapper">
          <button className={`view-toggle-btn ${viewMode === '2d' ? 'active' : ''}`} onClick={() => onViewModeChange('2d')}>
            2D
          </button>
          <button className={`view-toggle-btn ${viewMode === '3d' ? 'active' : ''}`} onClick={() => onViewModeChange('3d')}>
            3D
          </button>
        </div>
        <button className="btn btn-primary btn-sm" onClick={onSave} disabled={saving}>
          <Save size={14} /> {saving ? 'Saving…' : 'Save'}
        </button>
      </div>
    </div>
  );
}
