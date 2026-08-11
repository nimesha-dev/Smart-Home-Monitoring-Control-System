import { useState, useEffect, useMemo } from 'react';
import { db, auth } from './firebase/config';
import {
  collection,
  onSnapshot,
  doc,
  updateDoc,
  query,
  where,
  getDocs
} from 'firebase/firestore';
import { onAuthStateChanged, signInWithEmailAndPassword, signOut } from 'firebase/auth';
import './App.css';

const HOME_STRUCTURE = {
  name: 'Smart Villa Residency',
  address: '123 Green Valley Lane, Colombo',
  floors: [
    {
      id: 'floor-ground',
      name: 'Ground Floor',
      icon: '🏠',
      rooms: [
        { id: 'room-living', name: 'Living Room', icon: '🛋️' },
        { id: 'room-kitchen', name: 'Kitchen', icon: '🍳' },
        { id: 'room-hallway', name: 'Hallway', icon: '🚪' },
        { id: 'room-laundry', name: 'Laundry', icon: '👕' },
      ]
    },
    {
      id: 'floor-first',
      name: 'First Floor',
      icon: '🏢',
      rooms: [
        { id: 'room-bedroom', name: 'Bedroom', icon: '🛏️' },
        { id: 'room-bathroom', name: 'Bathroom', icon: '🚿' },
      ]
    }
  ]
};

const DEVICE_ICONS = {
  LIGHT: '💡', OUTLET: '🔌', SWITCH_PANEL: '🎛️', IRON: '👔',
  FAN: '🌀', THERMOSTAT: '🌡️', CAMERA: '📷', DEFAULT: '⚡'
};

const DEVICE_COLORS = {
  LIGHT: { color: '#eab308', glow: 'rgba(234, 179, 8, 0.25)' },
  OUTLET: { color: '#22c55e', glow: 'rgba(34, 197, 94, 0.25)' },
  SWITCH_PANEL: { color: '#3b82f6', glow: 'rgba(59, 130, 246, 0.25)' },
  IRON: { color: '#ef4444', glow: 'rgba(239, 68, 68, 0.25)' },
  FAN: { color: '#06b6d4', glow: 'rgba(6, 182, 212, 0.25)' },
  THERMOSTAT: { color: '#f97316', glow: 'rgba(249, 115, 22, 0.25)' },
  CAMERA: { color: '#a855f7', glow: 'rgba(168, 85, 247, 0.25)' },
  DEFAULT: { color: '#22c55e', glow: 'rgba(34, 197, 94, 0.25)' },
};

