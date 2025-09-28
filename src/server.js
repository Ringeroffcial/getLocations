import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import rateLimiter from '../middleware/rateLimiter.js';
import statesRoutes from '../routes/statesRoutes.js';
import countriesRoutes from '../routes/countriesRoutes.js';
import citiesRoutes from '../routes/citiesRoutes.js';
import cityInfoRoutes from '../routes/cityInfoRoutes.js';
import streetsRoutes from '../routes/streetsRoutes.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

app.use(express.json());
app.use(cors());
app.use(rateLimiter); 

// Use routes
app.use('/countries', countriesRoutes);
app.use('/states', statesRoutes);
app.use('/cities', citiesRoutes);
app.use('/cityinfo', cityInfoRoutes);
app.use('/streets', streetsRoutes);

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
