export type UserRole = 'ATHLETE' | 'COACH' | 'RECRUITER' | 'ADMIN';
export type TrainingIntensity = 'LOW' | 'MODERATE' | 'HIGH' | 'MAX';
export type TrainingStatus = 'PLANNED' | 'COMPLETED' | 'CANCELLED';
export type RecommendationPriority = 'LOW' | 'MEDIUM' | 'HIGH';
export type RecommendationStatus = 'ACTIVE' | 'ACCEPTED' | 'COMPLETED' | 'DISMISSED';

export interface Sport {
  id: string;
  name: string;
  category: string;
  description?: string | null;
  primaryMetrics: string[];
  icon?: string | null;
  _count?: { athletes: number; coaches: number };
}

export interface User {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  avatarUrl?: string | null;
  bio?: string | null;
  createdAt: string;
  athleteProfile?: {
    id: string;
    sportId: string | null;
    careerLevel: string;
    readinessScore: number | string;
    sport?: { name: string } | null;
  } | null;
  coachProfile?: {
    id: string;
    sportId: string | null;
    specialization: string | null;
    verified: boolean;
  } | null;
}

export interface Athlete {
  id: string;
  userId: string;
  sportId: string | null;
  position: string | null;
  age: number | null;
  heightCm: number | string | null;
  weightKg: number | string | null;
  dominantSide: string | null;
  experienceYears: number;
  location: string | null;
  clubTeam: string | null;
  careerLevel: string;
  readinessScore: number | string;
  profileHeadline: string | null;
  isDiscoverable: boolean;
  user: { id: string; fullName: string; email: string; avatarUrl: string | null; bio: string | null };
  sport: { id: string; name: string; category: string } | null;
  _count?: { achievements: number; performances: number; trainingSessions: number };
  performances?: PerformanceMetric[];
  trainingSessions?: TrainingSession[];
  achievements?: Achievement[];
  recommendations?: Recommendation[];
}

export interface PerformanceMetric {
  id: string;
  athleteId: string;
  sportId: string | null;
  metricName: string;
  metricCategory: string;
  value: number | string;
  unit: string;
  benchmarkValue: number | string | null;
  percentile: number | string | null;
  recordedAt: string;
  notes: string | null;
  athlete?: { id: string; user: { fullName: string } };
  sport?: { id: string; name: string } | null;
}

export interface TrainingSession {
  id: string;
  athleteId: string;
  coachId: string | null;
  sportId: string | null;
  title: string;
  sessionType: string;
  durationMinutes: number;
  intensity: TrainingIntensity;
  rpe: number | null;
  caloriesBurned: number | null;
  distanceKm: number | string | null;
  status: TrainingStatus;
  scheduledAt: string;
  completedAt: string | null;
  notes: string | null;
  athlete?: { id: string; user: { fullName: string } };
  coach?: { id: string; user: { fullName: string } } | null;
  sport?: { id: string; name: string } | null;
}

export interface Achievement {
  id: string;
  athleteId: string;
  title: string;
  category: string;
  eventName: string | null;
  rankResult: string | null;
  achievedAt: string;
  description: string | null;
  verified: boolean;
  proofUrl: string | null;
  athlete?: { id: string; user: { fullName: string } };
}

export interface Recommendation {
  id: string;
  athleteId: string;
  generatedBy: string;
  category: string;
  priority: RecommendationPriority;
  title: string;
  rationale: string;
  actionSteps: string[];
  focusMetrics: string[];
  status: RecommendationStatus;
  confidenceScore: number | string | null;
  createdAt: string;
}

export interface PostureAnalysis {
  id: string;
  athleteId: string;
  exerciseType: string;
  mediaFilename: string;
  mediaType: string;
  status: string;
  score: number | string | null;
  keyAngles: Record<string, number>;
  feedback: string[];
  engineUsed: string;
  createdAt: string;
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}
