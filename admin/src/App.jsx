import React, { useState, useEffect } from 'react';
import { 
  supabase 
} from './supabaseClient';
import { 
  Lock, 
  Mail, 
  Eye, 
  EyeOff, 
  LogOut, 
  Plus, 
  Search, 
  Edit3, 
  Trash2, 
  Eye as ViewIcon, 
  EyeOff as HideIcon, 
  User, 
  Grid, 
  Archive, 
  FileText, 
  TrendingUp, 
  Layers, 
  Check, 
  Calendar, 
  ShieldAlert, 
  ShieldCheck, 
  Camera, 
  Upload, 
  X,
  RefreshCw,
  ShoppingBag
} from 'lucide-react';
import './App.css';



export default function App() {
  // Navigation & States
  const [appState, setAppState] = useState('splash'); // splash, auth, main
  const [activeTab, setActiveTab] = useState('dashboard'); // dashboard, inventory, logs, profile
  
  // Auth Form State
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  
  // Real App Data States
  const [furnitureItems, setFurnitureItems] = useState([]);
  const [activityLogs, setActivityLogs] = useState([]);
  const [inventoryStats, setInventoryStats] = useState({
    total: 0,
    hidden: 0,
    categories: { Chairs: 0, Tables: 0, Lighting: 0, Sofas: 0 }
  });
  const [loadingItems, setLoadingItems] = useState(false);

  // Search & Filter State
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  
  // Modal State for Add/Edit
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null); // null for Add, item object for Edit
  const [formName, setFormName] = useState('');
  const [formPrice, setFormPrice] = useState('');
  const [formCategory, setFormCategory] = useState('Chairs');
  const [formDescription, setFormDescription] = useState('');
  const [formColors, setFormColors] = useState(['#1A1A1A', '#5C4033', '#C2A482']);
  const [newColorInput, setNewColorInput] = useState('');
  const [imageFile, setImageFile] = useState(null);
  const [imageUrlPreview, setImageUrlPreview] = useState('');
  const [formLoading, setFormLoading] = useState(false);
  const [formError, setFormError] = useState('');
  
  // Custom Category States
  const [customCategory, setCustomCategory] = useState('');
  const [isCustomCategory, setIsCustomCategory] = useState(false);

  // Password reset/update inside profile
  const [newProfilePassword, setNewProfilePassword] = useState('');
  const [profilePasswordConfirm, setProfilePasswordConfirm] = useState('');
  const [profilePassSuccess, setProfilePassSuccess] = useState('');
  const [profilePassError, setProfilePassError] = useState('');
  
  // Profile Update Avatar
  const [avatarLoading, setAvatarLoading] = useState(false);

  // ----------------------------------------------------
  // EFFECT: SPLASH TIMEOUT & AUTH SESSION CHECK
  // ----------------------------------------------------
  useEffect(() => {
    // Check existing session
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) {
        setUser(session.user);
        fetchAdminProfile(session.user.id);
      } else {
        // Normal splash timeout
        setTimeout(() => {
          setAppState('auth');
        }, 3000);
      }
    });

    // Listen for auth state changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session) {
        setUser(session.user);
        fetchAdminProfile(session.user.id);
      } else {
        setUser(null);
        setProfile(null);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  // Fetch administrator profile information and verify role
  const fetchAdminProfile = async (uid) => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', uid)
        .single();
      
      if (error || !data) {
        throw new Error("Profile not found.");
      }
      
      if (data.role !== 'admin') {
        // Force logout if logged in but not an admin! (RBAC security enforcement)
        await supabase.auth.signOut();
        setAuthError("Access denied. Authorized administrators only.");
        setAppState('auth');
        return;
      }
      
      setProfile(data);
      setAppState('main');
      
      // Load app data
      loadAppData();
    } catch (err) {
      console.error(err);
      setAuthError("Failed to verify credentials.");
      setAppState('auth');
    }
  };

  // Load essential database statistics & values
  const loadAppData = () => {
    fetchFurniture();
    fetchActivityLogs();
  };

  // ----------------------------------------------------
  // FETCH METHODS
  // ----------------------------------------------------
  const fetchFurniture = async () => {
    setLoadingItems(true);
    try {
      // Admin sees ALL items, including hidden ones
      const { data, error } = await supabase
        .from('furniture_items')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setFurnitureItems(data || []);
      calculateStats(data || []);
    } catch (err) {
      console.error("Error fetching furniture items:", err.message);
    } finally {
      setLoadingItems(false);
    }
  };

  const fetchActivityLogs = async () => {
    try {
      const { data, error } = await supabase
        .from('activity_logs')
        .select(`
          id,
          action,
          details,
          created_at,
          admin_id
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setActivityLogs(data || []);
    } catch (err) {
      console.error("Error fetching activity logs:", err.message);
    }
  };

  const calculateStats = (items) => {
    const total = items.length;
    const hidden = items.filter(i => i.is_hidden).length;
    
    const categories = { Chairs: 0, Tables: 0, Lighting: 0, Sofas: 0 };
    items.forEach(item => {
      if (categories[item.category] !== undefined) {
        categories[item.category]++;
      }
    });

    setInventoryStats({ total, hidden, categories });
  };

  // ----------------------------------------------------
  // AUTHENTICATION LOGIC
  // ----------------------------------------------------
  const handleLogin = async (e) => {
    e.preventDefault();
    setAuthError('');
    setAuthLoading(true);

    // Validate email layout & password length
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setAuthError("Please input a valid email address.");
      setAuthLoading(false);
      return;
    }
    if (password.length < 6) {
      setAuthError("Password must be at least 6 characters.");
      setAuthLoading(false);
      return;
    }

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password
      });

      if (error) throw error;
      
      // Successfully authenticated at Auth level, let fetchAdminProfile verify `'admin'` RBAC role
      fetchAdminProfile(data.user.id);
    } catch (err) {
      setAuthError(err.message || "Failed to sign in.");
      setAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setUser(null);
    setProfile(null);
    setAppState('auth');
    setActiveTab('dashboard');
  };

  // ----------------------------------------------------
  // PRODUCT MANAGEMENT (CRUD LOGIC)
  // ----------------------------------------------------
  const openAddModal = () => {
    setEditingItem(null);
    setFormName('');
    setFormPrice('');
    setFormCategory('Chairs');
    setCustomCategory('');
    setIsCustomCategory(false);
    setFormDescription('');
    setFormColors([]);
    setImageFile(null);
    setImageUrlPreview('');
    setFormError('');
    setIsModalOpen(true);
  };

  const openEditModal = (item) => {
    setEditingItem(item);
    setFormName(item.name);
    setFormPrice(item.price.toString());
    
    // Auto-detect custom category
    const standardCategories = ['Chairs', 'Tables', 'Lighting', 'Sofas'];
    if (standardCategories.includes(item.category)) {
      setFormCategory(item.category);
      setCustomCategory('');
      setIsCustomCategory(false);
    } else {
      setFormCategory('Other');
      setCustomCategory(item.category);
      setIsCustomCategory(true);
    }
    
    setFormDescription(item.description || '');
    setFormColors([]);
    setImageFile(null);
    setImageUrlPreview(item.image_url || '');
    setFormError('');
    setIsModalOpen(true);
  };

  // Upload an image file securely to Supabase Storage
  const uploadImage = async (file) => {
    // Validate size (< 5MB) and type
    if (file.size > 5 * 1024 * 1024) {
      throw new Error("File exceeds 5MB limit.");
    }
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      throw new Error("Invalid image type. Only JPG, PNG, and WEBP allowed.");
    }

    const fileExt = file.name.split('.').pop();
    const fileName = `${Date.now()}_${Math.random().toString(36).substring(7)}.${fileExt}`;
    const filePath = `furniture/${fileName}`;

    const { error: uploadError } = await supabase.storage
      .from('furniture')
      .upload(filePath, file);

    if (uploadError) throw uploadError;

    const { data: publicUrlData } = supabase.storage
      .from('furniture')
      .getPublicUrl(filePath);

    return publicUrlData.publicUrl;
  };

  // Save the added or edited product
  const handleSaveProduct = async (e) => {
    e.preventDefault();
    setFormError('');
    setFormLoading(true);

    // Validation checks
    if (!formName.trim()) {
      setFormError("Product name is required.");
      setFormLoading(false);
      return;
    }
    const parsedPrice = parseFloat(formPrice);
    if (isNaN(parsedPrice) || parsedPrice <= 0) {
      setFormError("Price must be a valid positive number.");
      setFormLoading(false);
      return;
    }

    // Determine final category (Standard vs Custom)
    let finalCategory = formCategory;
    if (isCustomCategory) {
      if (!customCategory.trim()) {
        setFormError("Custom category name is required when selecting 'Other'.");
        setFormLoading(false);
        return;
      }
      finalCategory = customCategory.trim();
    }

    try {
      let finalImageUrl = imageUrlPreview;

      // Upload image if selected
      if (imageFile) {
        finalImageUrl = await uploadImage(imageFile);
      }

      if (!finalImageUrl) {
        setFormError("Please upload a product image.");
        setFormLoading(false);
        return;
      }

      const productPayload = {
        name: formName.trim(),
        price: parsedPrice,
        category: finalCategory,
        description: formDescription.trim(),
        colors: [], // Removed color variations per request
        image_url: finalImageUrl,
        updated_at: new Date().toISOString()
      };

      let action = '';
      let savedData = null;

      if (editingItem) {
        // Update product
        const { data, error } = await supabase
          .from('furniture_items')
          .update(productPayload)
          .eq('id', editingItem.id)
          .select()
          .single();

        if (error) throw error;
        savedData = data;
        action = 'EDIT_ITEM';
      } else {
        // Create product
        const { data, error } = await supabase
          .from('furniture_items')
          .insert([productPayload])
          .select()
          .single();

        if (error) throw error;
        savedData = data;
        action = 'ADD_ITEM';
      }

      // Log activity securely
      await supabase.from('activity_logs').insert([
        {
          admin_id: user.id,
          action: action,
          details: {
            item_id: savedData.id,
            item_name: savedData.name,
            item_category: savedData.category,
            item_price: savedData.price,
            admin_email: user.email
          }
        }
      ]);

      // Success
      setIsModalOpen(false);
      fetchFurniture();
      fetchActivityLogs();
    } catch (err) {
      setFormError(err.message || "Failed to save product.");
    } finally {
      setFormLoading(false);
    }
  };

  // Toggle soft-delete / item visibility
  const handleToggleHide = async (item) => {
    const updatedState = !item.is_hidden;
    try {
      const { error } = await supabase
        .from('furniture_items')
        .update({ is_hidden: updatedState })
        .eq('id', item.id);

      if (error) throw error;

      // Log activity
      await supabase.from('activity_logs').insert([
        {
          admin_id: user.id,
          action: updatedState ? 'HIDE_ITEM' : 'UNHIDE_ITEM',
          details: {
            item_id: item.id,
            item_name: item.name,
            admin_email: user.email
          }
        }
      ]);

      fetchFurniture();
      fetchActivityLogs();
    } catch (err) {
      alert("Error updating visibility: " + err.message);
    }
  };

  // Permanent Delete trigger (Or Soft Delete based on requirements)
  // "Deleted items should no longer appear in the user application, but the data must remain stored in the database."
  // This explicitly demands soft delete (setting is_hidden = true). We provide this secure trigger!
  const handleSoftDelete = async (item) => {
    if (window.confirm(`Are you sure you want to delete ${item.name}? This will remove it from the User App permanently, but keep its historical records.`)) {
      try {
        const { error } = await supabase
          .from('furniture_items')
          .update({ is_hidden: true })
          .eq('id', item.id);

        if (error) throw error;

        // Log activity
        await supabase.from('activity_logs').insert([
          {
            admin_id: user.id,
            action: 'DELETE_ITEM',
            details: {
              item_id: item.id,
              item_name: item.name,
              admin_email: user.email,
              note: "Soft-deleted by Admin"
            }
          }
        ]);

        fetchFurniture();
        fetchActivityLogs();
      } catch (err) {
        alert("Error during deletion: " + err.message);
      }
    }
  };

  // ----------------------------------------------------
  // PROFILE & AVATAR EDITING LOGIC
  // ----------------------------------------------------
  const handleAvatarUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setAvatarLoading(true);
    try {
      // Validate
      if (file.size > 2 * 1024 * 1024) throw new Error("Avatar size must be less than 2MB.");
      if (!['image/jpeg', 'image/png'].includes(file.type)) throw new Error("Only JPG and PNG avatars are supported.");

      const fileExt = file.name.split('.').pop();
      const filePath = `${user.id}/avatar_${Date.now()}.${fileExt}`;

      // Upload to 'avatars' bucket
      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(filePath, file);

      if (uploadError) throw uploadError;

      const { data: publicUrlData } = supabase.storage
        .from('avatars')
        .getPublicUrl(filePath);

      const avatarUrl = publicUrlData.publicUrl;

      // Update profiles table
      const { error: profileError } = await supabase
        .from('profiles')
        .update({ avatar_url: avatarUrl })
        .eq('id', user.id);

      if (profileError) throw profileError;

      // Refresh locally
      setProfile({ ...profile, avatar_url: avatarUrl });
    } catch (err) {
      alert(err.message || "Failed to upload avatar.");
    } finally {
      setAvatarLoading(false);
    }
  };

  const handleUpdatePassword = async (e) => {
    e.preventDefault();
    setProfilePassSuccess('');
    setProfilePassError('');

    if (newProfilePassword !== profilePasswordConfirm) {
      setProfilePassError("Passwords do not match.");
      return;
    }
    if (newProfilePassword.length < 6) {
      setProfilePassError("Password must be at least 6 characters.");
      return;
    }

    try {
      const { error } = await supabase.auth.updateUser({
        password: newProfilePassword
      });

      if (error) throw error;
      setProfilePassSuccess("Password updated successfully.");
      setNewProfilePassword('');
      setProfilePasswordConfirm('');
    } catch (err) {
      setProfilePassError(err.message || "Failed to update password.");
    }
  };

  // ----------------------------------------------------
  // SUB-RENDER: SPLASH SCREEN
  // ----------------------------------------------------
  if (appState === 'splash') {
    return (
      <div className="splash-container">
        <h1 className="splash-logo">AURA</h1>
        <p className="splash-sub">Admin Console</p>
        <div className="splash-loader">
          <div className="splash-progress"></div>
        </div>
      </div>
    );
  }



  // ----------------------------------------------------
  // SUB-RENDER: AUTHENTICATION
  // ----------------------------------------------------
  if (appState === 'auth') {
    return (
      <div className="auth-container">
        <div className="auth-sidebar">
          <div className="auth-sidebar-logo">Aura</div>
          <div className="auth-sidebar-quote">
            "Crafted for Longevity, Curated for Atmosphere."
          </div>
          <div className="auth-sidebar-footer">
            AURA CURATION SYSTEM v1.0.4 • EST. 2026
          </div>
        </div>
        <div className="auth-form-side">
          <div className="auth-form-card">
            <h2 className="auth-title">Welcome Back</h2>
            <p className="auth-subtitle">Please enter your credentials to open the admin panel.</p>
            
            {authError && (
              <div className="auth-alert error">
                <ShieldAlert size={18} />
                <span>{authError}</span>
              </div>
            )}

            <form onSubmit={handleLogin}>
              <div className="form-group">
                <label>Administrator Email</label>
                <div className="input-icon-wrapper">
                  <Mail size={18} className="input-icon" />
                  <input 
                    type="email" 
                    placeholder="admin@aurahome.com" 
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Secure Password</label>
                <div className="input-icon-wrapper">
                  <Lock size={18} className="input-icon" />
                  <input 
                    type={showPassword ? 'text' : 'password'} 
                    placeholder="••••••••" 
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                  <button 
                    type="button" 
                    className="password-toggle"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              <button 
                type="submit" 
                className="btn-primary"
                disabled={authLoading}
              >
                {authLoading ? 'Verifying Credentials...' : 'Sign In as Administrator'}
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  // ----------------------------------------------------
  // SUB-RENDER: MAIN APPLICATION WORKSPACE
  // ----------------------------------------------------
  return (
    <div className="admin-layout">
      {/* SIDEBAR NAVIGATION */}
      <aside className="sidebar">
        <div>
          <div className="sidebar-logo">Aura Admin</div>
          <nav className="sidebar-nav">
            <button 
              className={`nav-item ${activeTab === 'dashboard' ? 'active' : ''}`}
              onClick={() => setActiveTab('dashboard')}
            >
              <Grid size={18} />
              <span>Dashboard</span>
            </button>
            <button 
              className={`nav-item ${activeTab === 'inventory' ? 'active' : ''}`}
              onClick={() => setActiveTab('inventory')}
            >
              <Archive size={18} />
              <span>Inventory</span>
            </button>
            <button 
              className={`nav-item ${activeTab === 'logs' ? 'active' : ''}`}
              onClick={() => setActiveTab('logs')}
            >
              <FileText size={18} />
              <span>Activity Logs</span>
            </button>
            <button 
              className={`nav-item ${activeTab === 'profile' ? 'active' : ''}`}
              onClick={() => setActiveTab('profile')}
            >
              <User size={18} />
              <span>Profile Settings</span>
            </button>
          </nav>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div className="sidebar-badge-card">
            <span className="badge-header">Security Clearance</span>
            <span className="badge-body">Root Admin</span>
            <span style={{ fontSize: '0.7rem', color: 'var(--text-light)', display: 'flex', alignItems: 'center', gap: '4px' }}>
              <ShieldCheck size={12} color="var(--accent-gold)" /> Verified Session
            </span>
          </div>

          <button className="nav-item" onClick={handleLogout} style={{ borderTop: '1px solid rgba(255,255,255,0.08)', borderRadius: 0, paddingTop: '16px' }}>
            <LogOut size={18} />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* MAIN CONTAINER */}
      <main className="main-content">
        {/* HEADER */}
        <header className="top-header">
          <div className="header-title-section">
            <h2>
              {activeTab === 'dashboard' && 'Console Overview'}
              {activeTab === 'inventory' && 'Inventory Management'}
              {activeTab === 'logs' && 'Administrative Log Audit'}
              {activeTab === 'profile' && 'Administrator Settings'}
            </h2>
          </div>

          <div className="header-user-section">
            <div className="header-datetime">
              <div style={{ fontWeight: 600 }}>{new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}</div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-light)' }}>SYSTEM ACTIVE • SECURE</div>
            </div>

            <div className="header-profile-trigger" onClick={() => setActiveTab('profile')}>
              <img 
                src={profile?.avatar_url || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200'} 
                alt="Admin" 
                className="header-avatar"
              />
              <div>
                <div className="header-profile-name">{profile?.full_name || 'Julian Aris'}</div>
                <div className="header-profile-role">Senior Curator</div>
              </div>
            </div>
          </div>
        </header>

        {/* WORKSPACE VIEW BODY */}
        <div className="view-body">
          
          {/* ====================================================
              VIEW: DASHBOARD
              ==================================================== */}
          {activeTab === 'dashboard' && (
            <div style={{ animation: 'fadeIn 0.3s ease' }}>
              <div className="dashboard-grid">
                <div className="stat-card">
                  <div className="stat-info">
                    <h3>Total Inventory</h3>
                    <div className="stat-value">{inventoryStats.total}</div>
                  </div>
                  <div className="stat-icon"><Archive size={22} /></div>
                </div>

                <div className="stat-card">
                  <div className="stat-info">
                    <h3>Hidden / Del Items</h3>
                    <div className="stat-value">{inventoryStats.hidden}</div>
                  </div>
                  <div className="stat-icon" style={{ backgroundColor: 'rgba(217, 130, 43, 0.08)', color: 'var(--warning)' }}><HideIcon size={22} /></div>
                </div>

                <div className="stat-card">
                  <div className="stat-info">
                    <h3>Total Audit Logs</h3>
                    <div className="stat-value">{activityLogs.length}</div>
                  </div>
                  <div className="stat-icon" style={{ backgroundColor: 'rgba(194, 164, 130, 0.08)', color: 'var(--accent-gold)' }}><FileText size={22} /></div>
                </div>

                <div className="stat-card">
                  <div className="stat-info">
                    <h3>Categories Active</h3>
                    <div className="stat-value">4</div>
                  </div>
                  <div className="stat-icon" style={{ backgroundColor: 'rgba(62, 107, 78, 0.08)', color: 'var(--success)' }}><Layers size={22} /></div>
                </div>
              </div>

              <div className="dashboard-sections">
                {/* Real-time Activity Logs snippet */}
                <div className="dashboard-panel">
                  <div className="panel-header">
                    <h3>Administrative Actions</h3>
                    <button className="filter-btn" style={{ padding: '4px 8px', fontSize: '0.75rem' }} onClick={fetchActivityLogs}>
                      <RefreshCw size={12} /> Refresh
                    </button>
                  </div>
                  {activityLogs.length === 0 ? (
                    <div className="empty-state">
                      <FileText size={32} />
                      <h4>No Activity Logged</h4>
                      <p>Store updates will show up here.</p>
                    </div>
                  ) : (
                    <div className="activity-list">
                      {activityLogs.slice(0, 5).map((log) => (
                        <div className="activity-item" key={log.id}>
                          <div className="activity-item-icon">
                            <ShieldCheck size={16} />
                          </div>
                          <div className="activity-details">
                            <div className="activity-desc">
                              <span>{log.details?.admin_email || 'System'}</span> performed <strong>{log.action}</strong>: 
                              {log.details?.item_name && ` "${log.details.item_name}"`} 
                              {log.details?.item_price && ` (set price to $${log.details.item_price})`}
                            </div>
                            <div className="activity-time">
                              {new Date(log.created_at).toLocaleString()}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Stock distribution card */}
                <div className="dashboard-panel">
                  <div className="panel-header">
                    <h3>Inventory Distribution</h3>
                  </div>
                  <div className="category-progress-list">
                    {Object.entries(inventoryStats.categories).map(([cat, val]) => {
                      const percentage = inventoryStats.total > 0 ? (val / inventoryStats.total) * 100 : 0;
                      return (
                        <div className="progress-item" key={cat}>
                          <div className="progress-meta">
                            <span>{cat}</span>
                            <span style={{ color: 'var(--text-secondary)' }}>{val} items ({Math.round(percentage)}%)</span>
                          </div>
                          <div className="progress-track">
                            <div className="progress-fill" style={{ width: `${percentage}%` }}></div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ====================================================
              VIEW: INVENTORY MANAGEMENT
              ==================================================== */}
          {activeTab === 'inventory' && (
            <div style={{ animation: 'fadeIn 0.3s ease' }}>
              <div className="inventory-controls">
                <div className="search-wrapper">
                  <Search size={18} className="search-icon" />
                  <input 
                    type="text" 
                    placeholder="Search furniture items..." 
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>

                <div className="filter-group">
                  {['All', 'Chairs', 'Tables', 'Lighting', 'Sofas'].map((cat) => (
                    <button
                      key={cat}
                      className={`filter-btn ${categoryFilter === cat ? 'active' : ''}`}
                      onClick={() => setCategoryFilter(cat)}
                    >
                      {cat}
                    </button>
                  ))}
                </div>

                <button className="btn-add btn-primary" onClick={openAddModal} style={{ width: 'auto' }}>
                  <Plus size={18} /> Add Furniture
                </button>
              </div>

              {loadingItems ? (
                <div className="empty-state" style={{ height: '300px' }}>
                  <RefreshCw size={36} className="splash-progress" style={{ animation: 'shimmer 1.5s infinite' }} />
                  <p>Loading items from catalog...</p>
                </div>
              ) : furnitureItems.length === 0 ? (
                <div className="table-card">
                  <div className="empty-state">
                    <ShoppingBag size={48} />
                    <h4>Catalog is Empty</h4>
                    <p>Click "Add Furniture" to start building your luxury catalog.</p>
                  </div>
                </div>
              ) : (
                <div className="table-card">
                  <table className="inventory-table">
                    <thead>
                      <tr>
                        <th>Furniture Product</th>
                        <th>Category</th>
                        <th>Price</th>
                        <th>Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {furnitureItems
                        .filter(item => {
                          const matchesSearch = item.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                                                (item.description && item.description.toLowerCase().includes(searchTerm.toLowerCase()));
                          const matchesCategory = categoryFilter === 'All' || item.category === categoryFilter;
                          return matchesSearch && matchesCategory;
                        })
                        .map((item) => (
                          <tr key={item.id}>
                            <td>
                              <div className="product-cell">
                                <img src={item.image_url} alt={item.name} className="product-img" />
                                <div>
                                  <div className="product-name">{item.name}</div>
                                  <div className="product-desc-short">{item.description || 'No description provided.'}</div>
                                </div>
                              </div>
                            </td>
                            <td>
                              <span className="category-pill">{item.category}</span>
                            </td>
                            <td>
                              <span className="price-text">${item.price?.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                            </td>
                            <td>
                              {item.is_hidden ? (
                                <span className="status-pill hidden">
                                  <EyeOff size={12} /> Hidden from user
                                </span>
                              ) : (
                                <span className="status-pill visible">
                                  <Check size={12} /> Live / Visible
                                </span>
                              )}
                            </td>
                            <td>
                              <div className="actions-cell">
                                <button 
                                  className="action-icon-btn edit" 
                                  title="Edit information"
                                  onClick={() => openEditModal(item)}
                                >
                                  ✏️
                                </button>
                                <button 
                                  className="action-icon-btn toggle" 
                                  title={item.is_hidden ? "Make Live (Unhide)" : "Hide from Store"}
                                  onClick={() => handleToggleHide(item)}
                                >
                                  {item.is_hidden ? '👁️' : '🙈'}
                                </button>
                                <button 
                                  className="action-icon-btn delete" 
                                  title="Soft-Delete item"
                                  onClick={() => handleSoftDelete(item)}
                                >
                                  🗑️
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* ====================================================
              VIEW: ACTIVITY LOGS
              ==================================================== */}
          {activeTab === 'logs' && (
            <div style={{ animation: 'fadeIn 0.3s ease' }}>
              <div className="table-card">
                <table className="inventory-table">
                  <thead>
                    <tr>
                      <th>Time & Date</th>
                      <th>Admin Operator</th>
                      <th>Action</th>
                      <th>Operational Details</th>
                    </tr>
                  </thead>
                  <tbody>
                    {activityLogs.map((log) => (
                      <tr key={log.id}>
                        <td style={{ color: 'var(--text-secondary)', fontWeight: 500 }}>
                          <Calendar size={13} style={{ marginRight: '6px', display: 'inline', verticalAlign: 'text-bottom' }} />
                          {new Date(log.created_at).toLocaleString()}
                        </td>
                        <td style={{ fontWeight: 600, color: 'var(--primary)' }}>
                          {log.details?.admin_email || 'System / Auto'}
                        </td>
                        <td>
                          <span className="category-pill" style={{
                            backgroundColor: log.action.includes('ADD') ? 'rgba(62, 107, 78, 0.1)' : 
                                             log.action.includes('DELETE') || log.action.includes('HIDE') ? 'rgba(178, 59, 59, 0.1)' : 'rgba(194, 164, 130, 0.1)',
                            color: log.action.includes('ADD') ? 'var(--success)' : 
                                   log.action.includes('DELETE') || log.action.includes('HIDE') ? 'var(--error)' : 'var(--primary)'
                          }}>
                            {log.action}
                          </span>
                        </td>
                        <td style={{ color: 'var(--text-secondary)' }}>
                          {log.action === 'ADD_ITEM' && `Added item "${log.details?.item_name}" under category "${log.details?.item_category}" priced at $${log.details?.item_price}`}
                          {log.action === 'EDIT_ITEM' && `Modified properties for "${log.details?.item_name}" (Category: ${log.details?.item_category}, Price: $${log.details?.item_price})`}
                          {log.action === 'HIDE_ITEM' && `Soft-deleted / Hid item "${log.details?.item_name}" from the user application store`}
                          {log.action === 'UNHIDE_ITEM' && `Restored item "${log.details?.item_name}" visibility on customer storefront`}
                          {log.action === 'DELETE_ITEM' && `Soft-deleted "${log.details?.item_name}" to retain audit history`}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ====================================================
              VIEW: PROFILE SETTINGS
              ==================================================== */}
          {activeTab === 'profile' && (
            <div className="profile-card-grid" style={{ animation: 'fadeIn 0.3s ease' }}>
              <div className="profile-avatar-panel">
                <img 
                  src={profile?.avatar_url || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=300'} 
                  alt="Avatar large" 
                  className="profile-large-avatar"
                />
                <span className="profile-role-badge">Senior Curator</span>
                <h3 style={{ fontSize: '1.4rem', color: 'var(--primary)', marginBottom: '4px' }}>
                  {profile?.full_name || 'Julian Aris'}
                </h3>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '24px' }}>
                  @{profile?.username || 'julianaris'}
                </p>

                <div className="file-upload-zone" style={{ padding: '16px', width: '100%' }}>
                  <input 
                    type="file" 
                    id="avatar-upload-file" 
                    style={{ display: 'none' }}
                    onChange={handleAvatarUpload}
                    disabled={avatarLoading}
                    accept="image/jpeg, image/png"
                  />
                  <label htmlFor="avatar-upload-file" style={{ cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
                    <Camera size={20} />
                    <span style={{ fontSize: '0.8rem', fontWeight: 600 }}>
                      {avatarLoading ? 'Uploading avatar...' : 'Change Curator Photo'}
                    </span>
                  </label>
                </div>
              </div>

              <div className="profile-details-panel">
                <div className="profile-section-title">Curator Information</div>
                
                <div className="info-display-grid" style={{ marginBottom: '40px' }}>
                  <div className="info-item">
                    <span className="info-label">Curator Username</span>
                    {/* Username is strictly read-only for administrators based on requirements */}
                    <input 
                      type="text" 
                      value={profile?.username || 'julianaris'} 
                      disabled 
                      style={{ backgroundColor: 'var(--bg-tertiary)', color: 'var(--text-secondary)', cursor: 'not-allowed' }}
                      title="Username cannot be updated by curators."
                    />
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-light)' }}>Username locked for audit integrity.</span>
                  </div>

                  <div className="info-item">
                    <span className="info-label">Full Account Name</span>
                    <input 
                      type="text" 
                      value={profile?.full_name || 'Julian Aris'} 
                      disabled
                      style={{ backgroundColor: 'var(--bg-tertiary)', color: 'var(--text-secondary)', cursor: 'not-allowed' }}
                    />
                  </div>
                </div>

                <div className="profile-section-title">Security & Credentials</div>

                {profilePassSuccess && <div className="auth-alert" style={{ backgroundColor: 'rgba(62,107,78,0.1)', color: 'var(--success)', border: '1px solid rgba(62,107,78,0.2)' }}>{profilePassSuccess}</div>}
                {profilePassError && <div className="auth-alert error">{profilePassError}</div>}

                <form onSubmit={handleUpdatePassword} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                  <div className="form-row">
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label>New Secret Password</label>
                      <input 
                        type="password" 
                        placeholder="••••••••" 
                        value={newProfilePassword}
                        onChange={(e) => setNewProfilePassword(e.target.value)}
                        required
                      />
                    </div>

                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label>Confirm Password</label>
                      <input 
                        type="password" 
                        placeholder="••••••••" 
                        value={profilePasswordConfirm}
                        onChange={(e) => setProfilePasswordConfirm(e.target.value)}
                        required
                      />
                    </div>
                  </div>

                  <button type="submit" className="btn-primary" style={{ width: '200px', marginLeft: 'auto' }}>
                    Update Password
                  </button>
                </form>
              </div>
            </div>
          )}

        </div>
      </main>

      {/* ====================================================
          MODAL: ADD / EDIT FURNITURE
          ==================================================== */}
      {isModalOpen && (
        <div className="modal-overlay">
          <div className="modal-card">
            <div className="modal-header">
              <h2 style={{ fontSize: '1.4rem' }}>{editingItem ? 'Edit Furniture Specifications' : 'Curate New Furniture Item'}</h2>
              <button className="modal-close" onClick={() => setIsModalOpen(false)}><X size={20} /></button>
            </div>

            <form onSubmit={handleSaveProduct}>
              <div className="modal-body">
                {formError && <div className="auth-alert error"><ShieldAlert size={18} /> {formError}</div>}

                <div className="form-group">
                  <label>Furniture Name</label>
                  <input 
                    type="text" 
                    placeholder="e.g. Eames Lounge Chair" 
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    required
                  />
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label>Store Price ($ USD)</label>
                    <input 
                      type="number" 
                      step="0.01" 
                      placeholder="e.g. 1495.00" 
                      value={formPrice}
                      onChange={(e) => setFormPrice(e.target.value)}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label>Store Category</label>
                    <select 
                      value={formCategory}
                      onChange={(e) => {
                        const val = e.target.value;
                        setFormCategory(val);
                        setIsCustomCategory(val === 'Other');
                      }}
                    >
                      <option value="Chairs">Chairs</option>
                      <option value="Tables">Tables</option>
                      <option value="Lighting">Lighting</option>
                      <option value="Sofas">Sofas</option>
                      <option value="Other">Other (Custom)</option>
                    </select>
                  </div>
                </div>

                {isCustomCategory && (
                  <div className="form-group" style={{ animation: 'fadeIn 0.3s ease' }}>
                    <label>Custom Category Name</label>
                    <input 
                      type="text" 
                      placeholder="e.g. Desks, Shelves, Mirrors..." 
                      value={customCategory}
                      onChange={(e) => setCustomCategory(e.target.value)}
                      required
                    />
                  </div>
                )}

                <div className="form-group">
                  <label>Curator Description & Specs</label>
                  <textarea 
                    rows="3" 
                    placeholder="Provide details about structural material, textures, designer origin..."
                    value={formDescription}
                    onChange={(e) => setFormDescription(e.target.value)}
                    style={{ resize: 'vertical' }}
                  />
                </div>

                <div className="form-group">
                  <label>Furniture Image File Upload</label>
                  <div className="file-upload-zone">
                    <input 
                      type="file" 
                      id="product-image-file" 
                      style={{ display: 'none' }}
                      accept="image/jpeg, image/png, image/webp"
                      onChange={(e) => {
                        const file = e.target.files[0];
                        if (file) {
                          setImageFile(file);
                          setImageUrlPreview(URL.createObjectURL(file));
                        }
                      }}
                    />
                    <label htmlFor="product-image-file" style={{ cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px', width: '100%' }}>
                      {imageUrlPreview ? (
                        <img src={imageUrlPreview} alt="Preview" className="file-upload-preview" />
                      ) : (
                        <Upload size={32} />
                      )}
                      <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>
                        {imageFile ? `Selected: ${imageFile.name}` : imageUrlPreview ? 'Change Product Image' : 'Select Furniture Image (Max 5MB)'}
                      </span>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-light)' }}>JPG, PNG, or WEBP only</span>
                    </label>
                  </div>
                </div>
              </div>

              <div className="modal-footer">
                <button type="button" className="btn-secondary" onClick={() => setIsModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn-primary" disabled={formLoading} style={{ width: '140px' }}>
                  {formLoading ? 'Saving Specs...' : editingItem ? 'Update Item' : 'Add Item'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
