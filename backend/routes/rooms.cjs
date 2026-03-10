const express = require('express');
const db = require('../database/db.cjs');
const { authMiddleware } = require('../middleware/auth.cjs');

const router = express.Router();

// All routes require auth
router.use(authMiddleware);

// GET /api/rooms
router.get('/', (req, res) => {
  try {
    const rooms = db.prepare('SELECT * FROM rooms WHERE designer_id = ? ORDER BY created_at DESC').all(req.userId);
    res.json({ rooms });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch rooms' });
  }
});

// GET /api/rooms/:id
router.get('/:id', (req, res) => {
  try {
    const room = db.prepare('SELECT * FROM rooms WHERE id = ? AND designer_id = ?').get(req.params.id, req.userId);
    if (!room) return res.status(404).json({ error: 'Room not found' });
    res.json({ room });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch room' });
  }
});

// POST /api/rooms
router.post('/', (req, res) => {
  try {
    const { name, width, length, height, shape, wall_color, floor_color } = req.body;

    if (!name || !width || !length) {
      return res.status(400).json({ error: 'Name, width, and length are required' });
    }

    const result = db.prepare(
      'INSERT INTO rooms (designer_id, name, width, length, height, shape, wall_color, floor_color) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    ).run(req.userId, name, width, length, height || 2.8, shape || 'rectangular', wall_color || '#F5F5F0', floor_color || '#D4A574');

    const room = db.prepare('SELECT * FROM rooms WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json({ room });
  } catch (err) {
    console.error('Create room error:', err);
    res.status(500).json({ error: 'Failed to create room' });
  }
});

// PUT /api/rooms/:id
router.put('/:id', (req, res) => {
  try {
    const existing = db.prepare('SELECT * FROM rooms WHERE id = ? AND designer_id = ?').get(req.params.id, req.userId);
    if (!existing) return res.status(404).json({ error: 'Room not found' });

    const { name, width, length, height, shape, wall_color, floor_color } = req.body;

    db.prepare(
      'UPDATE rooms SET name = ?, width = ?, length = ?, height = ?, shape = ?, wall_color = ?, floor_color = ? WHERE id = ?'
    ).run(
      name !== undefined ? name : existing.name,
      width !== undefined ? width : existing.width,
      length !== undefined ? length : existing.length,
      height !== undefined ? height : existing.height,
      shape !== undefined ? shape : existing.shape,
      wall_color !== undefined ? wall_color : existing.wall_color,
      floor_color !== undefined ? floor_color : existing.floor_color,
      req.params.id
    );

    const room = db.prepare('SELECT * FROM rooms WHERE id = ?').get(req.params.id);
    res.json({ room });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update room' });
  }
});

// DELETE /api/rooms/:id
router.delete('/:id', (req, res) => {
  try {
    const existing = db.prepare('SELECT * FROM rooms WHERE id = ? AND designer_id = ?').get(req.params.id, req.userId);
    if (!existing) return res.status(404).json({ error: 'Room not found' });

    db.prepare('DELETE FROM rooms WHERE id = ?').run(req.params.id);
    res.json({ message: 'Room deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete room' });
  }
});

module.exports = router;
