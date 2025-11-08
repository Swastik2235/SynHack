import { Op } from 'sequelize';
import Complaint from '../models/Complaint.js';
import ActivityLog from '../models/ActivityLog.js';

export interface EmergencyKeywordConfig {
  keyword: string;
  priority: 'low' | 'medium' | 'high' | 'critical';
  category?: 'electrical' | 'plumbing' | 'maintenance' | 'cleaning' | 'emergency';
  escalationLevel: number; // 1-5, higher means more urgent
}

export interface EmergencyDetectionResult {
  isEmergency: boolean;
  detectedKeywords: string[];
  suggestedPriority: 'low' | 'medium' | 'high' | 'critical';
  suggestedCategory: 'electrical' | 'plumbing' | 'maintenance' | 'cleaning' | 'emergency';
  escalationLevel: number;
  confidence: number; // 0-1
}

export interface PriorityQueueItem {
  complaintId: string;
  priority: 'low' | 'medium' | 'high' | 'critical';
  isEmergency: boolean;
  escalationLevel: number;
  createdAt: Date;
  estimatedResolutionTime: number | undefined;
}

class EmergencyDetectionService {
  private emergencyKeywords: EmergencyKeywordConfig[] = [
    // Critical emergencies
    { keyword: 'fire', priority: 'critical', category: 'emergency', escalationLevel: 5 },
    { keyword: 'explosion', priority: 'critical', category: 'emergency', escalationLevel: 5 },
    { keyword: 'gas leak', priority: 'critical', category: 'emergency', escalationLevel: 5 },
    { keyword: 'medical emergency', priority: 'critical', category: 'emergency', escalationLevel: 5 },
    { keyword: 'unconscious', priority: 'critical', category: 'emergency', escalationLevel: 5 },
    { keyword: 'bleeding', priority: 'critical', category: 'emergency', escalationLevel: 5 },
    { keyword: 'chest pain', priority: 'critical', category: 'emergency', escalationLevel: 5 },
    { keyword: 'difficulty breathing', priority: 'critical', category: 'emergency', escalationLevel: 5 },
    { keyword: 'smoke', priority: 'critical', category: 'emergency', escalationLevel: 5 },
    { keyword: 'burning smell', priority: 'critical', category: 'emergency', escalationLevel: 5 },
    
    // High priority emergencies
    { keyword: 'water leakage', priority: 'high', category: 'plumbing', escalationLevel: 4 },
    { keyword: 'short circuit', priority: 'high', category: 'electrical', escalationLevel: 4 },
    { keyword: 'power outage', priority: 'high', category: 'electrical', escalationLevel: 4 },
    { keyword: 'electrical shock', priority: 'high', category: 'electrical', escalationLevel: 4 },
    { keyword: 'sparks', priority: 'high', category: 'electrical', escalationLevel: 4 },
    { keyword: 'flooding', priority: 'high', category: 'plumbing', escalationLevel: 4 },
    { keyword: 'burst pipe', priority: 'high', category: 'plumbing', escalationLevel: 4 },
    { keyword: 'structural damage', priority: 'high', category: 'maintenance', escalationLevel: 4 },
    { keyword: 'ceiling collapse', priority: 'high', category: 'maintenance', escalationLevel: 4 },
    { keyword: 'broken window', priority: 'high', category: 'maintenance', escalationLevel: 3 },
    
    // Medium-high priority issues
    { keyword: 'no electricity', priority: 'high', category: 'electrical', escalationLevel: 3 },
    { keyword: 'no water', priority: 'high', category: 'plumbing', escalationLevel: 3 },
    { keyword: 'heating issues', priority: 'high', category: 'electrical', escalationLevel: 3 },
    { keyword: 'ac not working', priority: 'high', category: 'electrical', escalationLevel: 3 },
    { keyword: 'toilet overflow', priority: 'high', category: 'plumbing', escalationLevel: 3 },
    { keyword: 'sewage backup', priority: 'high', category: 'plumbing', escalationLevel: 3 },
    { keyword: 'door lock broken', priority: 'high', category: 'maintenance', escalationLevel: 3 },
    
    // Medium priority issues
    { keyword: 'plumbing problems', priority: 'medium', category: 'plumbing', escalationLevel: 2 },
    { keyword: 'electrical faults', priority: 'medium', category: 'electrical', escalationLevel: 2 },
    { keyword: 'maintenance required', priority: 'medium', category: 'maintenance', escalationLevel: 2 },
    { keyword: 'cleaning needed', priority: 'medium', category: 'cleaning', escalationLevel: 1 },
  ];

