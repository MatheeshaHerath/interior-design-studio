import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { apiGet, apiPost, apiPut } from '../utils/api';
import { useToast } from '../components/Toast';
import { ArrowLeft, Save } from 'lucide-react';

export default function RoomForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addToast } = useToast();
  const isEdit = !!id;

  const [form, setForm] = useState({
    name: '', width: 5, length: 4, height: 2.8,
    shape: 'rectangular', wall_color: '#F5F5F0', floor_color: '#D4A574',
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isEdit) {
      apiGet(`/rooms/${id}`)
        .then(({ room }) => setForm(room))
        .catch(() => addToast('Room not found', 'error'));
    }
  }, [id]);

  const handleChange = (e) => {
    const { name, value, type } = e.target;
    setForm((prev) => ({ ...prev, [name]: type === 'number' ? (value === '' ? '' : parseFloat(value)) : value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (isEdit) {
        await apiPut(`/rooms/${id}`, form);
        addToast('Room updated', 'success');
      } else {
        await apiPost('/rooms', form);
        addToast('Room created', 'success');
      }
      navigate('/');
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="room-form-page">
      <button className="btn btn-ghost" onClick={() => navigate('/')} style={{ marginBottom: 'var(--space-md)' }}>
        <ArrowLeft size={15} /> Back
      </button>
      <h1>{isEdit ? 'Edit Room' : 'New Room'}</h1>
      <form className="form-card" onSubmit={handleSubmit}>
        <div className="form-group">
          <label className="form-label" htmlFor="name">Room Name</label>
          <input id="name" className="form-input" name="name" value={form.name} onChange={handleChange} placeholder="e.g. Living Room" required />
        </div>

        <div className="form-row">
          <div className="form-group">
            <label className="form-label" htmlFor="width">Width (m)</label>
            <input id="width" className="form-input" name="width" type="number" step="0.1" min="1" max="50" value={form.width} onChange={handleChange} required />
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="length">Length (m)</label>
            <input id="length" className="form-input" name="length" type="number" step="0.1" min="1" max="50" value={form.length} onChange={handleChange} required />
          </div>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label className="form-label" htmlFor="height">Height (m)</label>
            <input id="height" className="form-input" name="height" type="number" step="0.1" min="2" max="10" value={form.height} onChange={handleChange} required />
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="shape">Shape</label>
            <select id="shape" className="form-input form-select" name="shape" value={form.shape} onChange={handleChange}>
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
              <div className="color-preview" style={{ background: form.wall_color }} />
              <input className="form-input" name="wall_color" type="color" value={form.wall_color} onChange={handleChange} style={{ width: '100%', padding: '2px', height: '36px' }} />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Floor Colour</label>
            <div className="color-input-group">
              <div className="color-preview" style={{ background: form.floor_color }} />
              <input className="form-input" name="floor_color" type="color" value={form.floor_color} onChange={handleChange} style={{ width: '100%', padding: '2px', height: '36px' }} />
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '8px', marginTop: 'var(--space-lg)' }}>
          <button type="button" className="btn btn-secondary" onClick={() => navigate('/')}>Cancel</button>
          <button type="submit" className="btn btn-primary" disabled={loading}>
            <Save size={15} /> {loading ? 'Saving…' : isEdit ? 'Update Room' : 'Create Room'}
          </button>
        </div>
      </form>
    </div>
  );
}
