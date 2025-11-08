import { z } from 'zod';

export const ComplaintCategory = z.enum([
  'electrical',
  'plumbing',
  'maintenance',
  'cleaning',
  'emergency'
]);
export type ComplaintCategory = z.infer<typeof ComplaintCategory>;

export const ComplaintPriority = z.enum(['low', 'medium', 'high', 'critical']);
export type ComplaintPriority = z.infer<typeof ComplaintPriority>;

export const ComplaintStatus = z.enum([
  'pending',
  'assigned',
  'in_progress',
  'completed',
  'resolved',
  'rejected'
]);
export type ComplaintStatus = z.infer<typeof ComplaintStatus>;

export const LocationSchema = z.object({
  block: z.string().min(1),
  floor: z.number().int().positive(),
  room: z.string().optional(),
  area: z.string().optional(),
});
export type Location = z.infer<typeof LocationSchema>;

export const ProofOfWorkSchema = z.object({
  images: z.array(z.string()),
  description: z.string().min(1),
  submittedAt: z.date(),
});
export type ProofOfWork = z.infer<typeof ProofOfWorkSchema>;

export const ComplaintSchema = z.object({
  id: z.string().uuid(),
  userId: z.string().uuid(),
  title: z.string().min(1),
  description: z.string().min(10),
  category: ComplaintCategory,
  priority: ComplaintPriority,
  status: ComplaintStatus,
  location: LocationSchema,
  attachments: z.array(z.string()),
  assignedTo: z.string().uuid().optional(),
  proofOfWork: ProofOfWorkSchema.optional(),
  isEmergency: z.boolean(),
  voiceTranscript: z.string().optional(),
  createdAt: z.date(),
  updatedAt: z.date(),
  resolvedAt: z.date().optional(),
});

export type Complaint = z.infer<typeof ComplaintSchema>;

export const CreateComplaintSchema = ComplaintSchema.omit({
  id: true,
  status: true,
  assignedTo: true,
  proofOfWork: true,
  isEmergency: true,
  createdAt: true,
  updatedAt: true,
  resolvedAt: true,
});

export type CreateComplaint = z.infer<typeof CreateComplaintSchema>;

export const UpdateComplaintSchema = z.object({
  status: ComplaintStatus.optional(),
  assignedTo: z.string().uuid().optional(),
  proofOfWork: ProofOfWorkSchema.optional(),
});

export type UpdateComplaint = z.infer<typeof UpdateComplaintSchema>;