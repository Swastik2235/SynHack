import { Router } from 'express';
import authRoutes from './auth.js';
import complaintRoutes from './complaints.js';
import emergencyRoutes from './emergency.js';
import notificationRoutes from './notifications.js';
import voiceRoutes from './voice.js';
import fileRoutes from './files.js';
import monitoringRoutes from './monitoring.js';

const router = Router();

// Mount auth routes
router.use('/auth', authRoutes);

// Mount complaint routes
router.use('/complaints', complaintRoutes);

// Mount emergency routes
router.use('/emergency', emergencyRoutes);

// Mount notification routes
router.use('/notifications', notificationRoutes);

// Mount voice processing routes
router.use('/voice', voiceRoutes);

// Mount file management routes
router.use('/files', fileRoutes);

// Mount monitoring routes
router.use('/monitoring', monitoringRoutes);

// Health check endpoint
router.get('/health', (_req, res) => {
  res.status(200).json({
    success: true,
    message: 'API is healthy',
    timestamp: new Date(),
  });
});

export default router;