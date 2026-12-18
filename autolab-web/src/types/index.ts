export interface VehicleInput {
  photo?: string | null;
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

export interface PerformanceInput {
  firstId: number; secondId: number; firstWeightKg: number | null; secondWeightKg: number | null;
}
export interface PerformanceMetric {
  key: string; label: string; unit: string; first: number | null; second: number | null;
  lowerIsBetter: boolean; winner: 'first' | 'second' | 'tie' | 'unknown';
}
export interface PerformanceResult {
  first: Vehicle; second: Vehicle; firstWeightKg: number | null; secondWeightKg: number | null;
  metrics: PerformanceMetric[];
}

export interface ServicePlanInput {
  title: string; workshop: string; dueDate: string; dueOdometer: number | null;
  partsCost: number; laborCost: number;
}
export interface ServicePlan extends ServicePlanInput {
  id: number; vehicleId: number; estimatedTotal: number; completed: boolean;
}
export interface Analytics {
  year: number; currency: string; total: number; count: number;
  months: {month:number;total:number}[];
  categories: {category:string;total:number}[];
  vehicles: {id:number;name:string;total:number}[];
}
