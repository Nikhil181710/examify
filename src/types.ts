
export enum ViolationType {
  TAB_SWITCH = 'TAB_SWITCH',
  WINDOW_BLUR = 'WINDOW_BLUR',
  WINDOW_RESIZE = 'WINDOW_RESIZE',
  COPY_ATTEMPT = 'COPY_ATTEMPT',
  PASTE_ATTEMPT = 'PASTE_ATTEMPT',
  DEVTOOLS_ATTEMPT = 'DEVTOOLS_ATTEMPT',
  RIGHT_CLICK = 'RIGHT_CLICK',
  FULLSCREEN_EXIT = 'FULLSCREEN_EXIT',
  IDLE_DETECTED = 'IDLE_DETECTED',
  PRINT_SCREEN = 'PRINT_SCREEN'
}

export interface ViolationEvent {
  id: string;
  type: ViolationType;
  timestamp: number;
  details: string;
  severity: 'low' | 'medium' | 'high';
  riskScore: number;
}

export interface StudentSession {
  id: string;
  name: string;
  startTime: number;
  lastActive: number;
  score: number;
  status: 'Excellent' | 'Good' | 'Fair' | 'Poor' | 'Suspicious';
  violations: ViolationEvent[];
  isOnline: boolean;
  focusScore: number;
  idleTime: number; // in seconds
  timeline: { timestamp: number; score: number }[];
}

export interface CredibilityReport {
  score: number;
  status: 'Excellent' | 'Good' | 'Fair' | 'Poor' | 'Suspicious';
  totalViolations: number;
  summary: string;
  events: ViolationEvent[];
  focusScore: number;
  duration: number;
}

export interface SavedReport extends CredibilityReport {
  id: string;
  studentName: string;
  examTitle: string;
  generatedAt: number;
}

export interface ExamConfig {
  id: string;
  title: string;
  durationMinutes: number;
  strictness: 'Standard' | 'Strict' | 'Extreme';
}