  /**
   * Analyze text content for emergency keywords and determine priority
   */
  public analyzeEmergencyContent(text: string): EmergencyDetectionResult {
    const normalizedText = text.toLowerCase().trim();
    const detectedKeywords: string[] = [];
    const matchedConfigs: EmergencyKeywordConfig[] = [];

    // Check for emergency keywords
    for (const config of this.emergencyKeywords) {
      if (normalizedText.includes(config.keyword.toLowerCase())) {
        detectedKeywords.push(config.keyword);
        matchedConfigs.push(config);
      }
    }

    // If no keywords found, return non-emergency result
    if (matchedConfigs.length === 0) {
      return {
        isEmergency: false,
        detectedKeywords: [],
        suggestedPriority: 'medium',
        suggestedCategory: 'maintenance',
        escalationLevel: 1,
        confidence: 0,
      };
    }

    // Find the highest priority match
    const highestPriorityConfig = matchedConfigs.reduce((highest, current) => {
      const priorityOrder = { low: 1, medium: 2, high: 3, critical: 4 };
      return priorityOrder[current.priority] > priorityOrder[highest.priority] ? current : highest;
    });

    // Calculate confidence based on number of matches and escalation levels
    const totalEscalationLevel = matchedConfigs.reduce((sum, config) => sum + config.escalationLevel, 0);
    const avgEscalationLevel = totalEscalationLevel / matchedConfigs.length;
    const confidence = Math.min(0.3 + (matchedConfigs.length * 0.2) + (avgEscalationLevel * 0.1), 1.0);

    // Determine if it's an emergency (high or critical priority)
    const isEmergency = highestPriorityConfig.priority === 'high' || highestPriorityConfig.priority === 'critical';

    return {
      isEmergency,
      detectedKeywords,
      suggestedPriority: highestPriorityConfig.priority,
      suggestedCategory: highestPriorityConfig.category || 'emergency',
      escalationLevel: highestPriorityConfig.escalationLevel,
      confidence,
    };
  }

  /**
   * Process complaint for emergency detection and update accordingly
   */
  public async processComplaintForEmergency(complaintId: string): Promise<EmergencyDetectionResult> {
    const complaint = await Complaint.findByPk(complaintId);
    if (!complaint) {
      throw new Error('Complaint not found');
    }

    // Analyze both title and description for emergency content
    const titleAnalysis = this.analyzeEmergencyContent(complaint.title);
    const descriptionAnalysis = this.analyzeEmergencyContent(complaint.description);
    
    // Also analyze voice transcript if available
    let voiceAnalysis: EmergencyDetectionResult | null = null;
    if (complaint.voiceTranscript) {
      voiceAnalysis = this.analyzeEmergencyContent(complaint.voiceTranscript);
    }

    // Combine results - take the highest priority/escalation level
    const allAnalyses = [titleAnalysis, descriptionAnalysis, voiceAnalysis].filter(Boolean) as EmergencyDetectionResult[];
    const combinedResult = this.combineAnalysisResults(allAnalyses);

    // Update complaint if emergency detected
    if (combinedResult.isEmergency) {
      const updateData: any = {
        isEmergency: true,
        priority: combinedResult.suggestedPriority,
        emergencyKeywords: combinedResult.detectedKeywords,
      };

      // Update category only if it's more specific than current
      if (complaint.category === 'emergency' || combinedResult.suggestedCategory !== 'emergency') {
        updateData.category = combinedResult.suggestedCategory;
      }

      await complaint.update(updateData);

      // Log emergency detection
      await ActivityLog.logComplaintAction(
        complaintId,
        'system',
        'emergency_detected',
        {
          previousPriority: complaint.priority,
          previousIsEmergency: complaint.isEmergency,
        },
        {
          detectedKeywords: combinedResult.detectedKeywords,
          newPriority: combinedResult.suggestedPriority,
          escalationLevel: combinedResult.escalationLevel,
          confidence: combinedResult.confidence,
        }
      );
    }

    return combinedResult;
  }

  /**
   * Combine multiple analysis results to get the most critical one
   */
  private combineAnalysisResults(analyses: EmergencyDetectionResult[]): EmergencyDetectionResult {
    if (analyses.length === 0) {
      return {
        isEmergency: false,
        detectedKeywords: [],
        suggestedPriority: 'medium',
        suggestedCategory: 'maintenance',
        escalationLevel: 1,
        confidence: 0,
      };
    }

    if (analyses.length === 1) {
      return analyses[0];
    }

    // Find the analysis with highest escalation level
    const highestEscalation = analyses.reduce((highest, current) => {
      return current.escalationLevel > highest.escalationLevel ? current : highest;
    });

    // Combine all detected keywords
    const allKeywords = [...new Set(analyses.flatMap(a => a.detectedKeywords))];

    // Calculate combined confidence
    const avgConfidence = analyses.reduce((sum, a) => sum + a.confidence, 0) / analyses.length;
    const combinedConfidence = Math.min(avgConfidence * 1.2, 1.0); // Boost confidence for multiple matches

    return {
      isEmergency: highestEscalation.isEmergency,
      detectedKeywords: allKeywords,
      suggestedPriority: highestEscalation.suggestedPriority,
      suggestedCategory: highestEscalation.suggestedCategory,
      escalationLevel: highestEscalation.escalationLevel,
      confidence: combinedConfidence,
    };
  }

