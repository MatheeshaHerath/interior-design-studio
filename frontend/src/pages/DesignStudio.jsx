import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useSearchParams, useNavigate } from 'react-router-dom';
import { apiGet, apiPost, apiPut } from '../utils/api';
import { useToast } from '../components/Toast';
import FurniturePalette from '../editor/FurniturePalette';
import EditorToolbar from '../editor/EditorToolbar';
import Canvas2D from '../editor/Canvas2D';
import Viewer3D from '../editor/Viewer3D';
import { HexColorPicker } from 'react-colorful';
import { Home, Plus, RotateCcw, RotateCw, Trash2, ZoomIn, Palette, PlusCircle } from 'lucide-react';

let furnitureIdCounter = 0;

export default function DesignStudio() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { addToast } = useToast();
  const canvasContainerRef = useRef(null);
  const canvasRef = useRef(null);

  const isNew = !id || id === 'new';
  const roomIdParam = searchParams.get('room');

  const [designName, setDesignName] = useState('');
  const [room, setRoom] = useState(null);
  const [roomId, setRoomId] = useState(roomIdParam || '');
  const [rooms, setRooms] = useState([]);
  const [furniture, setFurniture] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [viewMode, setViewMode] = useState('2d');
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [designId, setDesignId] = useState(isNew ? null : parseInt(id));
  const [newRoomForm, setNewRoomForm] = useState({
    name: '', width: 5, length: 4, height: 2.8,
    shape: 'rectangular', wall_color: '#F5F5F0', floor_color: '#D4A574',
  });

  // Undo/Redo
  const [history, setHistory] = useState([]);
  const [historyIdx, setHistoryIdx] = useState(-1);

  const pushHistory = useCallback((newFurniture) => {
    setHistory((prev) => {
      const trimmed = prev.slice(0, historyIdx + 1);
      return [...trimmed, JSON.stringify(newFurniture)];
    });
    setHistoryIdx((prev) => prev + 1);
  }, [historyIdx]);

  // Load data
  useEffect(() => {
    const load = async () => {
      try {
        const roomsRes = await apiGet('/rooms');
        setRooms(roomsRes.rooms);

        if (!isNew) {
          const designRes = await apiGet(`/designs/${id}`);
          const design = designRes.design;
          setDesignName(design.name);
          setRoomId(design.room_id);
          setRoom({
            name: design.room_name,
            width: design.room_width,
            length: design.room_length,
            height: design.room_height,
            shape: design.room_shape,
            wall_color: design.wall_color,
            floor_color: design.floor_color,
          });
          const layout = Array.isArray(design.furniture_layout) ? design.furniture_layout : [];
          setFurniture(layout);
          furnitureIdCounter = layout.reduce((max, f) => Math.max(max, parseInt(String(f.id).replace('f-', '')) || 0), 0);
          pushHistory(layout);
          setDesignId(parseInt(id));
        } else {
          // Reset state for new design
          setDesignName('');
          setDesignId(null);
          setFurniture([]);
          pushHistory([]);
          setSelectedId(null);
          furnitureIdCounter = 0;

          if (roomIdParam) {
            const roomRes = await apiGet(`/rooms/${roomIdParam}`);
            setRoom(roomRes.room);
            setRoomId(roomIdParam);
          } else {
            setRoom(null);
            setRoomId('');
          }
        }
      } catch (err) {
        addToast('Failed to load data', 'error');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id, isNew, roomIdParam]);

  // Room selection for new designs
  useEffect(() => {
    if (room) return;
    if (roomId && rooms.length > 0) {
      const found = rooms.find((r) => r.id === parseInt(roomId));
      if (found) setRoom(found);
    }
  }, [roomId, rooms, room]);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      if (e.key === 'Delete' || e.key === 'Backspace') {
        if (selectedId) {
          handleDelete();
        }
      }
      if ((e.ctrlKey || e.metaKey) && e.key === 'z') {
        e.preventDefault();
        handleUndo();
      }
      if ((e.ctrlKey || e.metaKey) && e.key === 'y') {
        e.preventDefault();
        handleRedo();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedId, historyIdx, history]);

  const updateFurniture = (newFurniture) => {
    setFurniture(newFurniture);
    pushHistory(newFurniture);
  };

  const handleAddFurniture = (itemData) => {
    furnitureIdCounter++;
    const newItem = {
      ...itemData,
      id: `f-${furnitureIdCounter}`,
      x: (room.width * 80) / 2 - (itemData.width * 80) / 2 + Math.random() * 40 - 20,
      y: (room.length * 80) / 2 - (itemData.depth * 80) / 2 + Math.random() * 40 - 20,
    };
    const newFurniture = [...furniture, newItem];
    updateFurniture(newFurniture);
    setSelectedId(newItem.id);
    addToast(`Added ${itemData.name}`, 'success');
  };

  const handleUpdateItem = (updatedItem) => {
    const newFurniture = furniture.map((f) => (f.id === updatedItem.id ? updatedItem : f));
    updateFurniture(newFurniture);
  };

  const selectedItem = furniture.find((f) => f.id === selectedId);

  const handleScaleChange = (scale) => {
    if (!selectedItem) return;
    handleUpdateItem({ ...selectedItem, scaleX: scale, scaleY: scale });
  };

  const handleRotate = (deg) => {
    if (!selectedItem) return;
    handleUpdateItem({ ...selectedItem, rotation: ((selectedItem.rotation || 0) + deg) % 360 });
  };

  const handleColorChange = (color) => {
    if (!selectedItem) return;
    handleUpdateItem({ ...selectedItem, color });
  };

  const handleApplyAllColor = (color) => {
    const newFurniture = furniture.map((f) => ({ ...f, color }));
    updateFurniture(newFurniture);
    addToast('Applied colour to all furniture', 'info');
  };

  const handleDelete = () => {
    if (!selectedId) return;
    const deletedName = selectedItem?.name;
    const newFurniture = furniture.filter((f) => f.id !== selectedId);
    updateFurniture(newFurniture);
    setSelectedId(null);
    addToast(`Removed ${deletedName}`, 'warning');
  };

  const handleUndo = () => {
    if (historyIdx <= 0) return;
    const newIdx = historyIdx - 1;
    setHistoryIdx(newIdx);
    setFurniture(JSON.parse(history[newIdx]));
    addToast('Undo', 'info');
  };

  const handleRedo = () => {
    if (historyIdx >= history.length - 1) return;
    const newIdx = historyIdx + 1;
    setHistoryIdx(newIdx);
    setFurniture(JSON.parse(history[newIdx]));
    addToast('Redo', 'info');
  };

  const handleSave = async () => {
    if (!designName.trim()) {
      addToast('Please enter a design name', 'warning');
      return;
    }
    setSaving(true);
    try {
      // Capture thumbnail from 2D canvas
      const thumbnail = canvasRef.current?.captureSnapshot() || null;

      // Update room properties (colors, dimensions, name, shape) to persist edits
      if (roomId) {
        await apiPut(`/rooms/${roomId}`, room);
      }

      if (designId) {
        await apiPut(`/designs/${designId}`, {
          name: designName,
          furniture_layout: furniture,
          thumbnail,
        });
        addToast('Design saved successfully', 'success');
      } else {
        const res = await apiPost('/designs', {
          room_id: parseInt(roomId),
          name: designName,
          furniture_layout: furniture,
          thumbnail,
        });
        setDesignId(res.design.id);
        addToast('Design created successfully', 'success');
        navigate(`/design/${res.design.id}`, { replace: true });
      }
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="loading-spinner" style={{ height: '80vh' }}>
        <div className="spinner"></div>
      </div>
    );
  }

  // Room selection for new design
  if (!room) {
    return (
      <div className="room-form-page" style={{ maxWidth: '640px', margin: '40px auto', marginTop: '100px' }}>
        <div className="section-header" style={{ borderBottom: 'none', paddingBottom: 0 }}>
          <div className="section-title-group">
            <div className="section-icon-pill">
              <PlusCircle size={22} />
            </div>
            <div>
              <h2 className="section-title">New Design</h2>
              <div className="section-subtitle">Set up your room dimensions and start designing.</div>
            </div>
          </div>
        </div>
        
        <form className="form-card" onSubmit={async (e) => {
          e.preventDefault();
          try {
            // Create the room first
            const roomRes = await apiPost('/rooms', newRoomForm);
            const createdRoom = roomRes.room;
            setRoom(createdRoom);
            setRoomId(createdRoom.id);
            pushHistory([]);
            addToast('Room created — start designing!', 'success');
          } catch (err) {
            addToast(err.message || 'Failed to create room', 'error');
          }
        }}>
          <div className="form-group">
            <label className="form-label" htmlFor="room-name">Room Name</label>
            <input id="room-name" className="form-input" value={newRoomForm.name}
              onChange={(e) => setNewRoomForm(prev => ({ ...prev, name: e.target.value }))}
              placeholder="e.g. Living Room" required />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label" htmlFor="room-width">Width (m)</label>
              <input id="room-width" className="form-input" type="number" step="0.1" min="1" max="50"
                value={newRoomForm.width}
                onChange={(e) => setNewRoomForm(prev => ({ ...prev, width: e.target.value === '' ? '' : parseFloat(e.target.value) }))} required />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="room-length">Length (m)</label>
              <input id="room-length" className="form-input" type="number" step="0.1" min="1" max="50"
                value={newRoomForm.length}
                onChange={(e) => setNewRoomForm(prev => ({ ...prev, length: e.target.value === '' ? '' : parseFloat(e.target.value) }))} required />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label" htmlFor="room-height">Height (m)</label>
              <input id="room-height" className="form-input" type="number" step="0.1" min="2" max="10"
                value={newRoomForm.height}
                onChange={(e) => setNewRoomForm(prev => ({ ...prev, height: e.target.value === '' ? '' : parseFloat(e.target.value) }))} required />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="room-shape">Shape</label>
              <select id="room-shape" className="form-input form-select" value={newRoomForm.shape}
                onChange={(e) => setNewRoomForm(prev => ({ ...prev, shape: e.target.value }))}>
                <option value="rectangular">Rectangular</option>
                <option value="l-shaped">L-Shaped</option>
                <option value="open-plan">Open Plan</option>
              </select>
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Wall Colour</label>
              <div className="color-input-group">
                <div className="color-preview" style={{ background: newRoomForm.wall_color }} />
                <input className="form-input" type="color" value={newRoomForm.wall_color}
                  onChange={(e) => setNewRoomForm(prev => ({ ...prev, wall_color: e.target.value }))}
                  style={{ width: '100%', padding: '2px', height: '40px' }} />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Floor Colour</label>
              <div className="color-input-group">
                <div className="color-preview" style={{ background: newRoomForm.floor_color }} />
                <input className="form-input" type="color" value={newRoomForm.floor_color}
                  onChange={(e) => setNewRoomForm(prev => ({ ...prev, floor_color: e.target.value }))}
                  style={{ width: '100%', padding: '2px', height: '40px' }} />
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '12px', marginTop: '24px' }}>
            <button type="button" className="btn btn-secondary" onClick={() => navigate('/')}>Cancel</button>
            <button type="submit" className="btn btn-primary btn-lg" style={{ flex: 1 }}>
              Start Designing
            </button>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div className="design-studio">
      <FurniturePalette onAddFurniture={handleAddFurniture} />
      <div className="studio-main">
        {/* Design name input */}
        <div className="design-name-bar">
          <span className="label">Design</span>
          <input
            className="form-input"
            style={{ maxWidth: '260px', padding: '4px 10px', fontSize: 'var(--font-size-sm)' }}
            type="text"
            placeholder="Enter design name..."
            value={designName}
            onChange={(e) => setDesignName(e.target.value)}
          />
          <span className="room-info">
            {room.name || 'Untitled'} — {room.width}m × {room.length}m
          </span>
        </div>

        <EditorToolbar
          onUndo={handleUndo}
          onRedo={handleRedo}
          canUndo={historyIdx > 0}
          canRedo={historyIdx < history.length - 1}
          viewMode={viewMode}
          onViewModeChange={setViewMode}
          onSave={handleSave}
          saving={saving}
        />

        <div className="canvas-container" ref={canvasContainerRef}>
          {/* Always mount Canvas2D so we can capture a 2D thumbnail when saving from 3D mode */}
          <div style={{
            position: viewMode === '2d' ? 'relative' : 'absolute',
            top: 0, left: 0, width: '100%', height: '100%',
            opacity: viewMode === '2d' ? 1 : 0,
            pointerEvents: viewMode === '2d' ? 'auto' : 'none',
            zIndex: viewMode === '2d' ? 10 : 1
          }}>
            <Canvas2D
              ref={canvasRef}
              room={room}
              furniture={furniture}
              selectedId={selectedId}
              onSelectItem={setSelectedId}
              onUpdateItem={handleUpdateItem}
              containerRef={canvasContainerRef}
            />
          </div>

          {/* Viewer3D only mounts when viewMode is '3d' */}
          {viewMode === '3d' && (
            <div style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', zIndex: 20 }}>
              <Viewer3D
                room={room}
                furniture={furniture}
                selectedId={selectedId}
                onSelectItem={setSelectedId}
                onUpdateItem={handleUpdateItem}
              />
            </div>
          )}
        </div>
      </div>

      {/* Right-side Control Panel */}
      <RightPanel
        selectedItem={selectedItem}
        onScaleChange={handleScaleChange}
        onRotate={handleRotate}
        onColorChange={handleColorChange}
        onDelete={handleDelete}
        room={room}
        roomId={roomId}
        onRoomChange={(updatedRoom) => {
          // Update local state immediately for instant feedback
          setRoom(prev => ({ ...prev, ...updatedRoom }));
        }}
        onRoomSave={() => {
          // Save to backend when user finishes editing (on blur)
          apiPut(`/rooms/${roomId}`, room)
            .then(() => addToast('Room updated', 'success'))
            .catch(() => addToast('Failed to update room', 'error'));
        }}
      />
    </div>
  );
}

