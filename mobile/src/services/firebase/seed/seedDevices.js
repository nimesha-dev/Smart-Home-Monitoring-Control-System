import { doc, setDoc } from 'firebase/firestore';
import { db } from '../firebaseApp';
import { withTimestamps, HOME_ID } from './seedUtils';
import { deviceMockData } from '../../../features/devices/data/deviceMockData';

export const seedDevices = async () => {
  for (const device of deviceMockData) {
    const { id, ...data } = device;

    const seedData = {
      ...data,
      homeId: HOME_ID,
      roomId: data.roomId || null,
      floorId: data.floorId || null,
    };

    await setDoc(doc(db, 'devices', id), withTimestamps(seedData), { merge: false });
  }
};
