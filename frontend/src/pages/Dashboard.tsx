import React, { useEffect, useState } from 'react';
import { api } from '../api/axios';
import { useAuthStore } from '../store/authStore';
import { LogOut, LayoutDashboard, Settings, Plus, Edit2, Trash2, Loader, X } from 'lucide-react';
import { Link } from 'react-router-dom';

interface Item {
  id: string;
  name: string;
  description: string;
}

export const Dashboard: React.FC = () => {
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const { logout } = useAuthStore();

  // Modal / Form state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<Item | null>(null);
  const [formData, setFormData] = useState({ name: '', description: '' });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchItems();
  }, []);

  const fetchItems = async () => {
    try {
      const { data } = await api.get('/items');
      setItems(data);
    } catch (err: any) {
      setError('Failed to fetch dashboard items. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await api.post('/auth/logout');
    } catch (e) {
      // Ignore errors on logout
    } finally {
      logout();
    }
  };

  const openAddModal = () => {
    setEditingItem(null);
    setFormData({ name: '', description: '' });
    setIsModalOpen(true);
  };

  const openEditModal = (item: Item) => {
    setEditingItem(item);
    setFormData({ name: item.name, description: item.description });
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingItem(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    
    try {
      if (editingItem) {
        const { data } = await api.patch(`/items/${editingItem.id}`, formData);
        setItems(items.map(i => i.id === data.id ? data : i));
      } else {
        const { data } = await api.post('/items', formData);
        setItems([...items, data]);
      }
      closeModal();
    } catch (err) {
      alert('Failed to save item');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this item?')) return;
    
    try {
      await api.delete(`/items/${id}`);
      setItems(items.filter(i => i.id !== id));
    } catch (err) {
      alert('Failed to delete item');
    }
  };

  return (
    <div className="container">
      <div className="top-bar">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <LayoutDashboard size={24} color="var(--primary)" />
          <h2>Dashboard</h2>
        </div>
        
        <div style={{ display: 'flex', gap: '1rem' }}>
          <Link to="/profile" className="btn btn-secondary" style={{ width: 'auto', padding: '0.5rem 1rem', textDecoration: 'none' }}>
            <Settings size={18} />
            Profile
          </Link>
          <button onClick={handleLogout} className="btn btn-danger" style={{ width: 'auto', padding: '0.5rem 1rem' }}>
            <LogOut size={18} />
            Logout
          </button>
        </div>
      </div>

      <div className="glass-panel" style={{ padding: '2rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
          <div>
            <h3>Your Items</h3>
            <p>Manage your resources here.</p>
          </div>
          <button onClick={openAddModal} className="btn" style={{ width: 'auto' }}>
            <Plus size={18} /> Add Item
          </button>
        </div>
        
        {loading ? (
          <div style={{ marginTop: '2rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Loader className="spin" size={20} /> Loading items...
          </div>
        ) : error ? (
          <div className="error-text" style={{ marginTop: '1rem' }}>{error}</div>
        ) : items.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '3rem 0', color: 'var(--text-muted)' }}>
            No items found. Create your first item to get started!
          </div>
        ) : (
          <div className="items-grid">
            {items.map((item) => (
              <div key={item.id} className="glass-panel item-card" style={{ padding: '1.5rem', background: 'rgba(15, 23, 42, 0.4)', position: 'relative' }}>
                <div style={{ position: 'absolute', top: '1rem', right: '1rem', display: 'flex', gap: '0.5rem' }}>
                  <button onClick={() => openEditModal(item)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}>
                    <Edit2 size={16} />
                  </button>
                  <button onClick={() => handleDelete(item.id)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--danger)' }}>
                    <Trash2 size={16} />
                  </button>
                </div>
                <h4 style={{ fontSize: '1.25rem', marginBottom: '0.5rem', paddingRight: '3rem' }}>{item.name}</h4>
                <p>{item.description}</p>
                <div style={{ marginTop: '1rem', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                  ID: {item.id}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {isModalOpen && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
          <div className="glass-panel auth-card" style={{ width: '100%', maxWidth: '500px', animation: 'slideUp 0.3s ease-out' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <h3 style={{ margin: 0 }}>{editingItem ? 'Edit Item' : 'New Item'}</h3>
              <button onClick={closeModal} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}><X size={24} /></button>
            </div>
            
            <form onSubmit={handleSubmit}>
              <div className="input-group">
                <label>Name</label>
                <input 
                  type="text" 
                  className="input-field" 
                  value={formData.name} 
                  onChange={e => setFormData({...formData, name: e.target.value})} 
                  required 
                  placeholder="Item Name"
                />
              </div>
              <div className="input-group">
                <label>Description</label>
                <textarea 
                  className="input-field" 
                  value={formData.description} 
                  onChange={e => setFormData({...formData, description: e.target.value})} 
                  required 
                  rows={4}
                  placeholder="Describe your item..."
                  style={{ resize: 'vertical' }}
                />
              </div>
              <div style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem' }}>
                <button type="submit" className="btn" disabled={submitting}>
                  {submitting ? <Loader className="spin" size={18} /> : null} {editingItem ? 'Save Changes' : 'Create Item'}
                </button>
                <button type="button" className="btn btn-secondary" onClick={closeModal}>Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
