import { api } from 'boot/axios';
import type {
  Assignment,
  ClassItem,
  ClassMember,
  CodeProblem,
  CodeSubmission,
  Exam,
  ExamAttempt,
  ExamQuestion,
  Notification,
  StoredFile,
  Submission,
  TeacherAccount,
  TestCase,
  User,
  Video,
  VideoProgress,
} from 'src/types';

const d = <T>(p: Promise<{ data: T }>) => p.then((r) => r.data);

export const classesApi = {
  list: () => d<ClassItem[]>(api.get('/classes')),
  get: (id: string) => d<ClassItem>(api.get(`/classes/${id}`)),
  create: (body: Partial<ClassItem>) => d<ClassItem>(api.post('/classes', body)),
  update: (id: string, body: Partial<ClassItem>) => d<ClassItem>(api.patch(`/classes/${id}`, body)),
  remove: (id: string) => d(api.delete(`/classes/${id}`)),
  resetCode: (id: string) => d<ClassItem>(api.post(`/classes/${id}/reset-code`)),
  qr: (id: string) => d<{ joinUrl: string; dataUrl: string; joinCode: string }>(api.get(`/classes/${id}/qr`)),
  members: (id: string) => d<ClassMember[]>(api.get(`/classes/${id}/members`)),
    addMember: (
      id: string,
      body: {
      email?: string | undefined;
      studentId?: string | undefined;
      firstName?: string | undefined;
      lastName?: string | undefined;
    },
    ) =>
d<{ member: ClassMember; created: boolean }>(api.post(`/classes/${id}/members`, body)),
  importMembers: (id: string, file: File) => {
    const fd = new FormData();
    fd.append('file', file);
    return d<{ created: number; added: number; skipped: { row: number; reason: string }[] }>(
      api.post(`/classes/${id}/members/import`, fd),
    );
  },
  downloadTemplate: (format: 'xlsx' | 'csv' = 'xlsx') =>
    api.get(`/classes/import-template?format=${format}`, { responseType: 'blob' }),
  removeMember: (id: string, userId: string) => d(api.delete(`/classes/${id}/members/${userId}`)),
      approveMember: (id: string, userId: string) => d<ClassMember>(api.patch(`/classes/${id}/members/${userId}/approve`)),
        joinInfo: (classId: string) => d<ClassItem>(api.get(`/classes/join/${classId}`)),
          join: (classId: string, code: string) =>
            d<{ status: 'ACTIVE' | 'PENDING'; class: { id: string; name: string } }>(api.post('/classes/join', { classId, code })),
            me: (id: string) => d<any>(api.get(`/classes/${id}/me`)),
};

export const filesApi = {
  upload: (file: File, onProgress?: (pct: number) => void) => {
    const fd = new FormData();
    fd.append('file', file);
    return d<StoredFile>(
      api.post('/files', fd, {
        timeout: 0,
        onUploadProgress: (e) => onProgress?.(e.total ? Math.round((e.loaded / e.total) * 100) : 0),
      }),
    );
  },
  url: (id: string) => d<{ url: string; file: StoredFile }>(api.get(`/files/${id}/url`)),
};

export const assignmentsApi = {
  list: (classId: string) => d<Assignment[]>(api.get(`/classes/${classId}/assignments`)),
  get: (id: string) => d<Assignment>(api.get(`/assignments/${id}`)),
  create: (classId: string, body: Partial<Assignment>) => d<Assignment>(api.post(`/classes/${classId}/assignments`, body)),
  update: (id: string, body: Partial<Assignment>) => d<Assignment>(api.patch(`/assignments/${id}`, body)),
  remove: (id: string) => d(api.delete(`/assignments/${id}`)),
  submit: (id: string, body: { text: string; fileIds: string[] }) => d<Submission>(api.put(`/assignments/${id}/submission`, body)),
  mySubmission: (id: string) => d<Submission | null>(api.get(`/assignments/${id}/submission`)),
  submissions: (id: string) => d<SubmissionRow[]>(api.get(`/assignments/${id}/submissions`)),
  grade: (submissionId: string, body: { score: number; feedback?: string }) =>
    d<Submission>(api.patch(`/submissions/${submissionId}/grade`, body)),
  returnSubmission: (submissionId: string, feedback?: string) =>
    d<Submission>(api.post(`/submissions/${submissionId}/return`, { feedback })),
  byStudent: (classId: string, studentId: string) =>
    d<StudentAssignmentRow[]>(api.get(`/classes/${classId}/students/${studentId}/submissions`)),
};
export type SubmissionCell = Partial<Submission> & { status: Submission['status'] };
export interface SubmissionRow {
  student: User;
  submission: SubmissionCell;
}
export interface StudentAssignmentRow {
  assignment: Assignment;
  submission: SubmissionCell;
}

