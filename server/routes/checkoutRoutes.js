import { Router } from 'express';
import validateId from '../middleware/validateId.js';
import { createCheckout, getCheckouts, returnCheckout } from '../controllers/checkoutController.js';

const router = Router();
router.param('id', validateId);

router.get('/', getCheckouts);
router.post('/', createCheckout);
router.patch('/:id/return', returnCheckout);

export default router;
