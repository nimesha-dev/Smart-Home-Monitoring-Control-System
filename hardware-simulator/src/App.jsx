import { useState, useEffect } from 'react';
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
import { onAuthStateChanged } from 'firebase/auth';
import DeviceCard from './components/DeviceCard';
import './App.css';

const MOCK_DEVICES = [
  { id: 'mock-dev-1', name: 'Living Room Light', type: 'LIGHT', state: 'OFF', status: 'OFF', homeId: 'mock-home', roomName: 'Living Room', powerConsumption: 60 },
  { id: 'mock-dev-2', name: 'Kitchen Outlet', type: 'OUTLET', state: 'ON', status: 'ON', homeId: 'mock-home', roomName: 'Kitchen', powerConsumption: 200 },
  { id: 'mock-dev-3', name: 'Bedroom Fan', type: 'FAN', state: 'OFF', status: 'OFF', homeId: 'mock-home', roomName: 'Bedroom', powerConsumption: 75, speed: 'MEDIUM' },
  { id: 'mock-dev-4', name: 'Iron', type: 'IRON', state: 'OFF', status: 'OFF', homeId: 'mock-home', roomName: 'Laundry', powerConsumption: 1800, maxOnDuration: 15 },
  { id: 'mock-dev-5', name: 'Multi-Switch Panel', type: 'SWITCH_PANEL', state: 'ON', status: 'ON', homeId: 'mock-home', roomName: 'Hallway', switches: [
    { name: 'Ceiling Light', state: 'ON' },
    { name: 'Wall Lamp', state: 'OFF' },
    { name: 'Porch Light', state: 'ON' }
  ]},
  { id: 'mock-dev-6', name: 'Thermostat', type: 'THERMOSTAT', state: 'ON', status: 'ON', homeId: 'mock-home', roomName: 'Living Room', temperature: 22, targetTemperature: 24 },
  { id: 'mock-dev-7', name: 'Kitchen Light', type: 'LIGHT', state: 'ON', status: 'ON', homeId: 'mock-home', roomName: 'Kitchen', powerConsumption: 40 },
  { id: 'mock-dev-8', name: 'Bathroom Outlet', type: 'OUTLET', state: 'OFF', status: 'OFF', homeId: 'mock-home', roomName: 'Bathroom', powerConsumption: 100 },
];

const MOCK_CAMERAS = [
  { id: 'mock-cam-1', name: 'Front Gate Camera', type: 'CAMERA', state: 'ON', status: 'ON', homeId: 'mock-home', roomName: 'Front Gate', streaming: true, recording: true, motionDetection: true },
  { id: 'mock-cam-2', name: 'Backyard Camera', type: 'CAMERA', state: 'ON', status: 'DISCONNECTED', homeId: 'mock-home', roomName: 'Backyard', streaming: false, recording: false, motionDetection: false },
];

