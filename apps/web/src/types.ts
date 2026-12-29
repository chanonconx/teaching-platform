export type Role = 'ADMIN' | 'TEACHER' | 'STUDENT';
export type MemberStatus = 'PENDING' | 'ACTIVE' | 'REMOVED';
export type AssignmentType = 'FILE' | 'CODE';
export type SubmissionStatus = 'NOT_SUBMITTED' | 'SUBMITTED' | 'LATE' | 'GRADED' | 'RETURNED';
export type QuestionType = 'MULTIPLE_CHOICE' | 'TRUE_FALSE' | 'FILL_BLANK' | 'ESSAY' | 'CODE';
export type AttemptStatus = 'IN_PROGRESS' | 'LOCKED' | 'SUBMITTED' | 'CLOSED' | 'GRADED';
export type ViolationType = 'TAB_HIDDEN' | 'WINDOW_BLUR' | 'HEARTBEAT_LOST';
export type TeacherDecision = 'RESUME' | 'RESTART' | 'CLOSE';
export type CodeLanguage = 'PYTHON' | 'C' | 'CPP' | 'JAVA' | 'JAVASCRIPT';
export type JudgeStatus =
  | 'QUEUED'
  | 'RUNNING'
  | 'ACCEPTED'
  | 'WRONG_ANSWER'
  | 'TIME_LIMIT'
  | 'MEMORY_LIMIT'
  | 'RUNTIME_ERROR'
  | 'COMPILE_ERROR'
  | 'INTERNAL_ERROR';
export type VideoResumePolicy = 'RESUME' | 'RESTART_ON_EXIT';

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  studentId?: string | null;
  role: Role;
  isActive?: boolean;
}

export interface TeacherAccount extends User {
  isActive: boolean;
  createdAt: string;
  _count?: { ownedClasses: number };
}

export interface ClassItem {
  id: string;
  name: string;
  courseCode: string;
  semester: string;
  academicYear: string;
  joinCode?: string;
  requireApproval: boolean;
  ownerId: string;
  owner?: Pick<User, 'id' | 'firstName' | 'lastName' | 'email'>;
  memberStatus?: MemberStatus;
  createdAt: string;
  _count?: { members: number; assignments?: number; exams?: number; videos?: number };
}

export interface ClassMember {
  id: string;
  status: MemberStatus;
  joinedAt: string;
  user: User;
}

export interface StoredFile {
  id: string;
  originalName: string;
  mimeType: string;
  size: number;
  createdAt?: string;
}

export interface Assignment {
  id: string;
  classId: string;
  type: AssignmentType;
  title: string;
  description: string;
  attachmentIds: string[];
  attachments?: StoredFile[];
  maxScore: number;
  dueAt: string | null;
  allowLate: boolean;
  latePenaltyPct: number;
  published: boolean;
  createdAt: string;
  mySubmission?: Submission | null;
  codeProblem?: CodeProblem | null;
  _count?: { submissions: number };
}

export interface Submission {
  id: string;
  assignmentId: string;
  studentId: string;
  text: string;
  fileIds: string[];
  files?: StoredFile[];
  status: SubmissionStatus;
  isLate: boolean;
  submittedAt: string;
  score: number | null;
  finalScore: number | null;
  feedback: string | null;
  gradedAt: string | null;
  returnedAt: string | null;
  student?: User;
}

export interface TestCase {
  id?: string;
  input: string;
  expectedOutput: string;
  isSample: boolean;
  weight: number;
  order: number;
}

export interface CodeProblem {
  id: string;
  assignmentId?: string | null;
  examQuestionId?: string | null;
  statement: string;
  languages: CodeLanguage[];
  timeLimitSec: number;
  memoryLimitMb: number;
  testCases: TestCase[];
  maxScore?: number;
}

export interface CodeTestResult {
  id: string;
  testCaseId: string;
  status: JudgeStatus;
  stdout: string | null;
  stderr: string | null;
  timeSec: number | null;
  memoryKb: number | null;
}

export interface CodeSubmission {
  id: string;
  problemId: string;
  studentId: string;
  mode: 'RUN' | 'SUBMIT';
  language: CodeLanguage;
  sourceCode: string;
  status: JudgeStatus;
  score: number | null;
  passed: number;
  total: number;
  compileLog: string | null;
  teacherComment?: string | null;
  createdAt: string;
  finishedAt: string | null;
  results?: CodeTestResult[];
  student?: User;
}

export interface QuestionOption {
  id?: string;
  text: string;
  isCorrect?: boolean;
  order: number;
}

export interface ExamQuestion {
  id?: string;
  type: QuestionType;
  order: number;
  prompt: string;
  points: number;
  acceptedAnswers: string[];
  options: QuestionOption[];
  codeProblem?: Partial<CodeProblem> | null;
}

/** คำถามที่มาจาก attempt (มี id เสมอ) */
export type AttemptQuestion = ExamQuestion & { id: string; options: (QuestionOption & { id: string })[] };

export interface Exam {
  id: string;
  classId: string;
  title: string;
  description: string;
  openAt: string | null;
  closeAt: string | null;
  durationMin: number | null;
  shuffleQuestions: boolean;
  shuffleOptions: boolean;
  antiCheat: boolean;
  heartbeatSec: number;
  heartbeatGraceSec: number;
  showResult: boolean;
  published: boolean;
  questions?: ExamQuestion[];
  myAttempt?: ExamAttempt | null;
  _count?: { questions: number; attempts: number };
  totalPoints?: number;
}

export interface ExamAnswer {
  id?: string;
  questionId: string;
  optionId: string | null;
  text: string | null;
  codeSubmissionId: string | null;
  isCorrect: boolean | null;
  score: number | null;
  feedback: string | null;
}

export interface ExamViolation {
  id: string;
  type: ViolationType;
  occurredAt: string;
  returnedAt: string | null;
  durationSec: number | null;
  decision: TeacherDecision | null;
  decidedAt: string | null;
  note: string | null;
}

export interface ExamAttempt {
  id: string;
  examId: string;
  studentId: string;
  attemptNo: number;
  status: AttemptStatus;
  questionOrder: string[];
  startedAt: string;
  deadlineAt: string | null;
  submittedAt: string | null;
  autoScore: number | null;
  manualScore: number | null;
  totalScore: number | null;
  lastHeartbeat: string | null;
  lockedAt: string | null;
  answers?: ExamAnswer[];
  violations?: ExamViolation[];
  student?: User;
  exam?: Exam;
  questions?: AttemptQuestion[];
  totalPoints?: number;
  remainingSec?: number | null;
  violationCount?: number;
}

export interface Video {
  id: string;
  classId: string;
  title: string;
  description: string;
  fileId?: string | null;
  youtubeUrl?: string | null;
  durationSec: number | null;
  forceComplete: boolean;
  resumePolicy: VideoResumePolicy;
  order: number;
  createdAt: string;
  myProgress?: VideoProgress | null;
  stats?: { viewers: number; completed: number; avgPct: number };
}

export interface VideoProgress {
  id?: string;
  videoId: string;
  studentId: string;
  lastPosition: number;
  maxPosition: number;
  watchedPct: number;
  completed: boolean;
  completedAt: string | null;
  updatedAt?: string;
  student?: User;
}

export interface Notification {
  id: string;
  type: string;
  title: string;
  body: string;
  data?: any;
  readAt: string | null;
  createdAt: string;
}