  /**
   * Get priority queue for complaints based on emergency status and priority
   */
  public async getPriorityQueue(filters?: {
    assignedTo?: string;
    location?: { block?: string; floor?: number };
    limit?: number;
  }): Promise<PriorityQueueItem[]> {
    const whereClause: any = {
      status: ['pending', 'assigned', 'in_progress'],
    };

    if (filters?.assignedTo) {
      whereClause.assignedTo = filters.assignedTo;
    }

    if (filters?.location) {
      if (filters.location.block) {
        whereClause['location.block'] = filters.location.block;
      }
      if (filters.location.floor !== undefined) {
        whereClause['location.floor'] = filters.location.floor;
      }
    }

    const complaints = await Complaint.findAll({
      where: whereClause,
      attributes: ['id', 'priority', 'isEmergency', 'emergencyKeywords', 'createdAt', 'estimatedResolutionTime'],
      order: [
        ['isEmergency', 'DESC'],
        ['priority', 'DESC'],
        ['createdAt', 'ASC'],
      ],
      limit: filters?.limit || 100,
    });

    return complaints.map(complaint => {
      // Calculate escalation level based on emergency keywords
      let escalationLevel = 1;
      if (complaint.emergencyKeywords && complaint.emergencyKeywords.length > 0) {
        const keywordConfigs = complaint.emergencyKeywords.map(keyword => 
          this.emergencyKeywords.find(config => config.keyword === keyword)
        ).filter(Boolean) as EmergencyKeywordConfig[];
        
        if (keywordConfigs.length > 0) {
          escalationLevel = Math.max(...keywordConfigs.map(config => config.escalationLevel));
        }
      }

      return {
        complaintId: complaint.id,
        priority: complaint.priority,
        isEmergency: complaint.isEmergency,
        escalationLevel,
        createdAt: complaint.createdAt,
        estimatedResolutionTime: complaint.estimatedResolutionTime,
      };
    });
  }

  /**
   * Check for complaints that need escalation based on time and priority
   */
  public async checkForEscalation(): Promise<string[]> {
    const now = new Date();
    const escalationThresholds = {
      critical: 15 * 60 * 1000, // 15 minutes
      high: 60 * 60 * 1000,     // 1 hour
      medium: 4 * 60 * 60 * 1000, // 4 hours
      low: 24 * 60 * 60 * 1000,   // 24 hours
    };

    const complaintsNeedingEscalation: string[] = [];

    for (const [priority, threshold] of Object.entries(escalationThresholds)) {
      const complaints = await Complaint.findAll({
        where: {
          priority: priority as any,
          status: ['pending', 'assigned'],
          createdAt: {
            [Op.lt]: new Date(now.getTime() - threshold),
          },
        },
        attributes: ['id', 'priority', 'createdAt', 'isEmergency'],
      });

      for (const complaint of complaints) {
        complaintsNeedingEscalation.push(complaint.id);
        
        // Log escalation
        await ActivityLog.logComplaintAction(
          complaint.id,
          'system',
          'complaint_escalated',
          { priority: complaint.priority },
          { 
            escalationReason: 'time_threshold_exceeded',
            thresholdMinutes: threshold / (60 * 1000),
            ageMinutes: (now.getTime() - complaint.createdAt.getTime()) / (60 * 1000),
          }
        );
      }
    }

    return complaintsNeedingEscalation;
  }

  /**
   * Get emergency keywords configuration
   */
  public getEmergencyKeywords(): EmergencyKeywordConfig[] {
    return [...this.emergencyKeywords];
  }

  /**
   * Add or update emergency keyword configuration
   */
  public updateEmergencyKeyword(config: EmergencyKeywordConfig): void {
    const existingIndex = this.emergencyKeywords.findIndex(
      existing => existing.keyword.toLowerCase() === config.keyword.toLowerCase()
    );

    if (existingIndex >= 0) {
      this.emergencyKeywords[existingIndex] = config;
    } else {
      this.emergencyKeywords.push(config);
    }
  }

  /**
   * Remove emergency keyword configuration
   */
  public removeEmergencyKeyword(keyword: string): boolean {
    const index = this.emergencyKeywords.findIndex(
      config => config.keyword.toLowerCase() === keyword.toLowerCase()
    );

    if (index >= 0) {
      this.emergencyKeywords.splice(index, 1);
      return true;
    }

    return false;
  }
}

export default new EmergencyDetectionService();