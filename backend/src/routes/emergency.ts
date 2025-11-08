import express from 'express';
import {
  analyzeEmergencyContent,
  processComplaintEmergency,
  getPriorityQueue,
  checkEscalation,
  getEmergencyKeywords,
  updateEmergencyKeyword,
  removeEmergencyKeyword,
  getEscalationRules,
  updateEscalationRule,
  getComplaintEscalationHistory,
  sendTestEmergencyAlert,
} from '../controllers/emergencyController.js';
import { authenticateToken, authorizeRoles } from '../middleware/auth.js';

const router = express.Router();

// Emergency detection routes
router.post('/analyze', authenticateToken, analyzeEmergencyContent);
router.post('/complaints/:complaintId/process', authenticateToken, processComplaintEmergency);

// Priority queue routes
router.get('/priority-queue', authenticateToken, getPriorityQueue);

// Escalation routes
router.post('/escalation/check', authenticateToken, authorizeRoles('admin'), checkEscalation);
router.get('/escalation/rules', authenticateToken, authorizeRoles('admin'), getEscalationRules);
router.put('/escalation/rules/:ruleId', authenticateToken, authorizeRoles('admin'), updateEscalationRule);
router.get('/escalation/complaints/:complaintId/history', authenticateToken, getComplaintEscalationHistory);

// Emergency keywords management
router.get('/keywords', authenticateToken, authorizeRoles('admin'), getEmergencyKeywords);
router.post('/keywords', authenticateToken, authorizeRoles('admin'), updateEmergencyKeyword);
router.delete('/keywords/:keyword', authenticateToken, authorizeRoles('admin'), removeEmergencyKeyword);

// Testing routes (should be removed or secured in production)
router.post('/test/alert', authenticateToken, authorizeRoles('admin'), sendTestEmergencyAlert);

export default router;