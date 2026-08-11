import { createDevice } from '../models/device';
import { DEVICE_TYPES } from '../../../shared/constants/deviceTypes';
import { DEVICE_STATUS } from '../../../shared/constants/deviceStatus';

const getPastTimestampISO = (offsetMs) => {
  return new Date(Date.now() - offsetMs).toISOString();
};

export const deviceMockData = [
  createDevice({
    id: 'dev-1',
    name: 'Living Room Ceiling Light',
    type: DEVICE_TYPES.LIGHT,
    status: DEVICE_STATUS.ON,
    roomId: 'room-living',
    floorId: 'floor-ground',
    state: { power: true, brightness: 80 },
    powerConsumption: 60,
    lastUpdated: getPastTimestampISO(2 * 60 * 1000)
  }),
  createDevice({
    id: 'dev-2',
    name: 'Kitchen Light',
    type: DEVICE_TYPES.LIGHT,
    status: DEVICE_STATUS.ON,
    roomId: 'room-kitchen',
    floorId: 'floor-ground',
    state: { power: true, brightness: 100 },
    powerConsumption: 40,
    lastUpdated: getPastTimestampISO(5 * 60 * 1000)
  }),
  createDevice({
    id: 'dev-3',
    name: 'Kitchen Outlet',
    type: DEVICE_TYPES.OUTLET,
    status: DEVICE_STATUS.ON,
    roomId: 'room-kitchen',
    floorId: 'floor-ground',
    state: { power: true },
    powerConsumption: 200,
    lastUpdated: getPastTimestampISO(10 * 60 * 1000)
  }),
  createDevice({
    id: 'dev-4',
    name: 'Hallway Switch Panel',
    type: DEVICE_TYPES.SWITCH_PANEL,
    status: DEVICE_STATUS.ON,
    roomId: 'room-hallway',
    floorId: 'floor-ground',
    state: { power: true },
    powerConsumption: 45,
    switches: [
      { id: 1, name: 'Ceiling Light', status: DEVICE_STATUS.ON },
      { id: 2, name: 'Wall Lamp', status: DEVICE_STATUS.OFF },
      { id: 3, name: 'Porch Light', status: DEVICE_STATUS.ON }
    ],
    lastUpdated: getPastTimestampISO(45 * 1000)
  }),
  createDevice({
    id: 'dev-5',
    name: 'Smart Laundry Iron',
    type: DEVICE_TYPES.IRON,
    status: DEVICE_STATUS.OFF,
    roomId: 'room-laundry',
    floorId: 'floor-ground',
    state: { power: false },
    powerConsumption: 1800,
    maxOnDuration: 15,
    lastUpdated: getPastTimestampISO(2 * 60 * 60 * 1000)
  }),
  createDevice({
    id: 'dev-6',
    name: 'Bedroom Fan',
    type: 'FAN',
    status: DEVICE_STATUS.OFF,
    roomId: 'room-bedroom',
    floorId: 'floor-first',
    state: { power: false, speed: 'MEDIUM' },
    powerConsumption: 75,
    lastUpdated: getPastTimestampISO(5 * 60 * 1000)
  }),
  createDevice({
    id: 'dev-7',
    name: 'Thermostat',
    type: 'THERMOSTAT',
    status: DEVICE_STATUS.ON,
    roomId: 'room-bedroom',
    floorId: 'floor-first',
    state: { power: true, targetTemperature: 24 },
    powerConsumption: 0,
    lastUpdated: getPastTimestampISO(10 * 60 * 1000)
  }),
  createDevice({
    id: 'dev-8',
    name: 'Bathroom Outlet',
    type: DEVICE_TYPES.OUTLET,
    status: DEVICE_STATUS.OFF,
    roomId: 'room-bathroom',
    floorId: 'floor-first',
    state: { power: false },
    powerConsumption: 100,
    lastUpdated: getPastTimestampISO(30 * 60 * 1000)
  }),
  createDevice({
    id: 'dev-camera-1',
    name: 'Front Gate Camera',
    type: DEVICE_TYPES.CAMERA,
    status: DEVICE_STATUS.ON,
    roomId: 'room-hallway',
    floorId: 'floor-ground',
    state: { power: true },
    powerConsumption: 0,
    streaming: true,
    recording: true,
    motionDetection: true,
    lastUpdated: getPastTimestampISO(24 * 60 * 60 * 1000)
  }),
  createDevice({
    id: 'dev-camera-2',
    name: 'Backyard Camera',
    type: DEVICE_TYPES.CAMERA,
    status: DEVICE_STATUS.OFF,
    roomId: 'room-kitchen',
    floorId: 'floor-ground',
    state: { power: false },
    powerConsumption: 0,
    streaming: false,
    recording: false,
    motionDetection: false,
    lastUpdated: getPastTimestampISO(5 * 60 * 1000)
  })
];

export const getDeviceById = (id) => {
  return deviceMockData.find(dev => dev.id === id) || deviceMockData[0];
};

export const getDevicesByFloor = (floorId) => {
  return deviceMockData.filter(dev => dev.floorId === floorId);
};

export default deviceMockData;
