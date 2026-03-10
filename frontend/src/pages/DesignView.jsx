import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { apiGet } from '../utils/api';
import { useToast } from '../components/Toast';
import Viewer3D from '../editor/Viewer3D';
import Canvas2D from '../editor/Canvas2D';
import { ArrowLeft, Pencil, Home, Ruler, Box, Palette, Layers } from 'lucide-react';

export default function DesignView() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addToast } = useToast();
  const canvasContainerRef = useRef(null);

  const [design, setDesign] = useState(null);
  const [room, setRoom] = useState(null);
  const [furniture, setFurniture] = useState([]);
  const [viewMode, setViewMode] = useState('3d');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await apiGet(`/designs/${id}`);
        const d = res.design;
        setDesign(d);
        setRoom({
          name: d.room_name,
          width: d.room_width,
          length: d.room_length,
          height: d.room_height,
          shape: d.room_shape,
          wall_color: d.wall_color,
          floor_color: d.floor_color,
        });
        setFurniture(Array.isArray(d.furniture_layout) ? d.furniture_layout : []);
      } catch (err) {
        addToast('Failed to load design', 'error');
        navigate('/');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  if (loading) {
    return <div className="loading-spinner" style={{ height: '80vh' }}><div className="spinner" /></div>;
  }

  if (!design || !room) {
    return <div style={{ padding: '40px', textAlign: 'center' }}>Design not found</div>;
  }

  // Group furniture by name for summary
  const furnitureGroups = furniture.reduce((acc, item) => {
    const name = item.name || 'Unknown';
    if (!acc[name]) acc[name] = { count: 0, color: item.color, icon: item.icon };
    acc[name].count++;
    return acc;
  }, {});

  return (
    <div className="design-view">
      {/* Header */}
      <div className="design-view-header">
        <div className="design-view-header-left">
          <button className="btn btn-ghost" onClick={() => navigate('/')} title="Back to Dashboard">
            <ArrowLeft size={16} />
          </button>
          <div>
            <h1 className="design-view-title">{design.name || 'Untitled Design'}</h1>
            <p className="design-view-subtitle">
              <Home size={13} style={{ marginRight: '4px', verticalAlign: '-2px' }} />
              {room.name || 'Unnamed Room'} · {room.width}m × {room.length}m × {room.height}m
            </p>
          </div>
        </div>
        <div className="design-view-header-right">
          <div className="view-toggle-wrapper">
            <button className={`view-toggle-btn ${viewMode === '2d' ? 'active' : ''}`} onClick={() => setViewMode('2d')}>2D</button>
            <button className={`view-toggle-btn ${viewMode === '3d' ? 'active' : ''}`} onClick={() => setViewMode('3d')}>3D</button>
          </div>
          <button className="btn btn-primary" onClick={() => navigate(`/design/${id}`)}>
            <Pencil size={14} /> Edit Design
          </button>
        </div>
      </div>

      <div className="design-view-content">
        {/* 3D / 2D Preview */}
        <div className="design-view-preview" ref={canvasContainerRef}>
          {viewMode === '3d' ? (
            <Viewer3D
              room={room}
              furniture={furniture}
              selectedId={null}
              onSelectItem={() => {}}
              onUpdateItem={() => {}}
            />
          ) : (
            <Canvas2D
              room={room}
              furniture={furniture}
              selectedId={null}
              onSelectItem={() => {}}
              onUpdateItem={() => {}}
              containerRef={canvasContainerRef}
              readOnly
            />
          )}
        </div>

        {/* Info Panel */}
        <div className="design-view-info">
          {/* Room Details */}
          <div className="info-card">
            <h3><Home size={15} /> Room Details</h3>
            <div className="info-grid">
              <div className="info-item">
                <span className="info-label">Name</span>
                <span className="info-value">{room.name || 'Unnamed'}</span>
              </div>
              <div className="info-item">
                <span className="info-label">Shape</span>
                <span className="info-value" style={{ textTransform: 'capitalize' }}>{room.shape?.replace('-', ' ') || 'Rectangular'}</span>
              </div>
              <div className="info-item">
                <span className="info-label">Width</span>
                <span className="info-value">{room.width}m</span>
              </div>
              <div className="info-item">
                <span className="info-label">Length</span>
                <span className="info-value">{room.length}m</span>
              </div>
              <div className="info-item">
                <span className="info-label">Height</span>
                <span className="info-value">{room.height}m</span>
              </div>
              <div className="info-item">
                <span className="info-label">Area</span>
                <span className="info-value">{(room.width * room.length).toFixed(1)} m²</span>
              </div>
            </div>
          </div>

          {/* Colors */}
          <div className="info-card">
            <h3><Palette size={15} /> Colours</h3>
            <div className="color-summary">
              <div className="color-summary-item">
                <div className="color-swatch" style={{ background: room.wall_color || '#F5F5F0' }} />
                <div>
                  <div className="info-label">Wall</div>
                  <div className="info-value">{room.wall_color || '#F5F5F0'}</div>
                </div>
              </div>
              <div className="color-summary-item">
                <div className="color-swatch" style={{ background: room.floor_color || '#D4A574' }} />
                <div>
                  <div className="info-label">Floor</div>
                  <div className="info-value">{room.floor_color || '#D4A574'}</div>
                </div>
              </div>
            </div>
          </div>

          {/* Furniture Inventory */}
          <div className="info-card">
            <h3><Layers size={15} /> Furniture ({furniture.length} item{furniture.length !== 1 ? 's' : ''})</h3>
            {furniture.length === 0 ? (
              <p style={{ color: 'var(--gray-400)', fontSize: '13px', padding: '12px 0' }}>No furniture placed yet</p>
            ) : (
              <div className="furniture-inventory">
                {Object.entries(furnitureGroups).map(([name, data]) => (
                  <div key={name} className="inventory-item">
                    <div className="inventory-icon">{data.icon}</div>
                    <div className="inventory-details">
                      <span className="inventory-name">{name}</span>
                      {data.count > 1 && <span className="inventory-count">×{data.count}</span>}
                    </div>
                    <div className="inventory-color" style={{ background: data.color || '#888' }} title={data.color} />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
