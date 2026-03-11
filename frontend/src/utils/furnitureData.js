// Furniture catalog with dimensions in meters

export const FURNITURE_CATALOG = {
  chairs: {
    label: 'Chairs',
    items: [
      { id: 'dining-chair', name: 'Dining Chair', width: 0.45, depth: 0.45, height: 0.9, color: '#8B6F47', shape: 'rect', modelType: 'dining-chair' },
      { id: 'armchair', name: 'Armchair', width: 0.8, depth: 0.8, height: 0.85, color: '#5C4033', shape: 'rect', modelType: 'armchair' },
      { id: 'office-chair', name: 'Office Chair', width: 0.6, depth: 0.6, height: 1.1, color: '#2C2C2C', shape: 'circle', modelType: 'office-chair' },
    ],
  },
  tables: {
    label: 'Tables',
    items: [
      { id: 'dining-table', name: 'Dining Table', width: 1.6, depth: 0.9, height: 0.75, color: '#A0795C', shape: 'rect', modelType: 'dining-table' },
      { id: 'coffee-table', name: 'Coffee Table', width: 1.0, depth: 0.6, height: 0.45, color: '#6B4E3D', shape: 'rect', modelType: 'coffee-table' },
      { id: 'side-table', name: 'Side Table', width: 0.5, depth: 0.5, height: 0.55, color: '#9B8B7A', shape: 'rect', modelType: 'side-table' },
      { id: 'desk', name: 'Desk', width: 1.4, depth: 0.7, height: 0.75, color: '#7C6955', shape: 'rect', modelType: 'desk' },
    ],
  },
  sofas: {
    label: 'Sofas',
    items: [
      { id: 'sofa-2seat', name: '2-Seater Sofa', width: 1.6, depth: 0.85, height: 0.8, color: '#4A6B5A', shape: 'rect', modelType: 'sofa-2seat' },
      { id: 'sofa-3seat', name: '3-Seater Sofa', width: 2.2, depth: 0.9, height: 0.8, color: '#3B5249', shape: 'rect', modelType: 'sofa-3seat' },
      { id: 'sofa-lshape', name: 'L-Shape Sofa', width: 2.5, depth: 1.8, height: 0.8, color: '#5A4E6B', shape: 'lshape', modelType: 'sofa-lshape' },
    ],
  },
  storage: {
    label: 'Storage',
    items: [
      { id: 'bookshelf', name: 'Bookshelf', width: 0.9, depth: 0.35, height: 1.8, color: '#8B7355', shape: 'rect', modelType: 'bookshelf' },
      { id: 'cabinet', name: 'Cabinet', width: 1.0, depth: 0.45, height: 0.85, color: '#6B5B4E', shape: 'rect', modelType: 'cabinet' },
      { id: 'tv-stand', name: 'TV Stand', width: 1.5, depth: 0.4, height: 0.5, color: '#3C3C3C', shape: 'rect', modelType: 'tv-stand' },
    ],
  },
  beds: {
    label: 'Beds',
    items: [
      { id: 'single-bed', name: 'Single Bed', width: 1.0, depth: 2.0, height: 0.5, color: '#E8D5C4', shape: 'rect', modelType: 'single-bed' },
      { id: 'double-bed', name: 'Double Bed', width: 1.6, depth: 2.0, height: 0.5, color: '#D4C0A8', shape: 'rect', modelType: 'double-bed' },
    ],
  },
};

const CUSTOM_STORAGE_KEY = 'furnitureviz_custom_items';

// Get custom items from localStorage
export function getCustomFurniture() {
  try {
    const raw = localStorage.getItem(CUSTOM_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch { return []; }
}

// Save a custom furniture item
export function addCustomFurniture(item) {
  const existing = getCustomFurniture();
  existing.push(item);
  localStorage.setItem(CUSTOM_STORAGE_KEY, JSON.stringify(existing));
  return existing;
}

// Delete a custom furniture item
export function deleteCustomFurniture(id) {
  const existing = getCustomFurniture().filter(i => i.id !== id);
  localStorage.setItem(CUSTOM_STORAGE_KEY, JSON.stringify(existing));
  return existing;
}

// Get full catalog including custom items
export function getFullCatalog() {
  const catalog = JSON.parse(JSON.stringify(FURNITURE_CATALOG));
  const custom = getCustomFurniture();
  if (custom.length > 0) {
    catalog.custom = { label: 'Custom', items: custom };
  }
  return catalog;
}

// Helper: get all items as flat array (including custom)
export function getAllFurniture() {
  const items = [];
  const catalog = getFullCatalog();
  Object.values(catalog).forEach((cat) => {
    cat.items.forEach((item) => items.push({ ...item, category: cat.label }));
  });
  return items;
}

// Helper: find item by id
export function getFurnitureById(id) {
  return getAllFurniture().find((item) => item.id === id);
}
