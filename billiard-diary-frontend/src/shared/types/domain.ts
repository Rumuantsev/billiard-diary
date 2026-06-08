export type Role = 'admin' | 'coach' | 'athlete';
export type TrainingType = 'athlete' | 'group';
export type TrainingStatus = 'scheduled' | 'in_progress' | 'completed' | 'cancelled' | 'missed';
export type TrainingItemStatus = 'not_started' | 'in_progress' | 'completed' | 'skipped';
export type AttendanceStatus = 'unknown' | 'present' | 'absent';
export type StrokeType = 'solid' | 'dashed';
export type LineType = 'solidLine' | 'dashedLine' | 'soldArrow' | 'dashedArrow';
export type BallType = StrokeType | 'solidhasGuides' | 'dashedhasGuides';
export type PowerValue = 1 | 1.5 | 2 | 2.5 | 3 | 3.5 | 4;

export interface User {
  id: string;
  email: string;
  name: string;
  role: Role;
  coachId: string | null;
}

export interface Point {
  x: number;
  y: number;
}

export interface Ball {
  id: string;
  x: number;
  y: number;
  type: BallType;
  hasGuides?: boolean;
}

export interface Line {
  id: string;
  from: Point;
  to: Point;
  type: LineType;
}

export interface ExercisePosition {
  balls?: Array<{ x: number; y: number; type: BallType; hasGuides?: boolean }>;
  lines?: Array<{ from: Point; to: Point; type: LineType }>;
  spin?: Point;
  power?: PowerValue;
}

export interface Exercise {
  id: string;
  title: string;
  description: string | null;
  position: ExercisePosition | null;
  folderId: string | null;
}

export interface Folder {
  id: string;
  name?: string;
  title?: string;
  parentId: string | null;
  exercisesCount?: number;
}

export interface Group {
  id: string;
  name: string;
  description: string | null;
  athletesCount?: number;
  athletes?: User[];
}

export interface TrainingItem {
  id?: string;
  exerciseId: string;
  orderIndex: number;
  targetAttempts: number;
  resultAttempts?: number | null;
  resultSuccesses?: number | null;
  status?: TrainingItemStatus;
  exercise?: Exercise;
}

export interface AthleteTraining {
  id: string;
  groupTrainingId?: string | null;
  athleteId: string;
  startsAt: string;
  endsAt: string;
  status: TrainingStatus;
  attendanceStatus?: AttendanceStatus;
  itemsCount?: number;
  items?: TrainingItem[];
  athlete?: User;
}

export interface GroupTraining {
  id: string;
  groupId: string;
  startsAt: string;
  endsAt: string;
  status: TrainingStatus;
  athleteTrainingsCount?: number;
  athleteTrainings?: AthleteTraining[];
}

export interface TrainingEnvelope {
  type: TrainingType;
  athleteTraining?: AthleteTraining;
  groupTraining?: GroupTraining;
}


export interface TrainingComment {
  id: string | number;
  athleteTrainingId: string | number;
  authorId: string | number;
  authorName: string;
  text: string;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

export interface Notice {
  type: 'success' | 'error';
  text: string;
}
