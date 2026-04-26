import { getDocList, getDoc, createDoc, updateDoc, deleteDoc, FrappeListParams } from './api';

// ── Types ───────────────────────────────────────────────────────────────────

export interface Vehicle {
  name: string;
  license_plate: string;
  make: string;
  model: string;
  employee?: string;
  status: string;
  [key: string]: any;
}

export interface VehicleLog {
  name: string;
  license_plate: string;
  employee: string;
  date: string;
  odometer: number;
  [key: string]: any;
}

// ── APIs ────────────────────────────────────────────────────────────────────

// Vehicle
export const getVehicles = (params?: FrappeListParams) => getDocList<Vehicle>('Vehicle', params);
export const getVehicle = (id: string) => getDoc<Vehicle>('Vehicle', id);
export const createVehicle = (data: Partial<Vehicle>) => createDoc<Vehicle>('Vehicle', data);
export const updateVehicle = (id: string, data: Partial<Vehicle>) => updateDoc<Vehicle>('Vehicle', id, data);
export const deleteVehicle = (id: string) => deleteDoc('Vehicle', id);

// Vehicle Log
export const getVehicleLogs = (params?: FrappeListParams) => getDocList<VehicleLog>('Vehicle Log', params);
export const getVehicleLog = (id: string) => getDoc<VehicleLog>('Vehicle Log', id);
export const createVehicleLog = (data: Partial<VehicleLog>) => createDoc<VehicleLog>('Vehicle Log', data);
export const updateVehicleLog = (id: string, data: Partial<VehicleLog>) => updateDoc<VehicleLog>('Vehicle Log', id, data);
export const deleteVehicleLog = (id: string) => deleteDoc('Vehicle Log', id);
