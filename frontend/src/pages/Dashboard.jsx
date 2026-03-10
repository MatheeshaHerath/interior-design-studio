import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { apiGet, apiDelete } from '../utils/api';
import { getFullCatalog } from '../utils/furnitureData';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';
import Modal from '../components/Modal';
import { PenTool, Home, Layers, Sparkles, Eye, Pencil, Trash2, Ruler, Box, LayoutGrid, Package } from 'lucide-react';

export default function Dashboard() {
  const { user } = useAuth();
  const [designs, setDesigns] = useState([]);
  const [furnitureCount, setFurnitureCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [deleteModal, setDeleteModal] = useState(null);
  const navigate = useNavigate();
  const { addToast } = useToast();

  useEffect(() => {
    const load = async () => {
      try {
        const designsRes = await apiGet('/designs');
        setDesigns(designsRes.designs);
        
        const catalog = getFullCatalog();
        const catalogItems = Object.values(catalog).reduce((total, category) => total + category.items.length, 0);
        
        // Also count uploaded 3D models from backend
        try {
          const modelsRes = await apiGet('/models');
          setFurnitureCount(catalogItems + (modelsRes.models?.length || 0));
        } catch {
          setFurnitureCount(catalogItems);
        }
      } catch (err) {
        addToast('Failed to load data', 'error');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const handleDelete = async () => {
    if (!deleteModal) return;
    const { id, name } = deleteModal;
    try {
      await apiDelete(`/designs/${id}`);
      setDesigns((prev) => prev.filter((d) => d.id !== id));
      addToast(`Deleted "${name}"`, 'success');
    } catch (err) {
      addToast(err.message, 'error');
    }
    setDeleteModal(null);
  };

  if (loading) {
    return <div className="loading-spinner" style={{ height: '80vh' }}><div className="spinner" /></div>;
  }

  const totalFurniture = designs.reduce((sum, d) => {
    const layout = Array.isArray(d.furniture_layout) ? d.furniture_layout : [];
    return sum + layout.length;
  }, 0);

  const uniqueRooms = new Set(designs.map(d => d.room_id)).size;

  return (
    <div className="dashboard">
      <div className="dashboard-hero">
        <div className="hero-content">
          <div className="hero-text">
            <h1>Welcome back, {user?.name?.split(' ')[0] || 'Designer'}!</h1>
            <p>Ready to create your next stunning interior space?</p>
          </div>
          <Link to="/design/new" className="btn btn-primary hero-btn">
           New Design
          </Link>
        </div>
      </div>

      <div className="dashboard-stats">
        <div className="stat-card">
          <div className="stat-icon-wrapper blue">
            <LayoutGrid size={20} />
          </div>
          <div className="stat-info">
            <div className="stat-label">Total Designs</div>
            <div className="stat-value">{designs.length}</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon-wrapper green">
            <Home size={20} />
          </div>
          <div className="stat-info">
            <div className="stat-label">Rooms Documented</div>
            <div className="stat-value">{uniqueRooms}</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon-wrapper purple">
            <Package size={20} />
          </div>
          <div className="stat-info">
            <div className="stat-label">Furniture Available</div>
            <div className="stat-value">{furnitureCount}</div>
          </div>
        </div>
      </div>

      <div className="section-header">
        <div className="section-title-group">
          <div>
            <h2 className="section-title">Your Designs</h2>
            <div className="section-subtitle">Manage and edit your saved rooms</div>
          </div>
        </div>
      </div>
      {designs.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon"><PenTool size={40} /></div>
          <h3>No designs yet</h3>
          <p>Click "New Design" to set up a room and start designing!</p>
          <Link to="/design/new" className="btn btn-primary">
            <Sparkles size={15} /> Create Your First Design
          </Link>
        </div>
      ) : (
        <div className="designs-grid">
          {designs.map((design) => {
            let layoutArray = [];
            if (Array.isArray(design.furniture_layout)) {
              layoutArray = design.furniture_layout;
            } else if (typeof design.furniture_layout === 'string') {
              try { layoutArray = JSON.parse(design.furniture_layout); } catch (e) { /* ignore */ }
            }
            const furnitureCount = layoutArray.length;
            const area = (design.room_width * design.room_length).toFixed(1);
            const shape = design.room_shape || 'rectangular';
            const updatedAt = design.updated_at ? new Date(design.updated_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '';
            return (
              <div key={design.id} className="design-card">
                <div className="design-card-thumb" style={{ background: design.thumbnail ? '#f0f2f5' : `linear-gradient(135deg, ${design.wall_color || '#f5f5f0'}22, ${design.floor_color || '#d4a574'}22)` }}>
                  {design.thumbnail ? (
                    <img src={design.thumbnail} alt={design.name} style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: 'inherit' }} />
                  ) : (
                    <PenTool size={28} />
                  )}
                </div>
                <div className="design-card-body">
                  <div className="design-card-title">{design.name || 'Untitled Design'}</div>

                  <div className="design-card-meta">
                    <span><Home size={12} style={{ marginRight: '4px', verticalAlign: '-2px' }} />{design.room_name || 'Unnamed Room'}</span>
                  </div>

                  <div className="design-card-details">
                    <div className="detail-row-labeled">
                      <div className="detail-label"><Ruler size={13} /> Room Size</div>
                      <div className="detail-value">{area} sq meters <span className="detail-sub">({design.room_width}m × {design.room_length}m)</span></div>
                    </div>
                    <div className="detail-row-labeled">
                      <div className="detail-label"><Box size={13} /> Layout</div>
                      <div className="detail-value" style={{ textTransform: 'capitalize' }}>{shape.replace('-', ' ')}</div>
                    </div>
                    <div className="detail-row-labeled">
                      <div className="detail-label"><Layers size={13} /> Furnishings</div>
                      <div className="detail-value">{furnitureCount} item{furnitureCount !== 1 ? 's' : ''} placed</div>
                    </div>
                  </div>

                  <div className="design-card-footer">
                    <div className="color-dots-group">
                      <div className="color-dot-wrapper">
                        <div className="color-dot" style={{ background: design.wall_color || '#F5F5F0' }} />
                        <span className="color-label">Wall</span>
                      </div>
                      <div className="color-dot-wrapper">
                        <div className="color-dot" style={{ background: design.floor_color || '#D4A574' }} />
                        <span className="color-label">Floor</span>
                      </div>
                    </div>
                    {updatedAt && <span className="card-date">Updated: {updatedAt}</span>}
                  </div>
                </div>
                <div className="design-card-actions">
                  <button className="btn btn-primary btn-sm" onClick={() => navigate(`/design/${design.id}/view`)}>
                    <Eye size={13} /> View
                  </button>
                  <button className="btn btn-ghost btn-sm" onClick={() => navigate(`/design/${design.id}`)}>
                    <Pencil size={13} /> Edit
                  </button>
                  <button
                    className="btn btn-ghost btn-sm"
                    onClick={() => setDeleteModal({ id: design.id, name: design.name })}
                    style={{ color: 'var(--danger)' }}
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {deleteModal && (
        <Modal
          title="Delete Design"
          message={`Are you sure you want to delete "${deleteModal.name}"? This action cannot be undone.`}
          onConfirm={handleDelete}
          onCancel={() => setDeleteModal(null)}
        />
      )}
    </div>
  );
}