function App() {
  const [devices, setDevices] = useState([]);
  const [cameras, setCameras] = useState([]);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [connectionStatus, setConnectionStatus] = useState('connecting');
  const [mockMode, setMockMode] = useState(false);

  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, (currentUser) => {
      if (currentUser) {
        setUser(currentUser);
        fetchHomeId(currentUser.uid);
      } else {
        loadMockData();
      }
    });
    return () => unsubscribeAuth();
  }, []);

  const loadMockData = () => {
    setDevices(MOCK_DEVICES);
    setCameras(MOCK_CAMERAS);
    setMockMode(true);
    setLoading(false);
    setConnectionStatus('mock-mode');
  };

  const fetchHomeId = async (uid) => {
    try {
      const homesRef = collection(db, 'homes');
      const q = query(homesRef, where('memberUserIds', 'array-contains', uid));
      const snapshot = await getDocs(q);
      if (!snapshot.empty) {
        const homeDoc = snapshot.docs[0];
        subscribeToDevices(homeDoc.id);
        subscribeToCameras(homeDoc.id);
      } else {
        loadMockData();
      }
    } catch (error) {
      console.error('Firestore unavailable, using mock data:', error.message);
      loadMockData();
    }
  };

  const subscribeToDevices = (hId) => {
    const devicesRef = collection(db, 'devices');
    const q = query(devicesRef, where('homeId', '==', hId));
    onSnapshot(q, (snapshot) => {
      const deviceList = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
      setDevices(deviceList);
      setLoading(false);
      setConnectionStatus('connected');
    }, (error) => {
      console.error('Device subscription error:', error.message);
      loadMockData();
    });
  };

  const subscribeToCameras = (hId) => {
    const camerasRef = collection(db, 'cameras');
    const q = query(camerasRef, where('homeId', '==', hId));
    onSnapshot(q, (snapshot) => {
      const cameraList = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
      setCameras(cameraList);
    }, () => {});
  };

  const simulateDeviceState = async (deviceId, newState) => {
    if (mockMode) {
      setDevices(prev => prev.map(d => d.id === deviceId ? { ...d, state: newState } : d));
      setCameras(prev => prev.map(c => c.id === deviceId ? { ...c, state: newState } : c));
      return;
    }
    try {
      await updateDoc(doc(db, 'devices', deviceId), { state: newState });
    } catch (error) {
      console.error('Error:', error);
    }
  };

  const simulateDeviceStatus = async (deviceId, newStatus) => {
    if (mockMode) {
      setDevices(prev => prev.map(d => d.id === deviceId ? { ...d, status: newStatus } : d));
      setCameras(prev => prev.map(c => c.id === deviceId ? { ...c, status: newStatus } : c));
      return;
    }
    try {
      await updateDoc(doc(db, 'devices', deviceId), { status: newStatus });
    } catch (error) {
      console.error('Error:', error);
    }
  };

  const simulateBulkAction = async (action) => {
    if (mockMode) {
      setDevices(prev => prev.map(d => {
        switch (action) {
          case 'all-on': return { ...d, state: 'ON', status: 'ON' };
          case 'all-off': return { ...d, state: 'OFF', status: 'OFF' };
          case 'simulate-error': return { ...d, status: 'ERROR' };
          case 'simulate-disconnect': return { ...d, status: 'DISCONNECTED' };
          case 'reset': return { ...d, state: 'OFF', status: 'OFF' };
          default: return d;
        }
      }));
      setCameras(prev => prev.map(c => {
        switch (action) {
          case 'all-on': return { ...c, state: 'ON', status: 'ON' };
          case 'all-off': return { ...c, state: 'OFF', status: 'OFF' };
          case 'simulate-error': return { ...c, status: 'ERROR' };
          case 'simulate-disconnect': return { ...c, status: 'DISCONNECTED' };
          case 'reset': return { ...c, state: 'ON', status: 'ON' };
          default: return c;
        }
      }));
      return;
    }
    const allItems = [...devices, ...cameras];
    const updates = allItems.map(item => {
      const ref = doc(db, item.type === 'CAMERA' ? 'cameras' : 'devices', item.id);
      switch (action) {
        case 'all-on': return updateDoc(ref, { state: 'ON', status: 'ON' });
        case 'all-off': return updateDoc(ref, { state: 'OFF', status: 'OFF' });
        case 'simulate-error': return updateDoc(ref, { status: 'ERROR' });
        case 'simulate-disconnect': return updateDoc(ref, { status: 'DISCONNECTED' });
        case 'reset': return updateDoc(ref, { state: 'OFF', status: 'OFF' });
        default: return Promise.resolve();
      }
    });
    await Promise.all(updates);
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'connected': return '#4caf50';
      case 'mock-mode': return '#2196f3';
      case 'connecting': return '#ff9800';
      case 'disconnected': return '#f44336';
      case 'error': return '#f44336';
      default: return '#9e9e9e';
    }
  };

  const getStatusLabel = (status) => {
    switch (status) {
      case 'mock-mode': return 'Demo Mode (Mock Data)';
      default: return status.charAt(0).toUpperCase() + status.slice(1);
    }
  };

  if (loading) {
    return (
      <div className="app">
        <div className="loading">
          <div className="spinner"></div>
          <p>Connecting to Smart Home...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="app">
      <header className="header">
        <div className="header-left">
          <h1>Smart Home Hardware Simulator</h1>
          <div className="connection-status">
            <span className="status-dot" style={{ backgroundColor: getStatusColor(connectionStatus) }}></span>
            <span>{getStatusLabel(connectionStatus)}</span>
          </div>
        </div>
        <div className="header-right">
          {user && <span className="user-info">{user.email}</span>}
          {mockMode && <span className="mock-badge">DEMO</span>}
        </div>
      </header>

      {mockMode && (
        <div className="mock-banner">
          Running in demo mode with simulated devices. Connect to Firebase for real device sync.
        </div>
      )}

      <div className="controls-bar">
        <h3>Simulation Controls</h3>
        <div className="bulk-controls">
          <button onClick={() => simulateBulkAction('all-on')} className="btn btn-success">All ON</button>
          <button onClick={() => simulateBulkAction('all-off')} className="btn btn-warning">All OFF</button>
          <button onClick={() => simulateBulkAction('simulate-error')} className="btn btn-danger">Simulate Error</button>
          <button onClick={() => simulateBulkAction('simulate-disconnect')} className="btn btn-disconnect">Simulate Disconnect</button>
          <button onClick={() => simulateBulkAction('reset')} className="btn btn-reset">Reset All</button>
        </div>
      </div>

      <main className="main">
        <section className="devices-section">
          <h2>Devices ({devices.length})</h2>
          {devices.length === 0 ? (
            <div className="empty-state">
              <p>No devices found.</p>
            </div>
          ) : (
            <div className="devices-grid">
              {devices.map(device => (
                <DeviceCard
                  key={device.id}
                  device={device}
                  onStateChange={(newState) => simulateDeviceState(device.id, newState)}
                  onStatusChange={(newStatus) => simulateDeviceStatus(device.id, newStatus)}
                />
              ))}
            </div>
          )}
        </section>

        <section className="cameras-section">
          <h2>Security Cameras ({cameras.length})</h2>
          {cameras.length === 0 ? (
            <div className="empty-state">
              <p>No cameras found.</p>
            </div>
          ) : (
            <div className="cameras-grid">
              {cameras.map(camera => (
                <DeviceCard
                  key={camera.id}
                  device={camera}
                  onStateChange={(newState) => simulateDeviceState(camera.id, newState)}
                  onStatusChange={(newStatus) => simulateDeviceStatus(camera.id, newStatus)}
                />
              ))}
            </div>
          )}
        </section>
      </main>

      <footer className="footer">
        <p>Hardware Simulator v1.0 | {mockMode ? 'Demo Mode' : 'Real-time sync with Firebase Firestore'}</p>
      </footer>
    </div>
  );
}

export default App;
