const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const db = require('../database/db.cjs');
const { authMiddleware } = require('../middleware/auth.cjs');

const router = express.Router();

// Ensure uploads directory exists
const uploadDir = path.join(__dirname, '..', 'uploads', 'models');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Multer configuration
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    // Generate unique filename: timestamp-originalName
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({ 
  storage: storage,
  limits: {
    fileSize: 15 * 1024 * 1024 // 15MB limit
  },
  fileFilter: (req, file, cb) => {
    // Only accept .glb and .gltf files
    if (file.originalname.match(/\.(glb|gltf)$/i)) {
      cb(null, true);
    } else {
      cb(new Error('Only .glb and .gltf files are allowed!'), false);
    }
  }
});

// POST /api/models/upload
// Uploads a new custom 3D model
router.post('/upload', authMiddleware, upload.single('modelFile'), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No model file uploaded.' });
    }

    const { name } = req.body;
    if (!name) {
      // Clean up the uploaded file if validation fails
      fs.unlinkSync(req.file.path);
      return res.status(400).json({ error: 'Model name is required.' });
    }

    // The relative URL path that the frontend will use to access the file
    const fileUrlPath = `/uploads/models/${req.file.filename}`;

    // Insert into database
    const result = db.prepare(
      'INSERT INTO custom_models (designer_id, name, file_path) VALUES (?, ?, ?)'
    ).run(req.userId, name, fileUrlPath);

    const newModel = db.prepare('SELECT * FROM custom_models WHERE id = ?').get(result.lastInsertRowid);

    res.status(201).json({ message: 'Model uploaded successfully', model: newModel });
  } catch (err) {
    console.error('Upload Error:', err);
    // If multer threw an error (e.g. file too large or wrong type) it's caught outside,
    // but we handle db errors here.
    res.status(500).json({ error: 'Server error during model upload.' });
  }
});

// GET /api/models
// Gets all custom models to populate the global catalog
router.get('/', authMiddleware, (req, res) => {
  try {
    const models = db.prepare('SELECT * FROM custom_models ORDER BY created_at DESC').all();
    res.json({ models });
  } catch (err) {
    console.error('Fetch Models Error:', err);
    res.status(500).json({ error: 'Server error fetching models.' });
  }
});

// DELETE /api/models/:id
// Deletes a custom model by ID (only if owned by the requesting user)
router.delete('/:id', authMiddleware, (req, res) => {
  try {
    const model = db.prepare('SELECT * FROM custom_models WHERE id = ?').get(req.params.id);
    if (!model) {
      return res.status(404).json({ error: 'Model not found.' });
    }
    if (model.designer_id !== req.userId) {
      return res.status(403).json({ error: 'Not authorized to delete this model.' });
    }

    // Delete the physical file from disk
    const filePath = path.join(__dirname, '..', model.file_path);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }

    // Remove from database
    db.prepare('DELETE FROM custom_models WHERE id = ?').run(req.params.id);

    res.json({ message: 'Model deleted successfully.' });
  } catch (err) {
    console.error('Delete Model Error:', err);
    res.status(500).json({ error: 'Server error deleting model.' });
  }
});

module.exports = router;
