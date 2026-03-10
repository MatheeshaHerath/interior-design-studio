import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Armchair, ArrowRight, Layout, Palette, Box, AlertCircle } from 'lucide-react';

export default function Register() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await register(name, email, password);
      navigate('/');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-brand">
        <div className="auth-brand-content">
          <h2>FurnitureViz</h2>
          <p>Professional room design and 3D furniture visualization for interior designers.</p>
          <div className="features">
            <div className="feature-item"><Layout size={16} /> 2D floor plan editor with drag & drop</div>
            <div className="feature-item"><Box size={16} /> Interactive 3D room visualization</div>
            <div className="feature-item"><Palette size={16} /> Dynamic color & material controls</div>
          </div>
        </div>
      </div>
      <div className="auth-form-side">
        <div className="auth-container">
          <div className="auth-header">
            <h1>Create account</h1>
            <p>Start designing beautiful rooms today</p>
          </div>
          <form className="auth-form" onSubmit={handleSubmit}>
            {error && <div className="auth-error"><AlertCircle size={14} /> {error}</div>}
            <div className="form-group">
              <label className="form-label" htmlFor="name">Full name</label>
              <input id="name" className="form-input" type="text" placeholder="John Smith" value={name} onChange={(e) => setName(e.target.value)} required autoFocus />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="email">Email address</label>
              <input id="email" className="form-input" type="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="password">Password</label>
              <input id="password" className="form-input" type="password" placeholder="Min. 6 characters" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} />
            </div>
            <button className="btn btn-primary btn-lg" style={{ width: '100%', marginTop: '4px' }} disabled={loading}>
              {loading ? 'Creating account…' : <>Create account <ArrowRight size={16} /></>}
            </button>
          </form>
          <div className="auth-footer">
            Already have an account? <Link to="/login">Sign in</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
