import { Router } from 'express';
import { patchVehicle, postVehicle } from '../controllers/vehicleController.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();

router.use(requireAuth, requireRole('mechanic'));

router.post('/', postVehicle);
router.patch('/:vehicleId', patchVehicle);

export default router;
