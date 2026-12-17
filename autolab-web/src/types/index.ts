export interface VehicleInput {
  brand: string; model: string; year: number; horsepower: number;
  torque: number; topSpeed: number; engineDisplacement: number;
  acceleration: number; fuelType: string; transmission: string; drivetrain: string;
}
export interface Vehicle extends VehicleInput { id: number }
export type Category = 'Fuel' | 'Maintenance' | 'Insurance'
export interface EntryInput {
  category: Category; description: string; date: string; cost: number; odometer: number;
}
export interface Entry extends EntryInput { id: number; vehicleId: number }
export interface Summary {
  currency: string; totalCost: number; fuelCost: number;
  maintenanceCost: number; insuranceCost: number; entryCount: number;
}
export interface Comparison {
  first: Vehicle; second: Vehicle; horsepowerDifference: number; torqueDifference: number; topSpeedDifference: number;
}
