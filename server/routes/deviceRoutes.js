import { Router } from 'express';
import validateId from '../middleware/validateId.js';
import {
  createDevice,
  deleteDevice,
  getDevice,
  getDevices,
  updateDevice,
} from '../controllers/deviceController.js';

const router = Router();
router.param('id', validateId);

router.get('/', getDevices);
router.get('/:id', getDevice);
router.post('/', createDevice);
router.put('/:id', updateDevice);
router.delete('/:id', deleteDevice);

export default router;