export const codeApi = {
  upsertProblem: (assignmentId: string, body: Partial<CodeProblem> & { testCases: TestCase[] }) =>
    d<CodeProblem>(api.put(`/assignments/${assignmentId}/code-problem`, body)),
  get: (problemId: string) => d<CodeProblem>(api.get(`/code-problems/${problemId}`)),
  run: (problemId: string, body: { language: string; sourceCode: string }) =>
    d<CodeSubmission>(api.post(`/code-problems/${problemId}/run`, body)),
  submit: (problemId: string, body: { language: string; sourceCode: string }) =>
    d<CodeSubmission>(api.post(`/code-problems/${problemId}/submit`, body)),
  submission: (id: string) => d<CodeSubmission>(api.get(`/code-submissions/${id}`)),
  submissions: (problemId: string, studentId?: string) =>
    d<CodeSubmission[]>(api.get(`/code-problems/${problemId}/submissions`, { params: { studentId } })),
  mySubmissions: (problemId: string) => d<CodeSubmission[]>(api.get(`/code-problems/${problemId}/my-submissions`)),
  score: (id: string, body: { score: number; teacherComment?: string }) => d<CodeSubmission>(api.patch(`/code-submissions/${id}/score`, body)),
};

export const examsApi = {
  list: (classId: string) => d<Exam[]>(api.get(`/classes/${classId}/exams`)),
  get: (id: string) => d<Exam>(api.get(`/exams/${id}`)),
  create: (classId: string, body: Partial<Exam>) => d<Exam>(api.post(`/classes/${classId}/exams`, body)),
  update: (id: string, body: Partial<Exam>) => d<Exam>(api.patch(`/exams/${id}`, body)),
  remove: (id: string) => d(api.delete(`/exams/${id}`)),
  setQuestions: (id: string, questions: ExamQuestion[]) => d<ExamQuestion[]>(api.put(`/exams/${id}/questions`, { questions })),
  start: (id: string) => d<ExamAttempt>(api.post(`/exams/${id}/attempts`)),
  attempts: (id: string) => d<{ exam: any; rows: any[] }>(api.get(`/exams/${id}/attempts`)),
  attempt: (attemptId: string) => d<ExamAttempt>(api.get(`/attempts/${attemptId}`)),
  answer: (attemptId: string, questionId: string, body: { optionId?: string | null; text?: string | null }) =>
    d<ExamAnswerLike>(api.put(`/attempts/${attemptId}/answers/${questionId}`, body)),
  submit: (attemptId: string) => d<ExamAttempt>(api.post(`/attempts/${attemptId}/submit`)),
  violation: (attemptId: string, type: string) => d(api.post(`/attempts/${attemptId}/violations`, { type })),
  returned: (attemptId: string) => d(api.post(`/attempts/${attemptId}/returned`)),
  heartbeat: (attemptId: string) => d(api.post(`/attempts/${attemptId}/heartbeat`)),
  violations: (attemptId: string) => d<any[]>(api.get(`/attempts/${attemptId}/violations`)),
  decision: (attemptId: string, decision: string, note?: string) =>
    d<{ attempt: ExamAttempt; newAttemptId?: string }>(api.post(`/attempts/${attemptId}/decision`, { decision, note })),
  gradeAnswer: (attemptId: string, questionId: string, body: { score: number; feedback?: string }) =>
    d(api.patch(`/attempts/${attemptId}/answers/${questionId}/grade`, body)),
};
type ExamAnswerLike = { questionId: string; optionId: string | null; text: string | null };

export const videosApi = {
  list: (classId: string) => d<Video[]>(api.get(`/classes/${classId}/videos`)),
  create: (classId: string, body: Partial<Video>) => d<Video>(api.post(`/classes/${classId}/videos`, body)),
  update: (id: string, body: Partial<Video>) => d<Video>(api.patch(`/videos/${id}`, body)),
  remove: (id: string) => d(api.delete(`/videos/${id}`)),
  streamUrl: (id: string) => d<{ url: string; video: Video }>(api.get(`/videos/${id}/stream-url`)),
  progress: (id: string) => d<VideoProgress | null>(api.get(`/videos/${id}/progress`)),
  saveProgress: (id: string, body: { position: number; duration: number }) =>
    d<VideoProgress>(api.put(`/videos/${id}/progress`, body)),
  exit: (id: string) => d<VideoProgress>(api.post(`/videos/${id}/progress/exit`)),
  allProgress: (id: string) =>
    d<{ video: Video; rows: { student: User; progress: VideoProgress | null }[] }>(api.get(`/videos/${id}/progress/all`)),
};

export const dashboardApi = {
  overview: (classId: string) => d<any>(api.get(`/classes/${classId}/dashboard`)),
  student: (classId: string, studentId: string) => d<any>(api.get(`/classes/${classId}/dashboard/students/${studentId}`)),
  exportUrl: (classId: string) => `/api/classes/${classId}/dashboard/export`,
  exportBlob: (classId: string) => api.get(`/classes/${classId}/dashboard/export`, { responseType: 'blob' }),
};

export const notificationsApi = {
  list: (unread = false) => d<Notification[]>(api.get('/notifications', { params: unread ? { unread: 'true' } : {} })),
  read: (id: string) => d(api.patch(`/notifications/${id}/read`)),
  readAll: () => d(api.patch('/notifications/read-all')),
};

export const adminApi = {
  listTeachers: () => d<TeacherAccount[]>(api.get('/admin/teachers')),
  createTeacher: (body: { email: string; password: string; firstName: string; lastName: string }) =>
    d<TeacherAccount>(api.post('/admin/teachers', body)),
  setTeacherStatus: (id: string, isActive: boolean) =>
    d<TeacherAccount>(api.patch(`/admin/teachers/${id}/status`, { isActive })),
  resetTeacherPassword: (id: string, password: string) =>
    d<{ ok: boolean }>(api.patch(`/admin/teachers/${id}/password`, { password })),
};