function App() {
  const [devices, setDevices] = useState([]);
  const [user, setUser] = useState(null);
  const [homeId, setHomeId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [connectionStatus, setConnectionStatus] = useState('connecting');
  const [expandedFloors, setExpandedFloors] = useState({ 'floor-ground': true, 'floor-first': true });
  const [authReady, setAuthReady] = useState(false);
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setAuthReady(true);
      if (u) {
        findHomeAndSubscribe(u.uid);
      } else {
        setDevices([]);
        setHomeId(null);
        setLoading(false);
        setConnectionStatus('disconnected');
      }
    });
    return () => unsub();
  }, []);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginLoading(true);
    setLoginError('');
    try {
      await signInWithEmailAndPassword(auth, loginEmail, loginPassword);
    } catch (err) {
      setLoginError(err.message.replace('Firebase: ', ''));
      setLoginLoading(false);
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
    setUser(null);
    setDevices([]);
    setHomeId(null);
    setConnectionStatus('disconnected');
  };

  const findHomeAndSubscribe = async (uid) => {
    setLoading(true);
    setConnectionStatus('connecting');
    setStatusMsg('Looking for your home...');
    try {
      const homesRef = collection(db, 'homes');
      const q = query(homesRef, where('memberUserIds', 'array-contains', uid));
      const snapshot = await getDocs(q);

      if (snapshot.empty) {
        setStatusMsg('No home found. Please seed the database from the mobile app first.');
        setLoading(false);
        setConnectionStatus('no-home');
        return;
      }

      const homeDoc = snapshot.docs[0];
      const foundHomeId = homeDoc.id;
      setHomeId(foundHomeId);
      setStatusMsg(`Connected to: ${homeDoc.data().name || foundHomeId}`);

      subscribeDevices(foundHomeId);
    } catch (error) {
      console.error('Error finding home:', error);
      setStatusMsg('Error connecting to Firestore: ' + error.message);
      setLoading(false);
      setConnectionStatus('error');
    }
  };

  const subscribeDevices = (hId) => {
    const q = query(collection(db, 'devices'), where('homeId', '==', hId));
    onSnapshot(q, (snap) => {
      const list = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      setDevices(list);
      setLoading(false);
      setConnectionStatus('live');
    }, (error) => {
      console.error('Device subscription error:', error);
      setStatusMsg('Error subscribing to devices: ' + error.message);
      setLoading(false);
      setConnectionStatus('error');
    });
  };

  const toggleDevice = async (deviceId) => {
    const device = devices.find(d => d.id === deviceId);
    if (!device) return;
    const newPower = !device.state?.power;
    const newStatus = newPower ? 'ON' : 'OFF';
    try {
      await updateDoc(doc(db, 'devices', deviceId), {
        'state.power': newPower,
        status: newStatus,
        updatedAt: new Date()
      });
    } catch (e) {
      console.error('Toggle error:', e);
    }
  };

  const setDeviceStatus = async (deviceId, newStatus) => {
    const device = devices.find(d => d.id === deviceId);
    if (!device) return;
    const power = newStatus === 'ON' ? true : newStatus === 'OFF' ? false : device.state?.power;
    try {
      await updateDoc(doc(db, 'devices', deviceId), {
        'state.power': power,
        status: newStatus,
        updatedAt: new Date()
      });
    } catch (e) {
      console.error('Status change error:', e);
    }
  };

  const bulkAction = async (action) => {
    const updates = {
      'all-on': { power: true, status: 'ON' },
      'all-off': { power: false, status: 'OFF' },
      'reset': { power: false, status: 'OFF' }
    };
    await Promise.all(devices.map(device => {
      const ref = doc(db, 'devices', device.id);
      if (action === 'simulate-error') return updateDoc(ref, { status: 'ERROR', updatedAt: new Date() });
      if (action === 'simulate-disconnect') return updateDoc(ref, { status: 'DISCONNECTED', updatedAt: new Date() });
      const u = updates[action];
      return u ? updateDoc(ref, { 'state.power': u.power, status: u.status, updatedAt: new Date() }) : Promise.resolve();
    }));
  };

  const grouped = useMemo(() => {
    const map = {};
    HOME_STRUCTURE.floors.forEach(f => {
      f.rooms.forEach(r => { map[r.id] = { floor: f, room: r, devices: [] }; });
    });
    devices.forEach(d => { if (map[d.roomId]) map[d.roomId].devices.push(d); });
    return map;
  }, [devices]);

  const stats = useMemo(() => ({
    total: devices.length,
    on: devices.filter(d => d.status === 'ON').length,
    error: devices.filter(d => d.status === 'ERROR').length,
    dc: devices.filter(d => d.status === 'DISCONNECTED').length,
  }), [devices]);

  const toggleFloor = (floorId) => setExpandedFloors(p => ({ ...p, [floorId]: !p[floorId] }));

  const getStatusClass = (status) => {
    if (status === 'ON') return 'on';
    if (status === 'ERROR') return 'error';
    if (status === 'DISCONNECTED') return 'dc';
    return 'off';
  };

  // Login screen
  if (!authReady) return (
    <div className="loading">
      <div className="spinner" />
      <p>Initializing...</p>
    </div>
  );

  if (!user) return (
    <div className="login-screen">
      <div className="login-card">
        <div className="login-logo">⚡</div>
        <h2>Smart Home Simulator</h2>
        <p className="login-sub">Sign in with the same account as your mobile app</p>
        <form onSubmit={handleLogin}>
          <div className="login-field">
            <label>Email</label>
            <input type="email" value={loginEmail} onChange={e => setLoginEmail(e.target.value)} placeholder="you@email.com" required />
          </div>
          <div className="login-field">
            <label>Password</label>
            <input type="password" value={loginPassword} onChange={e => setLoginPassword(e.target.value)} placeholder="••••••••" required />
          </div>
          {loginError && <div className="login-error">{loginError}</div>}
          <button type="submit" className="login-btn" disabled={loginLoading}>
            {loginLoading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>
      </div>
    </div>
  );

  // Loading / connecting
  if (loading) return (
    <div className="loading">
      <div className="spinner" />
      <p>{statusMsg || 'Connecting to Firestore...'}</p>
    </div>
  );

  // No home found
  if (connectionStatus === 'no-home') return (
    <div className="login-screen">
      <div className="login-card">
        <div className="login-logo">⚠️</div>
        <h2>No Home Found</h2>
        <p className="login-sub">{statusMsg}</p>
        <button className="login-btn" onClick={() => findHomeAndSubscribe(user.uid)}>Retry</button>
        <button className="login-btn" style={{ marginTop: 10, background: 'var(--red)' }} onClick={handleLogout}>Sign Out</button>
      </div>
    </div>
  );

  // Error
  if (connectionStatus === 'error') return (
    <div className="login-screen">
      <div className="login-card">
        <div className="login-logo">❌</div>
        <h2>Connection Error</h2>
        <p className="login-sub">{statusMsg}</p>
        <button className="login-btn" onClick={() => findHomeAndSubscribe(user.uid)}>Retry</button>
        <button className="login-btn" style={{ marginTop: 10, background: 'var(--red)' }} onClick={handleLogout}>Sign Out</button>
      </div>
    </div>
  );

  return (
    <div className="app">
      {/* Sidebar */}
      <aside className="sidebar">
        <div className="sidebar-header">
          <div className="sidebar-logo">
            <div className="sidebar-logo-icon">⚡</div>
            <div>
              <div className="sidebar-logo-text">Smart Home</div>
              <div className="sidebar-logo-sub">Simulator</div>
            </div>
          </div>
        </div>

        <div className="home-info">
          <div className="home-name">{HOME_STRUCTURE.name}</div>
          <div className="home-address">{HOME_STRUCTURE.address}</div>
        </div>

        <div className="floor-tree">
          {HOME_STRUCTURE.floors.map(floor => (
            <div key={floor.id} className="floor-item">
              <div className="floor-header" onClick={() => toggleFloor(floor.id)}>
                <span className={`floor-chevron ${expandedFloors[floor.id] ? 'open' : ''}`}>▶</span>
                <div className="floor-icon" style={{ background: 'var(--blue-dim)' }}>{floor.icon}</div>
                <span className="floor-label">{floor.name}</span>
                <span className="floor-count">{floor.rooms.reduce((acc, r) => acc + (grouped[r.id]?.devices.length || 0), 0)}</span>
              </div>
              {expandedFloors[floor.id] && (
                <div className="room-list">
                  {floor.rooms.map(room => {
                    const rd = grouped[room.id];
                    const count = rd?.devices.length || 0;
                    const active = rd ? rd.devices.filter(d => d.status === 'ON').length : 0;
                    return (
                      <div key={room.id} className="room-item">
                        <span className="room-dot" style={{ background: active > 0 ? 'var(--green)' : 'var(--text-muted)' }} />
                        <span>{room.icon} {room.name}</span>
                        <span className="room-dev-count">{active}/{count}</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ))}
        </div>

        <div className="sidebar-stats">
          <div className="stat-row"><span className="stat-label">Total Devices</span><span className="stat-value">{stats.total}</span></div>
          <div className="stat-row"><span className="stat-label">Active</span><span className="stat-value" style={{ color: 'var(--green)' }}>{stats.on}</span></div>
          <div className="stat-row"><span className="stat-label">Errors</span><span className="stat-value" style={{ color: stats.error > 0 ? 'var(--red)' : 'var(--text-muted)' }}>{stats.error}</span></div>
          <div className="stat-row"><span className="stat-label">Disconnected</span><span className="stat-value" style={{ color: stats.dc > 0 ? 'var(--orange)' : 'var(--text-muted)' }}>{stats.dc}</span></div>
        </div>
      </aside>

      {/* Main */}
      <main className="main-content">
        <div className="topbar">
          <div className="topbar-left">
            <span className="topbar-title">Hardware Simulator</span>
            <div className="connection-badge" style={{
              borderColor: 'rgba(34,197,94,0.3)',
              color: 'var(--green)',
            }}>
              <span className="dot" style={{ background: 'var(--green)' }} />
              Live — {stats.total} devices
            </div>
          </div>
          <div className="topbar-right">
            <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{user.email}</span>
            <button className="ctrl-btn gray" onClick={handleLogout} style={{ fontSize: 11, padding: '5px 12px' }}>Sign Out</button>
          </div>
        </div>

        <div className="controls-bar">
          <span className="controls-label">Bulk Controls</span>
          <button className="ctrl-btn green" onClick={() => bulkAction('all-on')}>⚡ All ON</button>
          <button className="ctrl-btn yellow" onClick={() => bulkAction('all-off')}>◉ All OFF</button>
          <button className="ctrl-btn red" onClick={() => bulkAction('simulate-error')}>⚠ Error</button>
          <button className="ctrl-btn orange" onClick={() => bulkAction('simulate-disconnect')}>📡 Offline</button>
          <button className="ctrl-btn gray" onClick={() => bulkAction('reset')}>↺ Reset</button>
        </div>

        <div className="dashboard">
          {/* Stats */}
          <div className="stats-row">
            <div className="stat-card green"><div className="stat-card-header"><div className="stat-card-icon">⚡</div><span className="stat-card-label">Active</span></div><div className="stat-card-value">{stats.on}</div><div className="stat-card-sub">devices online</div></div>
            <div className="stat-card blue"><div className="stat-card-header"><div className="stat-card-icon">📊</div><span className="stat-card-label">Total</span></div><div className="stat-card-value">{stats.total}</div><div className="stat-card-sub">registered devices</div></div>
            <div className="stat-card orange"><div className="stat-card-header"><div className="stat-card-icon">⚠️</div><span className="stat-card-label">Errors</span></div><div className="stat-card-value">{stats.error}</div><div className="stat-card-sub">need attention</div></div>
            <div className="stat-card red"><div className="stat-card-header"><div className="stat-card-icon">📡</div><span className="stat-card-label">Offline</span></div><div className="stat-card-value">{stats.dc}</div><div className="stat-card-sub">disconnected</div></div>
          </div>

          {/* Rooms */}
          {devices.length === 0 ? (
            <div style={{ textAlign: 'center', padding: 60, color: 'var(--text-muted)' }}>
              <p style={{ fontSize: 16, marginBottom: 8 }}>No devices found</p>
              <p style={{ fontSize: 13 }}>Make sure you've seeded the database from the mobile app.</p>
            </div>
          ) : (
            HOME_STRUCTURE.floors.map(floor => (
              <div key={floor.id}>
                {floor.rooms.map(room => {
                  const rd = grouped[room.id];
                  const items = rd?.devices || [];
                  if (items.length === 0) return null;
                  return (
                    <div key={room.id} className="room-section">
                      <div className="room-section-header">
                        <div className="room-section-icon">{room.icon}</div>
                        <span className="room-section-title">{room.name}</span>
                        <span className="room-section-badge">{floor.name}</span>
                      </div>
                      <div className="room-devices-grid">
                        {items.map(device => {
                          const isActive = device.state?.power === true;
                          const cfg = DEVICE_COLORS[device.type] || DEVICE_COLORS.DEFAULT;
                          const sc = getStatusClass(device.status);
                          return (
                            <div key={device.id} className={`device-card ${isActive ? 'active' : ''} ${device.status === 'ERROR' ? 'error' : ''} ${device.status === 'DISCONNECTED' ? 'disconnected' : ''}`} style={{ '--device-color': cfg.color, '--device-glow': cfg.glow }}>
                              <div className="device-top">
                                <div className="device-icon-box" style={{ background: isActive ? cfg.glow : 'rgba(255,255,255,0.04)' }}>{DEVICE_ICONS[device.type] || DEVICE_ICONS.DEFAULT}</div>
                                <div className="device-meta"><div className="device-name">{device.name}</div><div className="device-type">{device.type.replace('_', ' ')}</div></div>
                                <div className={`device-status-pill ${sc}`}><span className="sdot" />{device.status}</div>
                              </div>
                              <div className="device-toggle-row">
                                <span className="toggle-label">Power</span>
                                <button className={`toggle-switch ${isActive ? 'on' : ''}`} onClick={() => toggleDevice(device.id)}><span className="thumb" /></button>
                              </div>
                              {device.switches && device.switches.length > 0 && (
                                <div className="sub-switches">{device.switches.map(sw => (<div key={sw.id} className={`sub-sw ${sw.status === 'ON' ? 'active' : ''}`}><span>{sw.name}</span><span className="sub-sw-dot" /></div>))}</div>
                              )}
                              <div className="device-mini-stats">
                                {device.powerConsumption > 0 && <span className="mini-stat"><strong>{device.powerConsumption}</strong> W</span>}
                                {device.state?.brightness !== undefined && <span className="mini-stat"><strong>{device.state.brightness}%</strong></span>}
                                {device.state?.speed && <span className="mini-stat"><strong>{device.state.speed}</strong></span>}
                                {device.state?.targetTemperature !== undefined && <span className="mini-stat"><strong>{device.state.targetTemperature}°C</strong></span>}
                              </div>
                              {device.maxOnDuration && (<div className="safety-badge">⚠ Safety Timer: {device.maxOnDuration} min max</div>)}
                              <div className="device-actions">
                                <button className={`dev-action error ${device.status === 'ERROR' ? 'active' : ''}`} onClick={() => setDeviceStatus(device.id, 'ERROR')}>⚠</button>
                                <button className={`dev-action dc ${device.status === 'DISCONNECTED' ? 'active' : ''}`} onClick={() => setDeviceStatus(device.id, 'DISCONNECTED')}>📡</button>
                                <button className={`dev-action reset ${device.status === 'OFF' && !device.state?.power ? 'active' : ''}`} onClick={() => setDeviceStatus(device.id, 'OFF')}>↺</button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            ))
          )}
        </div>

        <div className="footer">Smart Home Hardware Simulator v1.0 — Real-time Firestore Sync</div>
      </main>
    </div>
  );
}

export default App;
