import { useState, useMemo, useEffect, useRef } from 'react';
import { getAllFurniture, addCustomFurniture, deleteCustomFurniture, FURNITURE_CATALOG } from '../utils/furnitureData';
import { useToast } from '../components/Toast';
import { Search, Plus, Trash2, Package, X, Upload, Star } from 'lucide-react';
import { apiGet, apiDelete } from '../utils/api';

export default function FurnitureCatalog() {
  const { addToast } = useToast();
  const [items, setItems] = useState(() => getAllFurniture());
  const [search, setSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState('All');
  const [showAddModal, setShowAddModal] = useState(false);
  const [form, setForm] = useState({
    name: '', width: 0.5, depth: 0.5, height: 0.7, color: '#8B6F47', shape: 'rect',
  });
  const [customModels, setCustomModels] = useState([]);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    fetchCustomModels();
  }, []);

  const fetchCustomModels = async () => {
    try {
      const res = await apiGet('/models');
      setCustomModels(res.models || []);
    } catch (err) {
      console.error('Failed to load custom models', err);
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.name.match(/\.(glb|gltf)$/i)) {
      addToast('Only .glb or .gltf files are supported', 'error');
      return;
    }

    const name = prompt('Enter a name for this model:', file.name.replace(/\.(glb|gltf)$/i, ''));
    if (!name) return;

    const formData = new FormData();
    formData.append('modelFile', file);
    formData.append('name', name);

    setIsUploading(true);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('http://localhost:3001/api/models/upload', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` },
        body: formData
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Upload failed');
      
      addToast('Model uploaded successfully!', 'success');
      fetchCustomModels();
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const categories = useMemo(() => {
    const cats = ['All', ...Object.values(FURNITURE_CATALOG).map(c => c.label)];
    if (items.some(i => i.category === 'Custom') || customModels.length > 0) cats.push('Custom');
    return [...new Set(cats)];
  }, [items, customModels]);

  const filtered = useMemo(() => {
    // Map backend custom models to look like catalog items
    const mappedModels = customModels.map(m => ({
      id: `glb-${m.id}`, // Prefix to distinguish from local storage custom items
      name: m.name,
      category: 'Custom',
      width: 1, depth: 1, height: 1, // Default scaling placeholder
      color: '#ffffff', // Models usually have internal colors
      isGlb: true,
      _backendId: m.id // Store the actual backend ID for deletion
    }));

    const allItems = [...items, ...mappedModels];

    return allItems.filter(item => {
      const matchSearch = item.name.toLowerCase().includes(search.toLowerCase());
      const matchCat = activeFilter === 'All' || item.category === activeFilter;
      return matchSearch && matchCat;
    });
  }, [items, customModels, search, activeFilter]);

  const handleAdd = (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    const shapeToModel = { rect: 'custom-rect', circle: 'custom-circle', lshape: 'custom-lshape' };
    const newItem = {
      id: `custom-${Date.now()}`,
      ...form,
      width: parseFloat(form.width) || 0.5,
      depth: parseFloat(form.depth) || 0.5,
      height: parseFloat(form.height) || 0.7,
      modelType: shapeToModel[form.shape] || 'custom-rect',
    };
    addCustomFurniture(newItem);
    setItems(getAllFurniture());
    setShowAddModal(false);
    setForm({ name: '', width: 0.5, depth: 0.5, height: 0.7, color: '#8B6F47', shape: 'rect' });
    addToast(`Added "${newItem.name}" to catalog`, 'success');
  };

  const handleDelete = (id, name) => {
    deleteCustomFurniture(id);
    setItems(getAllFurniture());
    addToast(`Removed "${name}"`, 'info');
  };

  const handleDeleteGlb = async (backendId, name) => {
    try {
      await apiDelete(`/models/${backendId}`);
      addToast(`Removed "${name}"`, 'info');
      fetchCustomModels();
    } catch (err) {
      addToast(err.message || 'Failed to delete model', 'error');
    }
  };

  return (
    <div className="catalog-page">
      <div className="catalog-toolbar">
        <h1>Furniture Catalog</h1>
        <div style={{ display: 'flex', gap: '12px' }}>
          <input 
            type="file" 
            ref={fileInputRef} 
            style={{ display: 'none' }} 
            accept=".glb,.gltf"
            onChange={handleFileUpload}
          />
          <button 
            className="btn btn-secondary" 
            onClick={() => fileInputRef.current?.click()}
            disabled={isUploading}
          >
            {isUploading ? <div className="spinner" style={{ width: 14, height: 14, borderWidth: 2 }} /> : <Upload size={15} />}
            {isUploading ? 'Uploading...' : 'Upload .GLB 3D Model'}
          </button>
          <button className="btn btn-primary" onClick={() => setShowAddModal(true)}>
            <Plus size={15} /> Add Custom Shape
          </button>
        </div>
      </div>

      <div style={{ display: 'flex', gap: '16px', marginBottom: '20px', flexWrap: 'wrap' }}>
        <div className="catalog-search">
          <Search size={15} />
          <input type="text" placeholder="Search furniture..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <div className="catalog-filters">
          {categories.map(cat => (
            <button
              key={cat}
              className={`catalog-filter-btn ${activeFilter === cat ? 'active' : ''}`}
              onClick={() => setActiveFilter(cat)}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon"><Package size={40} /></div>
          <h3>No furniture found</h3>
          <p>Try a different search or add custom furniture.</p>
        </div>
      ) : (
        <div className="catalog-grid">
          {filtered.map(item => (
            <div key={item.id} className="catalog-card">
              <div className="catalog-card-visual">
                <div className="catalog-card-swatch" style={{ background: item.color }} />
                {item.id.startsWith('custom-') && !item.isGlb && (
                  <button
                    className="btn btn-ghost btn-sm"
                    style={{ position: 'absolute', top: 6, right: 6, color: 'var(--danger)' }}
                    onClick={() => handleDelete(item.id, item.name)}
                    title="Remove custom configuration"
                  >
                    <Trash2 size={13} />
                  </button>
                )}
                {item.isGlb && (
                  <>
                    <button
                      className="btn btn-ghost btn-sm"
                      style={{ position: 'absolute', top: 6, right: 6, color: 'var(--danger)' }}
                      onClick={() => handleDeleteGlb(item._backendId, item.name)}
                      title="Remove uploaded model"
                    >
                      <Trash2 size={13} />
                    </button>
                    <div style={{ position: 'absolute', top: 8, left: 8, background: 'rgba(0,0,0,0.6)', color: 'white', padding: '2px 6px', borderRadius: '4px', fontSize: '11px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <Star size={10} /> 3D Model
                    </div>
                  </>
                )}
              </div>
              <div className="catalog-card-body">
                <div className="catalog-card-name">{item.name}</div>
                <div className="catalog-card-dims">{item.width}m × {item.depth}m × {item.height}m</div>
                <div className="catalog-card-category">{item.category || 'General'}</div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add Modal */}
      {showAddModal && (
        <div className="modal-overlay" onClick={() => setShowAddModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '460px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h2><Plus size={18} /> Add Custom Furniture</h2>
              <button className="btn btn-ghost" onClick={() => setShowAddModal(false)}><X size={16} /></button>
            </div>
            <form onSubmit={handleAdd}>
              <div className="form-group">
                <label className="form-label">Name</label>
                <input className="form-input" placeholder="e.g. Round Table" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required autoFocus />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Width (m)</label>
                  <input className="form-input" type="number" step="0.05" min="0.1" max="10" value={form.width} onChange={(e) => setForm({ ...form, width: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Depth (m)</label>
                  <input className="form-input" type="number" step="0.05" min="0.1" max="10" value={form.depth} onChange={(e) => setForm({ ...form, depth: e.target.value })} required />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Height (m)</label>
                  <input className="form-input" type="number" step="0.05" min="0.1" max="5" value={form.height} onChange={(e) => setForm({ ...form, height: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Shape</label>
                  <select className="form-input form-select" value={form.shape} onChange={(e) => setForm({ ...form, shape: e.target.value })}>
                    <option value="rect">Rectangle</option>
                    <option value="circle">Circle</option>
                    <option value="lshape">L-Shape</option>
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Color</label>
                <div className="color-input-group">
                  <div className="color-preview" style={{ background: form.color }} />
                  <input className="form-input" type="color" value={form.color} onChange={(e) => setForm({ ...form, color: e.target.value })} style={{ width: '100%', padding: '2px', height: '36px' }} />
                </div>
              </div>
              <div className="modal-actions" style={{ marginTop: '8px' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowAddModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary"><Plus size={14} /> Add to Catalog</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
