import express from 'express';
import { getStreets } from '../controllers/streetsController.js';

const router = express.Router();

router.get('/', getStreets);

export default router;
