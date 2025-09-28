import express from 'express';
import { getCityInfo } from '../controllers/cityInfoController.js';

const router = express.Router();

router.get('/', getCityInfo);

export default router;