/* ─── Right-Side Properties & Controls Panel ─── */
function RightPanel({ selectedItem, onScaleChange, onRotate, onColorChange, onDelete, room, roomId, onRoomChange, onRoomSave }) {
  const [showColorPicker, setShowColorPicker] = useState(false);

  if (!selectedItem) {
    return (
      <div className="properties-panel">
        {/* Room Settings */}
        <h3>Room Settings</h3>
        {room && (
          <>
            <div className="form-group" style={{ marginBottom: '14px' }}>
              <label className="form-label" style={{ fontSize: '12px' }}>Room Name</label>
              <input
                className="form-input"
                style={{ padding: '8px 12px', fontSize: '13px' }}
                value={room.name || ''}
                onChange={(e) => onRoomChange({ name: e.target.value })}
                onBlur={onRoomSave}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '14px' }}>
              <div>
                <label className="form-label" style={{ fontSize: '12px' }}>Width (m)</label>
                <input className="form-input" type="number" step="0.1" min="1" max="50"
                  style={{ padding: '8px 12px', fontSize: '13px' }}
                  value={room.width}
                  onChange={(e) => onRoomChange({ width: e.target.value === '' ? '' : parseFloat(e.target.value) })}
                  onBlur={onRoomSave} />
              </div>
              <div>
                <label className="form-label" style={{ fontSize: '12px' }}>Length (m)</label>
                <input className="form-input" type="number" step="0.1" min="1" max="50"
                  style={{ padding: '8px 12px', fontSize: '13px' }}
                  value={room.length}
                  onChange={(e) => onRoomChange({ length: e.target.value === '' ? '' : parseFloat(e.target.value) })}
                  onBlur={onRoomSave} />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '14px' }}>
              <div>
                <label className="form-label" style={{ fontSize: '12px' }}>Height (m)</label>
                <input className="form-input" type="number" step="0.1" min="2" max="10"
                  style={{ padding: '8px 12px', fontSize: '13px' }}
                  value={room.height}
                  onChange={(e) => onRoomChange({ height: e.target.value === '' ? '' : parseFloat(e.target.value) })}
                  onBlur={onRoomSave} />
              </div>
              <div>
                <label className="form-label" style={{ fontSize: '12px' }}>Shape</label>
                <select className="form-input form-select"
                  style={{ padding: '8px 12px', fontSize: '13px' }}
                  value={room.shape}
                  onChange={(e) => { onRoomChange({ shape: e.target.value }); setTimeout(onRoomSave, 100); }}>
                  <option value="rectangular">Rectangular</option>
                  <option value="l-shaped">L-Shaped</option>
                  <option value="open-plan">Open Plan</option>
                </select>
              </div>
            </div>

            <div className="panel-section">
              <h3>Colours</h3>
              <div style={{ marginBottom: '14px' }}>
                <label className="form-label" style={{ fontSize: '12px', marginBottom: '6px', display: 'block' }}>Wall</label>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <div style={{
                    width: '32px', height: '32px', borderRadius: 'var(--r-sm)',
                    background: room.wall_color, border: '1px solid var(--gray-200)',
                    flexShrink: 0
                  }} />
                  <input type="color" value={room.wall_color || '#F5F5F0'}
                    onChange={(e) => { onRoomChange({ wall_color: e.target.value }); }}
                    onBlur={onRoomSave}
                    style={{ flex: 1, height: '32px', padding: '0', border: '1px solid var(--gray-200)', borderRadius: 'var(--r-sm)', cursor: 'pointer' }} />
                </div>
              </div>
              <div>
                <label className="form-label" style={{ fontSize: '12px', marginBottom: '6px', display: 'block' }}>Floor</label>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <div style={{
                    width: '32px', height: '32px', borderRadius: 'var(--r-sm)',
                    background: room.floor_color, border: '1px solid var(--gray-200)',
                    flexShrink: 0
                  }} />
                  <input type="color" value={room.floor_color || '#D4A574'}
                    onChange={(e) => { onRoomChange({ floor_color: e.target.value }); }}
                    onBlur={onRoomSave}
                    style={{ flex: 1, height: '32px', padding: '0', border: '1px solid var(--gray-200)', borderRadius: 'var(--r-sm)', cursor: 'pointer' }} />
                </div>
              </div>
            </div>
          </>
        )}

        <div style={{ marginTop: '24px', padding: '16px 0', borderTop: '1px solid var(--gray-100)', textAlign: 'center' }}>
          <p style={{ fontSize: '12px', color: 'var(--gray-400)', lineHeight: '1.6' }}>
            Click a furniture item to edit it
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="properties-panel">
      {/* Section: Info */}
      <h3>Properties</h3>
      <div className="prop-row">
        <span className="prop-label">Name</span>
        <span className="prop-value">{selectedItem.name}</span>
      </div>
      <div className="prop-row">
        <span className="prop-label">Width</span>
        <span className="prop-value">{(selectedItem.width * (selectedItem.scaleX || 1)).toFixed(2)}m</span>
      </div>
      <div className="prop-row">
        <span className="prop-label">Depth</span>
        <span className="prop-value">{(selectedItem.depth * (selectedItem.scaleY || 1)).toFixed(2)}m</span>
      </div>
      <div className="prop-row">
        <span className="prop-label">Height</span>
        <span className="prop-value">{selectedItem.height}m</span>
      </div>

      {/* Section: Scale */}
      <div className="panel-section">
        <h3>Scale</h3>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '12px' }}>
          <ZoomIn size={14} style={{ color: 'var(--gray-400)', flexShrink: 0 }} />
          <input
            type="range"
            className="toolbar-slider"
            style={{ flex: 1 }}
            min="0.3"
            max="3"
            step="0.1"
            value={selectedItem.scaleX || 1}
            onChange={(e) => onScaleChange(parseFloat(e.target.value))}
          />
          <span className="prop-value">{(selectedItem.scaleX || 1).toFixed(1)}x</span>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
          {[0.5, 0.75, 1, 1.25, 1.5, 2].map((s) => (
            <button
              key={s}
              className={`btn btn-sm ${(selectedItem.scaleX || 1) === s ? 'btn-primary' : 'btn-secondary'}`}
              style={{ minWidth: '44px', flex: '1 1 auto' }}
              onClick={() => onScaleChange(s)}
            >
              {s}x
            </button>
          ))}
        </div>
      </div>

      {/* Section: Rotation */}
      <div className="panel-section">
        <h3>Rotation</h3>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <button className="toolbar-btn" onClick={() => onRotate(-45)} title="Rotate -45°">
            <RotateCcw size={16} />
          </button>
          <span className="prop-value" style={{ flex: 1, textAlign: 'center', fontSize: '16px' }}>
            {selectedItem.rotation || 0}°
          </span>
          <button className="toolbar-btn" onClick={() => onRotate(45)} title="Rotate +45°">
            <RotateCw size={16} />
          </button>
        </div>
      </div>

      {/* Section: Colour */}
      <div className="panel-section" style={{ position: 'relative' }}>
        <h3>Colour</h3>
        <div
          onClick={() => setShowColorPicker(!showColorPicker)}
          style={{
            width: '100%', height: '36px', borderRadius: 'var(--r-md)',
            background: selectedItem.color, cursor: 'pointer',
            border: '1px solid var(--gray-200)', boxShadow: 'var(--shadow-xs)',
            transition: 'box-shadow 150ms ease',
          }}
          title="Click to change colour"
        />
        {showColorPicker && (
          <div style={{ marginTop: '12px' }}>
            <HexColorPicker
              color={selectedItem.color}
              onChange={(c) => onColorChange(c)}
              style={{ width: '100%' }}
            />
            <button
              className="btn btn-sm btn-secondary"
              style={{ marginTop: '8px', width: '100%' }}
              onClick={() => setShowColorPicker(false)}
            >
              Done
            </button>
          </div>
        )}
      </div>

      {/* Section: Delete */}
      <div className="panel-section" style={{ marginTop: '16px' }}>
        <button
          className="btn btn-danger"
          style={{ width: '100%' }}
          onClick={onDelete}
        >
          <Trash2 size={14} /> Delete Item
        </button>
      </div>
    </div>
  );
}
