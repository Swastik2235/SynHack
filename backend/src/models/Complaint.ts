import { DataTypes, Model, Optional } from 'sequelize';
import sequelize from '../config/database.js';

export interface ComplaintLocation {
  block: string;
  floor: number;
  room?: string;
  area?: string;
}

export interface ProofOfWork {
  images: string[];
  description: string;
  submittedAt: Date;
}

export interface ComplaintAttributes {
  id: string;
  userId: string;
  title: string;
  description: string;
  category: 'electrical' | 'plumbing' | 'maintenance' | 'cleaning' | 'emergency';
  priority: 'low' | 'medium' | 'high' | 'critical';
  status: 'pending' | 'assigned' | 'in_progress' | 'completed' | 'resolved' | 'rejected';
  location: ComplaintLocation;
  attachments: string[];
  assignedTo?: string;
  proofOfWork?: ProofOfWork;
  isEmergency: boolean;
  voiceTranscript?: string;
  emergencyKeywords?: string[];
  estimatedResolutionTime?: number; // in hours
  actualResolutionTime?: number; // in hours
  createdAt: Date;
  updatedAt: Date;
  resolvedAt?: Date;
}

interface ComplaintCreationAttributes extends Optional<ComplaintAttributes, 'id' | 'createdAt' | 'updatedAt' | 'assignedTo' | 'proofOfWork' | 'voiceTranscript' | 'emergencyKeywords' | 'estimatedResolutionTime' | 'actualResolutionTime' | 'resolvedAt'> {}

class Complaint extends Model<ComplaintAttributes, ComplaintCreationAttributes> implements ComplaintAttributes {
  public id!: string;
  public userId!: string;
  public title!: string;
  public description!: string;
  public category!: 'electrical' | 'plumbing' | 'maintenance' | 'cleaning' | 'emergency';
  public priority!: 'low' | 'medium' | 'high' | 'critical';
  public status!: 'pending' | 'assigned' | 'in_progress' | 'completed' | 'resolved' | 'rejected';
  public location!: ComplaintLocation;
  public attachments!: string[];
  public assignedTo?: string;
  public proofOfWork?: ProofOfWork;
  public isEmergency!: boolean;
  public voiceTranscript?: string;
  public emergencyKeywords?: string[];
  public estimatedResolutionTime?: number;
  public actualResolutionTime?: number;
  public readonly createdAt!: Date;
  public readonly updatedAt!: Date;
  public resolvedAt?: Date;

  // Instance methods
  public isOverdue(): boolean {
    if (!this.estimatedResolutionTime || this.status === 'resolved') {
      return false;
    }
    const estimatedCompletionTime = new Date(this.createdAt.getTime() + this.estimatedResolutionTime * 60 * 60 * 1000);
    return new Date() > estimatedCompletionTime;
  }

  public getResolutionTime(): number | null {
    if (!this.resolvedAt) return null;
    return Math.round((this.resolvedAt.getTime() - this.createdAt.getTime()) / (1000 * 60 * 60)); // in hours
  }

  public canBeAssignedTo(workerId: string): boolean {
    return this.status === 'pending' || (this.status === 'assigned' && this.assignedTo !== workerId);
  }
}

Complaint.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    userId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'users',
        key: 'id',
      },
    },
    title: {
      type: DataTypes.STRING(200),
      allowNull: false,
      validate: {
        notEmpty: true,
        len: [5, 200],
      },
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: false,
      validate: {
        notEmpty: true,
        len: [10, 2000],
      },
    },
    category: {
      type: DataTypes.STRING,
      allowNull: false,
      validate: {
        isIn: [['electrical', 'plumbing', 'maintenance', 'cleaning', 'emergency']],
      },
    },
    priority: {
      type: DataTypes.STRING,
      allowNull: false,
      defaultValue: 'medium',
      validate: {
        isIn: [['low', 'medium', 'high', 'critical']],
      },
    },
    status: {
      type: DataTypes.STRING,
      allowNull: false,
      defaultValue: 'pending',
      validate: {
        isIn: [['pending', 'assigned', 'in_progress', 'completed', 'resolved', 'rejected']],
      },
    },
    location: {
      type: DataTypes.TEXT,
      allowNull: false,
      get() {
        const value = this.getDataValue('location' as any);
        return value ? JSON.parse(value as string) : {};
      },
      set(value: ComplaintLocation) {
        this.setDataValue('location' as any, JSON.stringify(value));
      },
      validate: {
        isValidLocation(value: string) {
          const parsed = JSON.parse(value);
          if (!parsed.block || !parsed.floor) {
            throw new Error('Location must include block and floor');
          }
          if (typeof parsed.floor !== 'number' || parsed.floor < 0) {
            throw new Error('Floor must be a non-negative number');
          }
        },
      },
    },
    attachments: {
      type: DataTypes.TEXT,
      allowNull: false,
      defaultValue: '[]',
      get() {
        const value = this.getDataValue('attachments' as any);
        return value ? JSON.parse(value as string) : [];
      },
      set(value: string[]) {
        this.setDataValue('attachments' as any, JSON.stringify(value));
      },
    },
    assignedTo: {
      type: DataTypes.UUID,
      allowNull: true,
      references: {
        model: 'users',
        key: 'id',
      },
    },
    proofOfWork: {
      type: DataTypes.TEXT,
      allowNull: true,
      get() {
        const value = this.getDataValue('proofOfWork' as any);
        return value ? JSON.parse(value as string) : null;
      },
      set(value: ProofOfWork | null) {
        this.setDataValue('proofOfWork' as any, value ? JSON.stringify(value) : null);
      },
    },
    isEmergency: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    voiceTranscript: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    emergencyKeywords: {
      type: DataTypes.TEXT,
      allowNull: true,
      get() {
        const value = this.getDataValue('emergencyKeywords' as any);
        return value ? JSON.parse(value as string) : [];
      },
      set(value: string[]) {
        this.setDataValue('emergencyKeywords' as any, value ? JSON.stringify(value) : null);
      },
    },
    estimatedResolutionTime: {
      type: DataTypes.INTEGER,
      allowNull: true,
      validate: {
        min: 1,
        max: 168, // 1 week max
      },
    },
    actualResolutionTime: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    createdAt: {
      type: DataTypes.DATE,
      allowNull: false,
    },
    updatedAt: {
      type: DataTypes.DATE,
      allowNull: false,
    },
    resolvedAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
  },
  {
    sequelize,
    modelName: 'Complaint',
    tableName: 'complaints',
    indexes: [
      {
        fields: ['user_id'],
      },
      {
        fields: ['assigned_to'],
      },
      {
        fields: ['status'],
      },
      {
        fields: ['priority'],
      },
      {
        fields: ['category'],
      },
      {
        fields: ['is_emergency'],
      },
      {
        fields: ['created_at'],
      },
      {
        fields: ['location'],
        using: 'gin',
      },
    ],
  }
);

export default Complaint;