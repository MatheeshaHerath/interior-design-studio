import React, { useState, useEffect, useRef } from 'react';
import { getFullCatalog } from '../utils/furnitureData';
import { Armchair, Table, Sofa, BookOpen, BedDouble, Package, Star, Upload, PlusCircle, Box } from 'lucide-react';
import { apiGet } from '../utils/api';
import { useToast } from '../components/Toast';

const CATEGORY_ICONS = {
  chairs: Armchair,
  tables: Table,
  sofas: Sofa,
  storage: BookOpen,
  beds: BedDouble,
  custom: Star,
};

export default function FurniturePalette({ onAddFurniture }) {
  const [customModels, setCustomModels] = useState([]);
  const catalog = getFullCatalog();
  const { addToast } = useToast();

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

  const handleAddCustom = (model) => {
    onAddFurniture({
      catalogId: `custom-${model.id}`,
      name: model.name,
      x: 50, y: 50,
      width: 1, depth: 1, // Default scaling for custom models
      height: 1,
      rotation: 0, 
      color: '#ffffff', // Real models have their own colors usually
      scaleX: 1, scaleY: 1, scaleZ: 1,
      shape: 'custom', 
      modelType: 'custom',
      customModelUrl: model.file_path // Pass the URL to the 3D viewer
    });
  };

  const handleAdd = (item) => {
    onAddFurniture({
      catalogId: item.id,
      name: item.name,
      x: 50, y: 50,
      width: item.width, depth: item.depth, height: item.height,
      rotation: 0, color: item.color,
      scaleX: 1, scaleY: 1,
      shape: item.shape, modelType: item.modelType,
    });
  };

  return (
    <div className="studio-sidebar" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div className="studio-sidebar-header">
        <Package size={14} /> Catalog
      </div>

      {/* My Custom Models List */}
      {customModels.length > 0 && (
        <div className="furniture-category">
          <div className="furniture-category-title" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <Star size={12} color="var(--accent)" /> My Custom Models
          </div>
          {customModels.map((model) => (
            <button
              key={`custom-${model.id}`}
              className="furniture-item-btn"
              onClick={() => handleAddCustom(model)}
              title={`Add ${model.name}`}
            >
              <Box size={13} />
              <span>{model.name}</span>
            </button>
          ))}
        </div>
      )}

      {/* Default Catalog */}
      <div style={{ flex: 1, overflowY: 'auto' }}>
        {Object.entries(catalog).map(([key, category]) => {
          const CategoryIcon = CATEGORY_ICONS[key] || Package;
          return (
            <div key={key} className="furniture-category">
              <div className="furniture-category-title">{category.label}</div>
              {category.items.map((item) => (
                <button
                  key={item.id}
                  className="furniture-item-btn"
                  onClick={() => handleAdd(item)}
                  title={`Add ${item.name} (${item.width}m × ${item.depth}m)`}
                >
                  <CategoryIcon size={13} />
                  <span>{item.name}</span>
                  <span className="item-dims">{item.width}×{item.depth}</span>
                </button>
              ))}
            </div>
          );
        })}
      </div>
    </div>
  );
}
