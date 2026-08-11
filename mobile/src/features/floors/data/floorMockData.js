import { createFloor } from '../models/floor';
import { createRoom } from '../models/room';

export const floorMockData = [
  createFloor({
    id: 'floor-ground',
    name: 'Ground Floor',
    rooms: [
      createRoom({
        id: 'room-living',
        name: 'Living Room',
        devices: ['dev-1'],
        metadata: { area: '32m²' }
      }),
      createRoom({
        id: 'room-kitchen',
        name: 'Kitchen',
        devices: ['dev-2', 'dev-3', 'dev-camera-2'],
        metadata: { area: '18m²' }
      }),
      createRoom({
        id: 'room-hallway',
        name: 'Hallway',
        devices: ['dev-4', 'dev-camera-1'],
        metadata: { area: '10m²' }
      }),
      createRoom({
        id: 'room-laundry',
        name: 'Laundry Room',
        devices: ['dev-5'],
        metadata: { area: '12m²' }
      })
    ],
    roomCount: 4,
    deviceCount: 7,
    status: 'ON'
  }),
  createFloor({
    id: 'floor-first',
    name: 'First Floor',
    rooms: [
      createRoom({
        id: 'room-bedroom',
        name: 'Master Bedroom',
        devices: ['dev-6', 'dev-7'],
        metadata: { area: '28m²' }
      }),
      createRoom({
        id: 'room-bathroom',
        name: 'Bathroom',
        devices: ['dev-8'],
        metadata: { area: '12m²' }
      })
    ],
    roomCount: 2,
    deviceCount: 3,
    status: 'ON'
  })
];

export default floorMockData;
