# ER Diagram

ที่มา: `apps/api/prisma/schema.prisma` (วางโค้ดด้านล่างใน https://dbdiagram.io เพื่อดูภาพ)

```dbml
Table User { id uuid [pk] email varchar [unique] passwordHash varchar firstName varchar lastName varchar studentId varchar [unique] role Role createdAt timestamp }
Table RefreshToken { id uuid [pk] userId uuid [ref: > User.id] tokenHash varchar expiresAt timestamp }

Table Class { id uuid [pk] name varchar courseCode varchar semester varchar academicYear varchar joinCode varchar [unique] requireApproval bool ownerId uuid [ref: > User.id] createdAt timestamp }
Table ClassMember { id uuid [pk] classId uuid [ref: > Class.id] userId uuid [ref: > User.id] status MemberStatus joinedAt timestamp indexes { (classId, userId) [unique] } }

Table StoredFile { id uuid [pk] key varchar [unique] originalName varchar mimeType varchar size int uploadedById uuid [ref: > User.id] createdAt timestamp }

Table Assignment { id uuid [pk] classId uuid [ref: > Class.id] type AssignmentType title varchar description text attachmentIds "uuid[]" maxScore float dueAt timestamp allowLate bool latePenaltyPct float published bool }
Table Submission { id uuid [pk] assignmentId uuid [ref: > Assignment.id] studentId uuid [ref: > User.id] text text fileIds "uuid[]" status SubmissionStatus isLate bool submittedAt timestamp score float finalScore float feedback text gradedAt timestamp returnedAt timestamp indexes { (assignmentId, studentId) [unique] } }

Table CodeProblem { id uuid [pk] assignmentId uuid [ref: - Assignment.id] examQuestionId uuid [ref: - ExamQuestion.id] statement text languages "CodeLanguage[]" timeLimitSec float memoryLimitMb int }
Table TestCase { id uuid [pk] problemId uuid [ref: > CodeProblem.id] input text expectedOutput text isSample bool weight float order int }
Table CodeSubmission { id uuid [pk] problemId uuid [ref: > CodeProblem.id] studentId uuid [ref: > User.id] mode CodeRunMode language CodeLanguage sourceCode text status JudgeStatus score float passed int total int compileLog text teacherComment text createdAt timestamp finishedAt timestamp }
Table CodeTestResult { id uuid [pk] submissionId uuid [ref: > CodeSubmission.id] testCaseId uuid status JudgeStatus stdout text stderr text timeSec float memoryKb int }

Table Exam { id uuid [pk] classId uuid [ref: > Class.id] title varchar description text openAt timestamp closeAt timestamp durationMin int shuffleQuestions bool shuffleOptions bool antiCheat bool heartbeatSec int heartbeatGraceSec int showResult bool published bool }
Table ExamQuestion { id uuid [pk] examId uuid [ref: > Exam.id] type QuestionType order int prompt text points float acceptedAnswers "varchar[]" }
Table QuestionOption { id uuid [pk] questionId uuid [ref: > ExamQuestion.id] text varchar isCorrect bool order int }
Table ExamAttempt { id uuid [pk] examId uuid [ref: > Exam.id] studentId uuid [ref: > User.id] attemptNo int status AttemptStatus questionOrder "uuid[]" startedAt timestamp deadlineAt timestamp submittedAt timestamp autoScore float manualScore float totalScore float lastHeartbeat timestamp lockedAt timestamp indexes { (examId, studentId, attemptNo) [unique] } }
Table ExamAnswer { id uuid [pk] attemptId uuid [ref: > ExamAttempt.id] questionId uuid [ref: > ExamQuestion.id] optionId uuid text text codeSubmissionId uuid isCorrect bool score float feedback text indexes { (attemptId, questionId) [unique] } }
Table ExamViolation { id uuid [pk] attemptId uuid [ref: > ExamAttempt.id] type ViolationType occurredAt timestamp returnedAt timestamp durationSec int decision TeacherDecision decidedAt timestamp decidedById uuid note text }

Table Video { id uuid [pk] classId uuid [ref: > Class.id] title varchar description text fileId uuid durationSec float forceComplete bool resumePolicy VideoResumePolicy order int }
Table VideoProgress { id uuid [pk] videoId uuid [ref: > Video.id] studentId uuid [ref: > User.id] lastPosition float maxPosition float watchedPct float completed bool completedAt timestamp updatedAt timestamp indexes { (videoId, studentId) [unique] } }

Table Notification { id uuid [pk] userId uuid [ref: > User.id] type varchar title varchar body text data json readAt timestamp createdAt timestamp }

Enum Role { TEACHER STUDENT }
Enum MemberStatus { PENDING ACTIVE REMOVED }
Enum AssignmentType { FILE CODE }
Enum SubmissionStatus { NOT_SUBMITTED SUBMITTED LATE GRADED RETURNED }
Enum QuestionType { MULTIPLE_CHOICE TRUE_FALSE FILL_BLANK ESSAY CODE }
Enum AttemptStatus { IN_PROGRESS LOCKED SUBMITTED CLOSED GRADED }
Enum ViolationType { TAB_HIDDEN WINDOW_BLUR HEARTBEAT_LOST }
Enum TeacherDecision { RESUME RESTART CLOSE }
Enum CodeLanguage { PYTHON C CPP JAVA JAVASCRIPT }
Enum JudgeStatus { QUEUED RUNNING ACCEPTED WRONG_ANSWER TIME_LIMIT MEMORY_LIMIT RUNTIME_ERROR COMPILE_ERROR INTERNAL_ERROR }
Enum CodeRunMode { RUN SUBMIT }
Enum VideoResumePolicy { RESUME RESTART_ON_EXIT }
```

## ความสัมพันธ์หลัก
User(อาจารย์) 1—n Class 1—n ClassMember n—1 User(นิสิต)
Class 1—n Assignment 1—n Submission · Assignment 1—1 CodeProblem 1—n TestCase · CodeProblem 1—n CodeSubmission 1—n CodeTestResult
Class 1—n Exam 1—n ExamQuestion 1—n QuestionOption · Exam 1—n ExamAttempt 1—n ExamAnswer / ExamViolation · ExamQuestion 1—1 CodeProblem
Class 1—n Video 1—n VideoProgress
