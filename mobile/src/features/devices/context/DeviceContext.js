import React, { createContext, useState, useEffect } from 'react';
import { deviceRepository as firebaseDeviceRepository } from '../../../services/firebase/repositories';
import { isFirebaseConfigured } from '../../../services/firebase';
import { useHomeContext } from '../../home/context/HomeContext';
import { DEVICE_STATUS } from '../../../shared/constants/deviceStatus';
import { DEVICE_TYPES } from '../../../shared/constants/deviceTypes';

export const DeviceContext = createContext({
  devices: [],
  toggleDevice: () => {},
  toggleSubSwitch: () => {},
  updateDeviceStatus: () => {},
  updateDeviceState: () => {},
  getDevice: () => {},
  loading: true,
  error: null,
});

export function DeviceProvider({ children }) {
  const { homeId, loading: homeLoading } = useHomeContext();
  const [devices, setDevices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (homeLoading) return;

    if (!isFirebaseConfigured() || !homeId) {
      setDevices([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    const unsubscribe = firebaseDeviceRepository.subscribeToDevices(homeId, (fetchedDevices) => {
      setDevices(fetchedDevices);
      setError(null);
      setLoading(false);
    });
    return () => unsubscribe();
  }, [homeId, homeLoading]);

  const getDevice = (deviceId) => devices.find(d => d.id === deviceId);

  const toggleDevice = async (deviceId) => {
    const device = getDevice(deviceId);
    if (!device || device.type === DEVICE_TYPES.CAMERA) return;

    const nextPower = !device.state.power;
    const nextStatus = nextPower ? DEVICE_STATUS.ON : DEVICE_STATUS.OFF;

    try {
      await firebaseDeviceRepository.updateDeviceState(deviceId, { power: nextPower });
      await firebaseDeviceRepository.updateDeviceStatus(deviceId, nextStatus);
    } catch (err) {
      console.error('[DeviceContext] toggleDevice failed', err);
      setError('Unable to toggle device. Check your connection.');
    }
  };

  const toggleSubSwitch = async (deviceId, switchId) => {
    const device = getDevice(deviceId);
    if (!device || device.type !== DEVICE_TYPES.SWITCH_PANEL) return;

    const updatedSwitches = device.switches.map(s => {
      if (s.id !== switchId) return s;
      const nextStatus = s.status === DEVICE_STATUS.ON ? DEVICE_STATUS.OFF : DEVICE_STATUS.ON;
      return { ...s, status: nextStatus };
    });

    const activeCount = updatedSwitches.filter(s => s.status === DEVICE_STATUS.ON).length;
    const nextStatus = activeCount > 0 ? DEVICE_STATUS.ON : DEVICE_STATUS.OFF;

    try {
      await firebaseDeviceRepository.updateDeviceState(deviceId, { switches: updatedSwitches });
      await firebaseDeviceRepository.updateDeviceStatus(deviceId, nextStatus);
    } catch (err) {
      console.error('[DeviceContext] toggleSubSwitch Firebase update failed', err);
      setError('Unable to update switch. Check your connection.');
    }
  };

  const updateDeviceStatus = async (deviceId, status) => {
    try {
      await firebaseDeviceRepository.updateDeviceStatus(deviceId, status);
    } catch (err) {
      console.error('[DeviceContext] updateDeviceStatus failed', err);
      setError('Unable to update device status.');
    }
  };

  const updateDeviceState = async (deviceId, stateChanges) => {
    try {
      await firebaseDeviceRepository.updateDeviceState(deviceId, stateChanges);
      if (Object.prototype.hasOwnProperty.call(stateChanges, 'power')) {
        const nextStatus = stateChanges.power ? DEVICE_STATUS.ON : DEVICE_STATUS.OFF;
        await firebaseDeviceRepository.updateDeviceStatus(deviceId, nextStatus);
      }
    } catch (err) {
      console.error('[DeviceContext] updateDeviceState failed', err);
      setError('Unable to update device state.');
    }
  };

  return (
    <DeviceContext.Provider value={{
      devices, toggleDevice, toggleSubSwitch,
      updateDeviceStatus, updateDeviceState, getDevice,
      loading, error,
    }}>
      {children}
    </DeviceContext.Provider>
  );
}

export default DeviceProvider;
