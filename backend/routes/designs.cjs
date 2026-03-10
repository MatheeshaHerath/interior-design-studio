const express = require('express');
const db = require('../database/db.cjs');
const { authMiddleware } = require('../middleware/auth.cjs');

const router = express.Router();

router.use(authMiddleware);

// GET /api/designs
router.get('/', (req, res) => {
  try {
    const designs = db.prepare(`
      SELECT d.*, r.name as room_name, r.width as room_width, r.length as room_length, r.height as room_height, r.shape as room_shape, r.wall_color, r.floor_color
      FROM designs d
      JOIN rooms r ON d.room_id = r.id
      WHERE d.designer_id = ?
      ORDER BY d.updated_at DESC
    `).all(req.userId);
    
    // Parse furniture layouts so array length checks work on frontend
    designs.forEach(d => {
      if (d.furniture_layout) {
        try { d.furniture_layout = JSON.parse(d.furniture_layout); } catch(e) { d.furniture_layout = []; }
      } else {
        d.furniture_layout = [];
      }
    });
    
    res.json({ designs });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch designs' });
  }
});

// GET /api/designs/:id
router.get('/:id', (req, res) => {
  try {
    const design = db.prepare(`
      SELECT d.*, r.name as room_name, r.width as room_width, r.length as room_length,
             r.height as room_height, r.shape as room_shape, r.wall_color, r.floor_color
      FROM designs d
      JOIN rooms r ON d.room_id = r.id
      WHERE d.id = ? AND d.designer_id = ?
    `).get(req.params.id, req.userId);

    if (!design) return res.status(404).json({ error: 'Design not found' });
    
    design.furniture_layout = JSON.parse(design.furniture_layout);
    res.json({ design });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch design' });
  }
});

// POST /api/designs
router.post('/', (req, res) => {
  try {
    const { room_id, name, furniture_layout, thumbnail } = req.body;

    if (!room_id || !name) {
      return res.status(400).json({ error: 'Room and name are required' });
    }

    // Verify room belongs to designer
    const room = db.prepare('SELECT id FROM rooms WHERE id = ? AND designer_id = ?').get(room_id, req.userId);
    if (!room) return res.status(404).json({ error: 'Room not found' });

    const layoutStr = JSON.stringify(furniture_layout || []);
    const result = db.prepare(
      'INSERT INTO designs (designer_id, room_id, name, furniture_layout, thumbnail) VALUES (?, ?, ?, ?, ?)'
    ).run(req.userId, room_id, name, layoutStr, thumbnail || null);

    const design = db.prepare('SELECT * FROM designs WHERE id = ?').get(result.lastInsertRowid);
    design.furniture_layout = JSON.parse(design.furniture_layout);
    res.status(201).json({ design });
  } catch (err) {
    console.error('Create design error:', err);
    res.status(500).json({ error: 'Failed to create design' });
  }
});

// PUT /api/designs/:id
router.put('/:id', (req, res) => {
  try {
    const existing = db.prepare('SELECT * FROM designs WHERE id = ? AND designer_id = ?').get(req.params.id, req.userId);
    if (!existing) return res.status(404).json({ error: 'Design not found' });

    const { name, furniture_layout, thumbnail } = req.body;
    
    // Explicit undefined checks so we can save empty arrays ([]) properly
    const layoutStr = furniture_layout !== undefined ? JSON.stringify(furniture_layout) : existing.furniture_layout;
    const finalName = name !== undefined ? name : existing.name;
    const finalThumbnail = thumbnail !== undefined ? thumbnail : existing.thumbnail;

    db.prepare(
      'UPDATE designs SET name = ?, furniture_layout = ?, thumbnail = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?'
    ).run(finalName, layoutStr, finalThumbnail, req.params.id);

    const design = db.prepare('SELECT * FROM designs WHERE id = ?').get(req.params.id);
    design.furniture_layout = JSON.parse(design.furniture_layout);
    res.json({ design });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update design' });
  }
});

// DELETE /api/designs/:id
router.delete('/:id', (req, res) => {
  try {
    const existing = db.prepare('SELECT * FROM designs WHERE id = ? AND designer_id = ?').get(req.params.id, req.userId);
    if (!existing) return res.status(404).json({ error: 'Design not found' });

    db.prepare('DELETE FROM designs WHERE id = ?').run(req.params.id);
    res.json({ message: 'Design deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete design' });
  }
});

module.exports = router;
