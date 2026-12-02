import { createVehicle, updateVehicle } from '../services/vehicleService.js';

export async function postVehicle(req, res) {
  const vehicle = await createVehicle(req.body);
  res.status(201).json({ vehicle });
}

export async function patchVehicle(req, res) {
  const vehicle = await updateVehicle(req.params.vehicleId, req.body);
  res.json({ vehicle });
}
