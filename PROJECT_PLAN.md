# แผนพัฒนาโครงงาน: ระบบสื่อการสอนและจัดการชั้นเรียนออนไลน์

> เอกสารนี้เขียนสำหรับ AI agent (หรือนักพัฒนา) ที่จะรับช่วงพัฒนาต่อ
> อ้างอิงความต้องการจาก `เอกสารเสนอโครงงาน_ระบบสื่อการสอน.md` ในโฟลเดอร์เดียวกัน
> ถ้าแผนนี้ขัดกับเอกสารเสนอโครงงาน ให้ยึดเอกสารเสนอโครงงานเป็นหลัก แล้วบันทึกความต่างไว้ใน `PROGRESS.md`

---

## 0. กติกาสำหรับ AI ที่ทำงานต่อ

1. **อ่านก่อนเริ่ม:** อ่านเอกสารเสนอโครงงาน, ไฟล์นี้ทั้งหมด และ `PROGRESS.md` (ถ้ามี) ก่อนแตะโค้ด
2. **ทำทีละ Milestone ตามลำดับ** (M0 → M6) อย่าข้ามไปทำฟีเจอร์ปลายทางก่อนฐานเสร็จ
3. **ทุกครั้งที่จบงาน** ให้อัปเดต `PROGRESS.md` (เทมเพลตอยู่ท้ายไฟล์นี้) ระบุว่าทำอะไรเสร็จ ค้างอะไร ตัดสินใจอะไรไป
4. **Schema เปลี่ยนต้องมี migration:** ห้ามแก้ `schema.prisma` โดยไม่รัน `prisma migrate dev --name <ชื่อ>`
5. **ทุก endpoint ต้องมี:** DTO + `class-validator`, Guard ตรวจ role, Swagger decorator, และ test อย่างน้อย 1 กรณีสำหรับ logic ที่สำคัญ (คำนวณคะแนน ตรวจข้อสอบ ล็อกการสอบ)
6. **ห้ามเปลี่ยน Tech Stack** ที่ระบุในข้อ 2 โดยไม่มีเหตุผลเขียนไว้ใน `PROGRESS.md` ส่วน "Decisions"
7. **ภาษา:** โค้ด/ชื่อตัวแปร/commit เป็นภาษาอังกฤษ ข้อความ UI เป็นภาษาไทย
8. **Commit เล็ก ๆ บ่อย ๆ** รูปแบบ `feat(api): ...`, `feat(web): ...`, `fix: ...`, `chore: ...`, `test: ...`
9. เมื่อเจอสิ่งที่เอกสารไม่ได้ระบุ ให้เลือกตามหัวข้อ 11 (Decisions ที่ตัดสินไว้แล้ว) ถ้าไม่มี ให้เลือกทางที่ง่ายที่สุดที่ยังตรงวัตถุประสงค์ แล้วจดไว้

---

## 1. สรุปสิ่งที่ต้องสร้าง

เว็บแอปสำหรับ **อาจารย์** และ **นิสิต** ประกอบด้วย 8 กลุ่มฟีเจอร์:

| # | ฟีเจอร์ | Milestone |
| --- | --- | --- |
| F1 | จัดการชั้นเรียน (สร้าง, รหัส 6 ตัว, QR, เพิ่ม/ลบนิสิต, import CSV/Excel, รีเซ็ตรหัส) | M1 |
| F2 | เข้าชั้นเรียนด้วย QR + รหัส (+ โหมดรออนุมัติ) | M1 |
| F3 | สั่งงาน / ส่งงาน (ไฟล์+ข้อความ, กำหนดส่ง, ส่งช้า, หักคะแนน, 4 สถานะ) | M2 |
| F4 | ตรวจงาน (ให้คะแนน, feedback, ส่งคืนให้แก้) | M2 |
| F5 | Dashboard (ตาราง นิสิต×งาน, ค่าเฉลี่ย, กราฟ, อัตราส่ง, รายบุคคล, export Excel) | M2 |
| F8 | ส่งโค้ด + ตรวจอัตโนมัติด้วย Judge0 + BullMQ (ใช้ได้ทั้งงานและข้อสอบ) | M3 |
| F6 | ข้อสอบ 4 แบบ, ตั้งเวลา, สลับข้อ, ตรวจอัตโนมัติ, **ระบบป้องกันออกจากหน้าสอบ** (Visibility API + blur + heartbeat, ล็อก, แจ้งอาจารย์ realtime, อาจารย์เลือก 3 ทาง, log) | M4 |
| F7 | คลิปการสอน + บันทึกตำแหน่งทุก 10 วิ + ตั้งค่า 3 แบบต่อคลิป | M5 |

---

## 2. Tech Stack (ล็อกไว้ ห้ามเปลี่ยน)

| ส่วน | เทคโนโลยี | เวอร์ชันแนะนำ |
| --- | --- | --- |
| Frontend | Quasar Framework v2 (Vue 3 + TypeScript + Vite) | quasar ^2.16, @quasar/app-vite ^2 |
| State | Pinia | ^2 |
| HTTP client | axios | ^1 |
| Backend | NestJS | ^11 |
| ORM | Prisma | ^6 |
| DB | PostgreSQL | 16 |
| Realtime | Socket.IO ผ่าน `@nestjs/websockets` + `@nestjs/platform-socket.io` | ^11 |
| Auth | `@nestjs/jwt` + `@nestjs/passport` + `passport-jwt` + `bcrypt` | |
| Validation | `class-validator` + `class-transformer` | |
| File storage | MinIO (S3 API) ผ่าน `@aws-sdk/client-s3` + `@aws-sdk/s3-request-presigner` | |
| Queue | BullMQ + Redis 7 (`@nestjs/bullmq`) | |
| Code runner | Judge0 CE (self-host Docker) | judge0/judge0:1.13.1 |
| Code editor | Monaco (`monaco-editor` + `@monaco-editor/loader` หรือ `vite-plugin-monaco-editor`) | |
| Video | Video.js | ^8 |
| Charts | ECharts (`echarts` + `vue-echarts`) | |
| QR | `qrcode` (npm) สร้างฝั่ง backend เป็น data URL | |
| Excel | `exceljs` (export), `papaparse` + `exceljs` (import CSV/XLSX) | |
| API docs | `@nestjs/swagger` ที่ `/api/docs` | |
| Test | Jest (api), Vitest (web) | |

---

## 3. โครงสร้าง Repository

สร้างเป็น monorepo แบบง่าย (ไม่ต้องใช้ Nx/Turbo) ใช้ **pnpm workspaces**

```
teaching-platform/
├── README.md
├── PROJECT_PLAN.md          ← ไฟล์นี้ (คัดลอกเข้าไป)
├── PROGRESS.md              ← AI อัปเดตทุกครั้งที่ทำงาน
├── docker-compose.yml       ← postgres, redis, minio, judge0
├── pnpm-workspace.yaml
├── package.json             ← scripts รวม: dev, build, test, lint
├── .env.example
├── apps/
│   ├── api/                 ← NestJS
│   │   ├── prisma/
│   │   │   ├── schema.prisma
│   │   │   ├── migrations/
│   │   │   └── seed.ts
│   │   ├── src/
│   │   │   ├── main.ts
│   │   │   ├── app.module.ts
│   │   │   ├── common/        ← guards, decorators, filters, pipes, utils
│   │   │   ├── prisma/        ← PrismaModule, PrismaService
│   │   │   ├── auth/
│   │   │   ├── users/
│   │   │   ├── classes/       ← ชั้นเรียน + สมาชิก + QR + import
│   │   │   ├── assignments/   ← งาน + การส่ง + ตรวจ
│   │   │   ├── code/          ← โจทย์โค้ด, test case, judge queue
│   │   │   ├── exams/         ← ข้อสอบ, attempt, anti-cheat
│   │   │   ├── videos/        ← คลิป + progress
│   │   │   ├── dashboard/     ← สรุปผล + export excel
│   │   │   ├── storage/       ← MinIO service
│   │   │   ├── realtime/      ← Socket.IO gateway + ws auth
│   │   │   └── notifications/
│   │   └── test/
│   └── web/                 ← Quasar
│       ├── quasar.config.ts
│       └── src/
│           ├── boot/          ← axios, pinia, socket, monaco
│           ├── router/
│           ├── stores/
│           ├── layouts/
│           ├── pages/
│           │   ├── auth/
│           │   ├── teacher/
│           │   └── student/
│           ├── components/
│           ├── composables/   ← useExamGuard, useVideoTracker, useSocket
│           ├── api/           ← ฟังก์ชันเรียก API แยกตาม module
│           └── types/         ← shared TS types (คัดลอกจาก api DTO)
└── docs/
    ├── er-diagram.md
    └── api.md
```

---

## 4. Infrastructure (docker-compose.yml)

```yaml
services:
  postgres:
    image: postgres:16-alpine
    environment:
      POSTGRES_USER: app
      POSTGRES_PASSWORD: app
      POSTGRES_DB: teaching
    ports: ["5432:5432"]
    volumes: [pgdata:/var/lib/postgresql/data]

  redis:
    image: redis:7-alpine
    ports: ["6379:6379"]

  minio:
    image: minio/minio
    command: server /data --console-address ":9001"
    environment:
      MINIO_ROOT_USER: minioadmin
      MINIO_ROOT_PASSWORD: minioadmin
    ports: ["9000:9000", "9001:9001"]
    volumes: [miniodata:/data]

  # Judge0 ต้องมี db + redis ของตัวเอง (แยกจากของแอป)
  judge0:
    image: judge0/judge0:1.13.1
    ports: ["2358:2358"]
    privileged: true
    environment:
      REDIS_HOST: judge0-redis
      POSTGRES_HOST: judge0-db
      POSTGRES_DB: judge0
      POSTGRES_USER: judge0
      POSTGRES_PASSWORD: judge0
    depends_on: [judge0-db, judge0-redis]
  judge0-workers:
    image: judge0/judge0:1.13.1
    command: ["./scripts/workers"]
    privileged: true
    environment:
      REDIS_HOST: judge0-redis
      POSTGRES_HOST: judge0-db
      POSTGRES_DB: judge0
      POSTGRES_USER: judge0
      POSTGRES_PASSWORD: judge0
    depends_on: [judge0-db, judge0-redis]
  judge0-db:
    image: postgres:16-alpine
    environment:
      POSTGRES_USER: judge0
      POSTGRES_PASSWORD: judge0
      POSTGRES_DB: judge0
  judge0-redis:
    image: redis:7-alpine

volumes:
  pgdata:
  miniodata:
```

หมายเหตุ: Judge0 บน Docker Desktop (Windows/Mac) ต้องเปิด cgroup v1 หรือใช้ตามคู่มือ Judge0 ถ้ารันไม่ได้ในเครื่อง dev ให้ทำ `JUDGE0_MOCK=true` ที่ api เพื่อให้ worker คืนผลจำลอง และจดไว้ใน PROGRESS.md

### `.env.example` (apps/api)

```
DATABASE_URL=postgresql://app:app@localhost:5432/teaching
JWT_ACCESS_SECRET=change-me
JWT_ACCESS_TTL=15m
JWT_REFRESH_SECRET=change-me-too
JWT_REFRESH_TTL=7d
REDIS_HOST=localhost
REDIS_PORT=6379
S3_ENDPOINT=http://localhost:9000
S3_ACCESS_KEY=minioadmin
S3_SECRET_KEY=minioadmin
S3_BUCKET=teaching
S3_REGION=us-east-1
JUDGE0_URL=http://localhost:2358
JUDGE0_MOCK=false
WEB_URL=http://localhost:9000   # ที่อยู่ frontend ใช้สร้างลิงก์ใน QR
PORT=3000
MAX_UPLOAD_MB=500
```

---

## 5. Data Model (Prisma schema)

ใช้ schema นี้เป็นจุดเริ่ม สามารถเพิ่ม field ได้ แต่ห้ามลบ/เปลี่ยนชื่อโดยไม่จด

```prisma
generator client { provider = "prisma-client-js" }
datasource db { provider = "postgresql"; url = env("DATABASE_URL") }

enum Role { TEACHER STUDENT }
enum MemberStatus { PENDING ACTIVE REMOVED }

enum AssignmentType { FILE CODE }          // FILE = ส่งไฟล์/ข้อความ, CODE = โจทย์เขียนโปรแกรม
enum SubmissionStatus { NOT_SUBMITTED SUBMITTED LATE GRADED RETURNED }

enum QuestionType { MULTIPLE_CHOICE TRUE_FALSE FILL_BLANK ESSAY CODE }
enum AttemptStatus { IN_PROGRESS LOCKED SUBMITTED CLOSED GRADED }
enum ViolationType { TAB_HIDDEN WINDOW_BLUR HEARTBEAT_LOST }
enum TeacherDecision { RESUME RESTART CLOSE }

enum CodeLanguage { PYTHON C CPP JAVA JAVASCRIPT }
enum JudgeStatus { QUEUED RUNNING ACCEPTED WRONG_ANSWER TIME_LIMIT MEMORY_LIMIT RUNTIME_ERROR COMPILE_ERROR INTERNAL_ERROR }
enum CodeRunMode { RUN SUBMIT }            // RUN = เทสเฉพาะตัวอย่าง, SUBMIT = เทสทั้งหมด

enum VideoResumePolicy { RESUME RESTART_ON_EXIT }

model User {
  id           String   @id @default(uuid())
  email        String   @unique
  passwordHash String
  firstName    String
  lastName     String
  studentId    String?  @unique          // รหัสนิสิต (เฉพาะ STUDENT)
  role         Role
  createdAt    DateTime @default(now())
  updatedAt    DateTime @updatedAt

  ownedClasses   Class[]        @relation("ClassOwner")
  memberships    ClassMember[]
  submissions    Submission[]
  codeSubs       CodeSubmission[]
  attempts       ExamAttempt[]
  videoProgress  VideoProgress[]
  notifications  Notification[]
  refreshTokens  RefreshToken[]
}

model RefreshToken {
  id        String   @id @default(uuid())
  userId    String
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  tokenHash String
  expiresAt DateTime
  createdAt DateTime @default(now())
}

model Class {
  id              String   @id @default(uuid())
  name            String                      // ชื่อวิชา
  courseCode      String                      // รหัสวิชา
  semester        String                      // เช่น "1"
  academicYear    String                      // เช่น "2568"
  joinCode        String   @unique            // 6 ตัวอักษร A-Z0-9 (ไม่รวม 0,O,1,I)
  requireApproval Boolean  @default(false)
  ownerId         String
  owner           User     @relation("ClassOwner", fields: [ownerId], references: [id])
  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt

  members     ClassMember[]
  assignments Assignment[]
  exams       Exam[]
  videos      Video[]
}

model ClassMember {
  id       String       @id @default(uuid())
  classId  String
  class    Class        @relation(fields: [classId], references: [id], onDelete: Cascade)
  userId   String
  user     User         @relation(fields: [userId], references: [id], onDelete: Cascade)
  status   MemberStatus @default(ACTIVE)
  joinedAt DateTime     @default(now())
  @@unique([classId, userId])
}

model StoredFile {
  id           String   @id @default(uuid())
  key          String   @unique     // path ใน bucket
  originalName String
  mimeType     String
  size         Int
  uploadedById String
  createdAt    DateTime @default(now())
}

model Assignment {
  id             String         @id @default(uuid())
  classId        String
  class          Class          @relation(fields: [classId], references: [id], onDelete: Cascade)
  type           AssignmentType @default(FILE)
  title          String
  description    String         @default("")
  attachmentIds  String[]       // StoredFile.id
  maxScore       Float          @default(10)
  dueAt          DateTime?
  allowLate      Boolean        @default(true)
  latePenaltyPct Float          @default(0)   // หักกี่ % ของคะแนนที่ได้ (0-100)
  published      Boolean        @default(true)
  createdAt      DateTime       @default(now())
  updatedAt      DateTime       @updatedAt

  submissions Submission[]
  codeProblem CodeProblem?   // ถ้า type = CODE
}

model Submission {
  id           String           @id @default(uuid())
  assignmentId String
  assignment   Assignment       @relation(fields: [assignmentId], references: [id], onDelete: Cascade)
  studentId    String
  student      User             @relation(fields: [studentId], references: [id], onDelete: Cascade)
  text         String           @default("")
  fileIds      String[]
  status       SubmissionStatus @default(SUBMITTED)
  isLate       Boolean          @default(false)
  submittedAt  DateTime         @default(now())
  score        Float?           // คะแนนดิบที่อาจารย์ให้
  finalScore   Float?           // หลังหักส่งช้า
  feedback     String?
  gradedAt     DateTime?
  returnedAt   DateTime?        // ส่งคืนให้แก้
  @@unique([assignmentId, studentId])
}

// ---------- Code judge ----------
model CodeProblem {
  id             String        @id @default(uuid())
  assignmentId   String?       @unique
  assignment     Assignment?   @relation(fields: [assignmentId], references: [id], onDelete: Cascade)
  examQuestionId String?       @unique
  examQuestion   ExamQuestion? @relation(fields: [examQuestionId], references: [id], onDelete: Cascade)
  statement      String                       // โจทย์ (markdown)
  languages      CodeLanguage[]
  timeLimitSec   Float         @default(2)
  memoryLimitMb  Int           @default(128)
  testCases      TestCase[]
  submissions    CodeSubmission[]
}

model TestCase {
  id             String      @id @default(uuid())
  problemId      String
  problem        CodeProblem @relation(fields: [problemId], references: [id], onDelete: Cascade)
  input          String
  expectedOutput String
  isSample       Boolean     @default(false)  // true = นิสิตเห็น
  weight         Float       @default(1)
  order          Int         @default(0)
}

model CodeSubmission {
  id         String       @id @default(uuid())
  problemId  String
  problem    CodeProblem  @relation(fields: [problemId], references: [id], onDelete: Cascade)
  studentId  String
  student    User         @relation(fields: [studentId], references: [id], onDelete: Cascade)
  mode       CodeRunMode
  language   CodeLanguage
  sourceCode String
  status     JudgeStatus  @default(QUEUED)
  score      Float?                        // 0..maxScore ตามน้ำหนัก test case ที่ผ่าน
  passed     Int          @default(0)
  total      Int          @default(0)
  compileLog String?
  createdAt  DateTime     @default(now())
  finishedAt DateTime?
  results    CodeTestResult[]
}

model CodeTestResult {
  id           String      @id @default(uuid())
  submissionId String
  submission   CodeSubmission @relation(fields: [submissionId], references: [id], onDelete: Cascade)
  testCaseId   String
  status       JudgeStatus
  stdout       String?     // เก็บเฉพาะ sample หรือ 2KB แรก
  stderr       String?
  timeSec      Float?
  memoryKb     Int?
}

// ---------- Exams ----------
model Exam {
  id              String   @id @default(uuid())
  classId         String
  class           Class    @relation(fields: [classId], references: [id], onDelete: Cascade)
  title           String
  description     String   @default("")
  openAt          DateTime?
  closeAt         DateTime?
  durationMin     Int?                       // null = ไม่จับเวลา
  shuffleQuestions Boolean @default(false)
  shuffleOptions  Boolean  @default(false)
  antiCheat       Boolean  @default(true)    // เปิดระบบป้องกันออกจากหน้าสอบ
  heartbeatSec    Int      @default(5)
  heartbeatGraceSec Int    @default(15)
  showResult      Boolean  @default(true)    // นิสิตเห็นคะแนนหลังส่ง
  published       Boolean  @default(false)
  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt

  questions ExamQuestion[]
  attempts  ExamAttempt[]
}

model ExamQuestion {
  id        String       @id @default(uuid())
  examId    String
  exam      Exam         @relation(fields: [examId], references: [id], onDelete: Cascade)
  type      QuestionType
  order     Int
  prompt    String                            // โจทย์ (markdown)
  points    Float        @default(1)
  // MULTIPLE_CHOICE / TRUE_FALSE
  options   QuestionOption[]
  // FILL_BLANK: คำตอบที่ยอมรับ (เทียบแบบ trim + case-insensitive)
  acceptedAnswers String[]
  codeProblem CodeProblem?
  answers   ExamAnswer[]
}

model QuestionOption {
  id         String       @id @default(uuid())
  questionId String
  question   ExamQuestion @relation(fields: [questionId], references: [id], onDelete: Cascade)
  text       String
  isCorrect  Boolean      @default(false)
  order      Int
}

model ExamAttempt {
  id            String        @id @default(uuid())
  examId        String
  exam          Exam          @relation(fields: [examId], references: [id], onDelete: Cascade)
  studentId     String
  student       User          @relation(fields: [studentId], references: [id], onDelete: Cascade)
  attemptNo     Int           @default(1)    // เพิ่มเมื่ออาจารย์สั่ง RESTART
  status        AttemptStatus @default(IN_PROGRESS)
  questionOrder String[]                     // ลำดับข้อที่สุ่มให้คนนี้
  startedAt     DateTime      @default(now())
  deadlineAt    DateTime?                    // startedAt + durationMin
  submittedAt   DateTime?
  autoScore     Float?        // ส่วนที่ตรวจอัตโนมัติ
  manualScore   Float?        // ส่วนอัตนัย/ปรับเอง
  totalScore    Float?
  lastHeartbeat DateTime?
  lockedAt      DateTime?
  answers       ExamAnswer[]
  violations    ExamViolation[]
  @@unique([examId, studentId, attemptNo])
}

model ExamAnswer {
  id          String       @id @default(uuid())
  attemptId   String
  attempt     ExamAttempt  @relation(fields: [attemptId], references: [id], onDelete: Cascade)
  questionId  String
  question    ExamQuestion @relation(fields: [questionId], references: [id], onDelete: Cascade)
  optionId    String?      // MC / TF
  text        String?      // FILL / ESSAY
  codeSubmissionId String? // CODE
  isCorrect   Boolean?
  score       Float?
  feedback    String?
  updatedAt   DateTime     @updatedAt
  @@unique([attemptId, questionId])
}

model ExamViolation {
  id          String         @id @default(uuid())
  attemptId   String
  attempt     ExamAttempt    @relation(fields: [attemptId], references: [id], onDelete: Cascade)
  type        ViolationType
  occurredAt  DateTime       @default(now())
  returnedAt  DateTime?      // กลับมาหน้าสอบเมื่อไร (null = ยังไม่กลับ)
  durationSec Int?           // returnedAt - occurredAt
  decision    TeacherDecision?
  decidedAt   DateTime?
  decidedById String?
  note        String?
}

// ---------- Videos ----------
model Video {
  id            String            @id @default(uuid())
  classId       String
  class         Class             @relation(fields: [classId], references: [id], onDelete: Cascade)
  title         String
  description   String            @default("")
  fileId        String            // StoredFile.id
  durationSec   Float?            // อัปเดตจาก client ครั้งแรกที่โหลด metadata
  forceComplete Boolean           @default(false)  // บังคับดูให้จบ (ห้ามกรอเกินที่เคยดู)
  resumePolicy  VideoResumePolicy @default(RESUME)
  order         Int               @default(0)
  createdAt     DateTime          @default(now())
  progress      VideoProgress[]
}

model VideoProgress {
  id           String   @id @default(uuid())
  videoId      String
  video        Video    @relation(fields: [videoId], references: [id], onDelete: Cascade)
  studentId    String
  student      User     @relation(fields: [studentId], references: [id], onDelete: Cascade)
  lastPosition Float    @default(0)   // ตำแหน่งล่าสุด (วินาที)
  maxPosition  Float    @default(0)   // ไกลสุดที่เคยดูถึง
  watchedPct   Float    @default(0)   // maxPosition / duration * 100
  completed    Boolean  @default(false)
  completedAt  DateTime?
  updatedAt    DateTime @updatedAt
  @@unique([videoId, studentId])
}

model Notification {
  id        String   @id @default(uuid())
  userId    String
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  type      String   // EXAM_VIOLATION | SUBMISSION_GRADED | CODE_RESULT | JOIN_REQUEST ...
  title     String
  body      String
  data      Json?
  readAt    DateTime?
  createdAt DateTime @default(now())
}
```

---

## 6. API Endpoints

ทุก route อยู่ใต้ `/api` ตอบกลับ JSON รูปแบบ:
- สำเร็จ: `{ data: ... }` หรือ list `{ data: [...], total, page, pageSize }`
- ผิดพลาด: `{ statusCode, message, error }` (NestJS default + global `HttpExceptionFilter`)

Guard: `JwtAuthGuard` ทุก route ยกเว้น auth, `RolesGuard` + `@Roles('TEACHER')`, และ `ClassAccessGuard` ตรวจว่าเป็นเจ้าของหรือสมาชิก ACTIVE ของ class

### 6.1 Auth
| Method | Path | ใคร | หมายเหตุ |
| --- | --- | --- | --- |
| POST | /auth/register | public | body: email, password, firstName, lastName, role, studentId? |
| POST | /auth/login | public | คืน accessToken, refreshToken, user |
| POST | /auth/refresh | public | rotate refresh token |
| POST | /auth/logout | auth | ลบ refresh token |
| GET | /auth/me | auth | |

### 6.2 Classes
| Method | Path | ใคร |
| --- | --- | --- |
| POST | /classes | TEACHER |
| GET | /classes | auth (อาจารย์ได้ของตัวเอง, นิสิตได้ที่เป็นสมาชิก) |
| GET | /classes/:id | member |
| PATCH | /classes/:id | owner |
| DELETE | /classes/:id | owner |
| POST | /classes/:id/reset-code | owner → สุ่ม joinCode ใหม่ |
| GET | /classes/:id/qr | owner → `{ dataUrl, joinUrl }` (joinUrl = `${WEB_URL}/join/${classId}`) |
| GET | /classes/:id/members | owner |
| POST | /classes/:id/members | owner → body `{ email }` หรือ `{ studentId }` เพิ่มทีละคน (ถ้ายังไม่มี user ให้สร้าง user นิสิตพร้อม password ชั่วคราว = studentId) |
| POST | /classes/:id/members/import | owner → multipart CSV/XLSX คอลัมน์ `studentId,firstName,lastName,email` คืน `{ created, added, skipped: [...] }` |
| DELETE | /classes/:id/members/:userId | owner |
| PATCH | /classes/:id/members/:userId/approve | owner (PENDING → ACTIVE) |
| GET | /classes/join/:classId | auth → ข้อมูล class สำหรับหน้า join (ชื่อวิชา อาจารย์) ไม่คืน joinCode |
| POST | /classes/join | STUDENT → body `{ classId, code }` → ACTIVE หรือ PENDING ตาม requireApproval |

### 6.3 Files
| Method | Path | ใคร |
| --- | --- | --- |
| POST | /files | auth, multipart → upload ไป MinIO คืน StoredFile |
| GET | /files/:id/url | auth → presigned GET URL (หมดอายุ 1 ชม.) ตรวจสิทธิ์ว่าเกี่ยวข้องกับไฟล์นั้น |

### 6.4 Assignments & Submissions
| Method | Path | ใคร |
| --- | --- | --- |
| POST | /classes/:classId/assignments | owner |
| GET | /classes/:classId/assignments | member (นิสิตได้เฉพาะ published + สถานะของตัวเอง) |
| GET | /assignments/:id | member |
| PATCH | /assignments/:id | owner |
| DELETE | /assignments/:id | owner |
| PUT | /assignments/:id/submission | STUDENT → สร้าง/แก้ไขการส่ง (upsert) ถ้าเลย dueAt และ allowLate=false → 403 |
| GET | /assignments/:id/submission | STUDENT → ของตัวเอง |
| GET | /assignments/:id/submissions | owner → ทุกคนในชั้น รวมคนที่ยังไม่ส่ง (status NOT_SUBMITTED) |
| PATCH | /submissions/:id/grade | owner → `{ score, feedback }` → status GRADED, คำนวณ finalScore |
| POST | /submissions/:id/return | owner → status RETURNED นิสิตแก้ได้อีก |

### 6.5 Code judge
| Method | Path | ใคร |
| --- | --- | --- |
| PUT | /assignments/:id/code-problem | owner → สร้าง/แก้โจทย์ + test cases (ส่งทั้งก้อน) |
| GET | /code-problems/:id | member (นิสิตเห็น test case เฉพาะ isSample) |
| POST | /code-problems/:id/run | STUDENT → `{ language, sourceCode }` mode RUN |
| POST | /code-problems/:id/submit | STUDENT → mode SUBMIT |
| GET | /code-submissions/:id | เจ้าของหรือ owner |
| GET | /code-problems/:id/submissions?studentId= | owner → ประวัติทุกครั้ง |
| PATCH | /code-submissions/:id/score | owner → ปรับคะแนนเอง + comment |

### 6.6 Exams
| Method | Path | ใคร |
| --- | --- | --- |
| POST | /classes/:classId/exams | owner |
| GET | /classes/:classId/exams | member |
| GET | /exams/:id | owner (เต็ม) / student (ไม่มีเฉลย) |
| PATCH | /exams/:id | owner |
| DELETE | /exams/:id | owner |
| PUT | /exams/:id/questions | owner → แทนที่ชุดคำถามทั้งหมด (ห้ามถ้ามี attempt แล้ว) |
| POST | /exams/:id/attempts | STUDENT → เริ่มสอบ (ตรวจ openAt/closeAt, มี attempt ค้างอยู่ให้คืนอันเดิม) |
| GET | /attempts/:id | เจ้าของ/owner → คำถามตาม questionOrder + คำตอบที่บันทึก + เวลาเหลือ |
| PUT | /attempts/:id/answers/:questionId | STUDENT → autosave ทีละข้อ (403 ถ้า status ≠ IN_PROGRESS) |
| POST | /attempts/:id/submit | STUDENT → ตรวจอัตโนมัติ → SUBMITTED (หรือ GRADED ถ้าไม่มี ESSAY/CODE ค้าง) |
| POST | /attempts/:id/violations | STUDENT → `{ type }` บันทึก + LOCK + แจ้งอาจารย์ (ใช้เป็น fallback ถ้า socket ส่งไม่ทัน) |
| GET | /exams/:id/attempts | owner → ทุกคน + สถานะ + จำนวน violation |
| POST | /attempts/:id/decision | owner → `{ decision: RESUME|RESTART|CLOSE, note? }` |
| PATCH | /attempts/:id/answers/:questionId/grade | owner → ตรวจอัตนัย `{ score, feedback }` |
| GET | /attempts/:id/violations | owner |

### 6.7 Videos
| Method | Path | ใคร |
| --- | --- | --- |
| POST | /classes/:classId/videos | owner → `{ title, description, fileId, forceComplete, resumePolicy }` |
| GET | /classes/:classId/videos | member (นิสิตได้ progress ของตัวเองแนบมา) |
| PATCH | /videos/:id | owner |
| DELETE | /videos/:id | owner |
| GET | /videos/:id/stream-url | member → presigned URL |
| GET | /videos/:id/progress | STUDENT → ของตัวเอง |
| PUT | /videos/:id/progress | STUDENT → `{ position, duration }` ทุก 10 วิ |
| POST | /videos/:id/progress/exit | STUDENT → เรียกตอนออกจากหน้า ถ้า resumePolicy=RESTART_ON_EXIT และยังไม่ completed → reset lastPosition=0, maxPosition=0 |
| GET | /videos/:id/progress/all | owner → ทุกคน |

### 6.8 Dashboard
| Method | Path | ใคร |
| --- | --- | --- |
| GET | /classes/:id/dashboard | owner → `{ students[], assignments[], matrix[studentId][assignmentId] = {status, finalScore}, stats: {avg, submitRate, distribution[]} }` |
| GET | /classes/:id/dashboard/students/:studentId | owner → รายบุคคล: งาน, คะแนนรวม, ผลสอบ, % คลิป, violations |
| GET | /classes/:id/dashboard/export | owner → ไฟล์ .xlsx (sheet: Assignments, Exams, Videos) |
| GET | /classes/:id/me | STUDENT → ความก้าวหน้าของตัวเอง |

### 6.9 Notifications
| GET /notifications`, `PATCH /notifications/:id/read`, `PATCH /notifications/read-all` |

---

## 7. Socket.IO (namespace `/ws`)

การยืนยันตัวตน: client ส่ง `auth: { token }` ตอน connect; gateway ตรวจ JWT แล้ว join room `user:{userId}`; ถ้าเป็นอาจารย์ join `class:{classId}:teacher` ทุกชั้นที่เป็นเจ้าของ

| Event | ทิศทาง | Payload | หมายเหตุ |
| --- | --- | --- | --- |
| `exam:join` | C→S | `{ attemptId }` | join room `attempt:{id}` และเริ่ม heartbeat tracking |
| `exam:heartbeat` | C→S | `{ attemptId }` | ทุก `heartbeatSec` วิ; server อัปเดต `lastHeartbeat` |
| `exam:violation` | C→S | `{ attemptId, type: TAB_HIDDEN\|WINDOW_BLUR }` | server: สร้าง ExamViolation, set LOCKED, emit ไปอาจารย์ |
| `exam:returned` | C→S | `{ attemptId }` | นิสิตกลับมาหน้าสอบ → set returnedAt/durationSec ของ violation ล่าสุด |
| `exam:locked` | S→C(student) | `{ attemptId, violationId }` | ให้หน้าสอบขึ้น overlay "รออาจารย์" |
| `exam:decision` | S→C(student) | `{ attemptId, decision, newAttemptId? }` | RESUME → ปลดล็อก, RESTART → เปลี่ยนไป attempt ใหม่, CLOSE → ไปหน้าผล |
| `teacher:exam-alert` | S→C(teacher) | `{ attemptId, examId, student, type, occurredAt, count }` | แสดง toast + รายการค้าง |
| `teacher:exam-status` | S→C(teacher) | `{ attemptId, status, lastHeartbeat }` | อัปเดตตารางสดหน้า monitor |
| `code:result` | S→C(student) | `{ submissionId, status, score, passed, total, results[] }` | จาก worker หลังตรวจเสร็จ |
| `notification` | S→C(user) | Notification | ทั่วไป |

**Heartbeat watchdog:** `@nestjs/schedule` cron ทุก 5 วิ หา attempt `IN_PROGRESS` ที่ `exam.antiCheat = true` และ `lastHeartbeat < now - heartbeatGraceSec` → สร้าง violation `HEARTBEAT_LOST`, LOCK, แจ้งอาจารย์ (ป้องกันซ้ำ: ถ้า LOCKED อยู่แล้วไม่สร้างเพิ่ม)

---

## 8. Business Rules ที่ต้องทำให้ตรง

### 8.1 รหัสชั้นเรียน
- 6 ตัว จากชุด `ABCDEFGHJKLMNPQRSTUVWXYZ23456789` (ตัด 0 O 1 I) สุ่มจนไม่ซ้ำ
- reset-code: สร้างใหม่ทันที รหัสเก่าใช้ไม่ได้

### 8.2 เข้าชั้นเรียน
- QR เข้ารหัสแค่ `joinUrl` (มี classId) ไม่มี code
- POST /classes/join: ตรวจ code ตรงกับ class.joinCode (case-insensitive) → ถ้า requireApproval → PENDING + Notification ถึงอาจารย์ (type JOIN_REQUEST) ไม่งั้น ACTIVE
- สมาชิก REMOVED ที่ join ใหม่ → กลับเป็น ACTIVE/PENDING

### 8.3 สถานะงานและคะแนน
```
status:
  ไม่มี Submission                         → NOT_SUBMITTED
  ส่งก่อน/ตรง dueAt                        → SUBMITTED
  ส่งหลัง dueAt (allowLate=true)           → LATE (isLate=true)
  ส่งหลัง dueAt (allowLate=false)          → 403 ส่งไม่ได้
  อาจารย์ให้คะแนน                         → GRADED
  อาจารย์ส่งคืน                            → RETURNED (นิสิตส่งใหม่ได้ → กลับเป็น SUBMITTED/LATE ตามเวลาส่งใหม่)
นิสิตแก้ไขการส่งได้เมื่อ status ∈ {SUBMITTED, LATE, RETURNED} และ (ยังไม่เลย dueAt หรือ allowLate)
finalScore = isLate ? score * (1 - latePenaltyPct/100) : score   (ปัดทศนิยม 2 ตำแหน่ง)
```

### 8.4 ตรวจโค้ด (Judge0)
- Language id map (Judge0 CE 1.13.1): PYTHON=71 (3.8.1), C=50 (GCC 9.2), CPP=54 (G++ 9.2), JAVA=62 (OpenJDK 13), JAVASCRIPT=63 (Node 12.14)
- Flow: `POST /submit` → สร้าง CodeSubmission(QUEUED) → เพิ่ม job BullMQ queue `judge` `{ submissionId }` → Worker:
  1. ดึง test cases (RUN → เฉพาะ isSample; SUBMIT → ทั้งหมด)
  2. ส่ง Judge0 batch `POST /submissions/batch?base64_encoded=true` ตั้ง `cpu_time_limit`, `memory_limit` (KB), `enable_network=false`
  3. poll `GET /submissions/batch?tokens=...` ทุก 1 วิ จน status_id > 2 ทุกข้อ (timeout 60 วิ → INTERNAL_ERROR)
  4. เทียบผล: แยกบรรทัด → `trimEnd()` ทุกบรรทัด → ตัดบรรทัดว่างท้ายสุด → เทียบ string
  5. map status: Judge0 3=Accepted(ตรวจเอง WA ด้วย), 5=TIME_LIMIT, 6=COMPILE_ERROR, 7-12=RUNTIME_ERROR, memory เกิน (field memory > limit) = MEMORY_LIMIT
  6. score = maxScore × (Σ weight ของข้อที่ผ่าน / Σ weight ทั้งหมด); status รวม = ACCEPTED ถ้าผ่านทุกข้อ ไม่งั้นใช้สถานะของข้อแรกที่ไม่ผ่าน
  7. บันทึก, emit `code:result` ไป `user:{studentId}`
- ถ้าโจทย์ผูกกับ Assignment: การ SUBMIT ล่าสุดสร้าง/อัปเดต `Submission` ให้ score=finalScore=คะแนนโค้ด, status=GRADED, gradedAt=now (อาจารย์ปรับทีหลังได้)
- ถ้าโจทย์ผูกกับ ExamQuestion: อัปเดต `ExamAnswer.codeSubmissionId` และ `score`
- `JUDGE0_MOCK=true`: worker ตอบ ACCEPTED ทุกข้อหลัง 1 วิ (ใช้เมื่อ Judge0 รันไม่ได้)
- Concurrency worker = 2

### 8.5 ข้อสอบ
- เริ่มสอบได้เมื่อ `published && (openAt==null || now>=openAt) && (closeAt==null || now<closeAt)`
- `deadlineAt = min(startedAt + durationMin, closeAt)`; หมดเวลา → cron auto-submit
- สุ่มลำดับข้อ/ตัวเลือกตอนสร้าง attempt เก็บไว้ใน `questionOrder` (ตัวเลือก: สุ่มตอนส่งให้ client โดยใช้ seed = attemptId+questionId ให้ได้ลำดับเดิมทุกครั้งที่ reload)
- ตรวจอัตโนมัติตอน submit:
  - MULTIPLE_CHOICE/TRUE_FALSE: optionId ตรงกับ isCorrect → points เต็ม
  - FILL_BLANK: `normalize(text) ∈ acceptedAnswers.map(normalize)` โดย normalize = trim + lowercase + ยุบช่องว่างซ้ำ
  - CODE: ใช้ score จาก CodeSubmission ล่าสุด (mode SUBMIT) × points/maxScore
  - ESSAY: score=null รอตรวจ
- `autoScore` = ผลรวมข้อที่ตรวจอัตโนมัติ; `manualScore` = ผลรวมที่อาจารย์ให้; `totalScore` = autoScore + manualScore; status → GRADED เมื่อไม่มีข้อที่ score=null

### 8.6 ป้องกันการออกจากหน้าสอบ (เมื่อ `exam.antiCheat = true`)
ฝั่ง client (`useExamGuard` composable):
- ฟัง `document.visibilitychange` (hidden) และ `window.blur` → debounce 500ms รวมเป็น 1 เหตุการณ์ → emit `exam:violation` และ fallback `POST /attempts/:id/violations` ถ้า socket ไม่เชื่อมต่อ
- `visibilitychange` (visible) / `window.focus` → emit `exam:returned`
- heartbeat ทุก `heartbeatSec` วิ
- `beforeunload` → แสดง confirm ของเบราว์เซอร์
- เมื่อได้ `exam:locked` → overlay เต็มจอ "การสอบถูกล็อก กรุณารออาจารย์" ปิด input ทั้งหมด
- เมื่อได้ `exam:decision`: RESUME → ซ่อน overlay โหลดคำตอบเดิม; RESTART → ไปที่ attempt ใหม่ (คำตอบว่าง เวลาเริ่มใหม่); CLOSE → ไปหน้าสรุป

ฝั่ง server:
- violation → `attempt.status = LOCKED`, `lockedAt=now`, สร้าง ExamViolation, Notification ถึงอาจารย์, emit `teacher:exam-alert`
- ระหว่าง LOCKED: `PUT answers` และ `submit` → 403, heartbeat ยังรับ (เพื่อรู้ว่าออนไลน์)
- decision:
  - RESUME → IN_PROGRESS (เวลาเดินต่อตาม deadlineAt เดิม ไม่ชดเชย)
  - RESTART → attempt เดิม CLOSED, สร้าง attempt ใหม่ attemptNo+1 สุ่มใหม่ deadline ใหม่
  - CLOSE → status CLOSED, totalScore = ตรวจคำตอบเท่าที่มี (อาจารย์ให้ 0 ได้โดยแก้ manual)
- log ต่อ attempt: ทุก violation มี occurredAt, returnedAt, durationSec, type; หน้ารายบุคคลแสดง "ออกจากหน้าสอบ N ครั้ง รวม X วินาที"

### 8.7 คลิปการสอน
- client (`useVideoTracker`): Video.js `timeupdate` → ทุก 10 วิ (และตอน pause/ended/beforeunload) `PUT /progress { position, duration }`
- server: `lastPosition=position`, `maxPosition=max(maxPosition, position)`, `watchedPct=round(maxPosition/duration*100,1)`, `completed = maxPosition >= duration*0.95` (เก็บ completedAt ครั้งแรก)
- `forceComplete=true`: client ฟัง `seeking` ถ้า `currentTime > maxPosition + 2` → `currentTime = maxPosition` (ยอมรับว่าเป็น client-side enforcement ตามข้อจำกัดในเอกสาร) และ server ปฏิเสธ `position > maxPosition + 15` (กัน POST ตรง ๆ แบบง่าย)
- `resumePolicy`:
  - RESUME: โหลด lastPosition แล้ว `currentTime = lastPosition` ตอน `loadedmetadata`
  - RESTART_ON_EXIT: ตอน unmount/beforeunload ถ้า `!completed` → `POST /progress/exit` → reset เป็น 0 (ครั้งถัดไปเริ่มต้นใหม่)
- อาจารย์เห็นตาราง นิสิต × คลิป: นาทีที่ดูถึง (`maxPosition`), %, ดูจบหรือยัง, อัปเดตล่าสุด

### 8.8 Dashboard
- `avg` = ค่าเฉลี่ย finalScore ของงานที่ GRADED (ไม่นับที่ยังไม่ส่ง)
- `submitRate` = จำนวน (student,assignment) ที่ status ≠ NOT_SUBMITTED ÷ (students × assignments)
- `distribution` = histogram ของ % คะแนนรวมต่อคน ช่วง 0-49, 50-59, 60-69, 70-79, 80-89, 90-100
- Export Excel: sheet "Assignments" = แถวนิสิต (studentId, ชื่อ) คอลัมน์ละงาน (finalScore หรือ "-") + รวม; sheet "Exams" คล้ายกัน; sheet "Videos" = % ต่อคลิป

---

## 9. Frontend Routes

| Path | Page | Role |
| --- | --- | --- |
| /login, /register | auth | public |
| /join/:classId | JoinClassPage (ถ้าไม่ login → redirect login แล้วกลับมา) | STUDENT |
| /t | TeacherLayout → /t/classes | TEACHER |
| /t/classes/:id | ClassOverview (tab: นิสิต, งาน, ข้อสอบ, คลิป, Dashboard, ตั้งค่า) | |
| /t/classes/:id/students | ตาราง + ปุ่ม QR (dialog แสดง QR ใหญ่ + รหัส) + import + อนุมัติ | |
| /t/classes/:id/assignments/new, /:aid/edit | ฟอร์มงาน (สลับ FILE/CODE; CODE → editor test case) | |
| /t/assignments/:aid/submissions | ตรวจงาน (list ซ้าย, detail ขวา, ให้คะแนน) | |
| /t/code-problems/:pid/submissions/:sid | ดูโค้ด + ผล test case + ปรับคะแนน | |
| /t/classes/:id/exams/new, /:eid/edit | สร้างข้อสอบ (question builder 5 แบบ) | |
| /t/exams/:eid/monitor | **Live monitor**: ตารางนิสิต สถานะ (ยังไม่เริ่ม/กำลังทำ/ล็อก/ส่งแล้ว) heartbeat ล่าสุด จำนวน violation ปุ่ม 3 ทาง | |
| /t/exams/:eid/grade | ตรวจอัตนัย | |
| /t/classes/:id/videos | จัดการคลิป + ตารางการดู | |
| /t/classes/:id/dashboard | Dashboard รวม + export | |
| /t/classes/:id/dashboard/:studentId | รายบุคคล | |
| /s | StudentLayout → /s/classes | STUDENT |
| /s/classes/:id | tab: งาน, ข้อสอบ, คลิป, คะแนนของฉัน | |
| /s/assignments/:aid | ส่งงาน / ดู feedback | |
| /s/code-problems/:pid | Monaco + Run/Submit + ผล realtime | |
| /s/exams/:eid | หน้าก่อนเริ่ม (กติกา, เวลา, แจ้งว่ามี anti-cheat) | |
| /s/attempts/:id | หน้าสอบ (fullscreen layout, timer, autosave, guard) | |
| /s/attempts/:id/result | ผลสอบ | |
| /s/videos/:vid | player | |

Pinia stores: `auth`, `classes`, `notifications`, `socket` (สถานะเชื่อมต่อ + listeners), `examAttempt` (state ของหน้าสอบ)

---

## 10. Milestones และรายการงาน (ทำตามลำดับ)

เกณฑ์ "เสร็จ" ของทุก task: โค้ดรันได้, มี test ตามที่ระบุ, `pnpm lint` ผ่าน, อัปเดต PROGRESS.md

### M0 — Scaffold (ประมาณ 1 วัน)
- [ ] สร้าง monorepo ตามข้อ 3, pnpm workspace, root scripts (`dev:api`, `dev:web`, `dev` รันคู่, `test`, `lint`)
- [ ] `docker-compose.yml` ตามข้อ 4 รันขึ้นได้ (`docker compose up -d`) ยืนยัน postgres/redis/minio เชื่อมได้
- [ ] `apps/api`: `nest new`, ติดตั้ง deps ทั้งหมด, PrismaModule (global), ConfigModule + validation ของ env ด้วย `joi` หรือ class-validator, Swagger ที่ `/api/docs`, global ValidationPipe (`whitelist, transform`), CORS ไป WEB_URL, `HttpExceptionFilter`
- [ ] `schema.prisma` ตามข้อ 5 ทั้งหมด + migration แรก `init`
- [ ] `seed.ts`: อาจารย์ 1 คน (`teacher@test.com` / `password`), นิสิต 5 คน (`s1@test.com`..), 1 class มีนิสิตทั้ง 5
- [ ] StorageService (MinIO): `upload(buffer, key, mime)`, `presignedGetUrl(key)`, สร้าง bucket อัตโนมัติถ้าไม่มี
- [ ] `apps/web`: Quasar CLI (vite, TS, pinia, axios, eslint), boot `axios` (baseURL `/api`, interceptor ใส่ Bearer + auto refresh), boot `socket`, dev proxy `/api` → 3000
- [ ] README วิธีรัน
- **Acceptance:** `pnpm dev` ขึ้นทั้ง api (`/api/docs` เปิดได้) และ web (หน้า login เปล่า)

### M1 — Auth + ชั้นเรียน + QR join
API
- [ ] AuthModule: register/login/refresh/logout/me, bcrypt cost 10, JwtStrategy, `@CurrentUser()` decorator, RolesGuard, `@Roles()`
- [ ] ClassesModule: CRUD, joinCode generator (ข้อ 8.1), reset-code, qr (ใช้ `qrcode.toDataURL`), members list/add/remove/approve, join (ข้อ 8.2), `ClassAccessGuard`
- [ ] Import CSV/XLSX: parse → ต่อแถว: หา user ตาม studentId/email → ไม่มีสร้าง → เพิ่มเป็น member → คืนสรุป
- [ ] NotificationsModule + RealtimeGateway พื้นฐาน (auth ด้วย JWT, room `user:{id}`, emit `notification`)
- [ ] Tests: joinCode charset/length/unique, join flow (ถูก/ผิด code, requireApproval), latePenalty util
Web
- [ ] หน้า login/register, auth store (persist token ใน localStorage), route guard ตาม role
- [ ] Teacher: รายการชั้นเรียน, สร้าง/แก้ไข, หน้า students (ตาราง, เพิ่มทีละคน, import dialog แสดงผลสรุป, ลบ, อนุมัติ PENDING), dialog QR (รูปใหญ่ + รหัส 6 ตัว + ปุ่ม reset)
- [ ] Student: รายการชั้นเรียน, หน้า `/join/:classId` กรอกรหัส → สำเร็จ/รออนุมัติ
- **Acceptance:** สาธิต: อาจารย์สร้างชั้น → เปิด QR → นิสิตสแกน (หรือเปิด URL) กรอกรหัส → ปรากฏในตารางนิสิต; import CSV 5 คนสำเร็จ

### M2 — งาน, ตรวจงาน, Dashboard, Export
API
- [ ] FilesModule: upload (multer memoryStorage, limit MAX_UPLOAD_MB, อนุญาต mime: pdf, doc/docx, ppt/pptx, xls/xlsx, zip, png, jpg, mp4, txt, code files) → StoredFile; `/files/:id/url`
- [ ] AssignmentsModule: CRUD, submission upsert ตามกติกา 8.3, list submissions รวม NOT_SUBMITTED, grade, return
- [ ] DashboardModule: `/dashboard`, `/dashboard/students/:id`, `/me`, export xlsx (exceljs)
- [ ] Notification เมื่อ: งานใหม่ (ถึงนิสิตทั้งชั้น), ตรวจแล้ว (ถึงนิสิต)
- [ ] Tests: status transition ทุกกรณีใน 8.3, finalScore, dashboard stats (avg/submitRate/distribution)
Web
- [ ] Teacher: ฟอร์มงาน (ไฟล์แนบหลายไฟล์, dueAt, maxScore, allowLate, latePenaltyPct), หน้าตรวจงาน (สลับมุมมอง "ตามงาน" / "ตามนิสิต"), ให้คะแนน+feedback, ส่งคืน
- [ ] Student: รายการงานพร้อม badge สถานะ 4 แบบ, หน้าส่งงาน (text + ไฟล์, แก้ได้ถึงกำหนด), ดู feedback/คะแนน
- [ ] Dashboard: ตาราง นิสิต×งาน (cell สี: เทา=ยังไม่ส่ง, น้ำเงิน=ส่งแล้ว, ส้ม=ส่งช้า, เขียว=ตรวจแล้ว+คะแนน), การ์ด avg/submitRate, ECharts bar distribution, ปุ่ม export; หน้ารายบุคคล
- **Acceptance:** งาน 2 ชิ้น นิสิต 5 คน ส่ง/ส่งช้า/ไม่ส่ง ผสมกัน → dashboard แสดงถูกทุกช่อง export เปิดใน Excel ได้

### M3 — ส่งโค้ดและตรวจอัตโนมัติ
API
- [ ] CodeModule: problem + test cases (PUT ทั้งก้อน), run/submit → BullMQ, `JudgeProcessor` ตามข้อ 8.4, Judge0Client (`batch submit`, `batch poll`, base64), compare util, score util, mock mode
- [ ] ผูกผลกับ Assignment/ExamQuestion ตาม 8.4
- [ ] emit `code:result`
- [ ] Tests: compare util (trailing whitespace, บรรทัดว่างท้าย, CRLF), score weight, status mapping (ใช้ Judge0Client ที่ mock)
Web
- [ ] Teacher: ใน form งาน เมื่อเลือก CODE → statement (markdown), ภาษาที่อนุญาต, time/memory limit, ตาราง test case (input/expected/isSample/weight) ; หน้าดูประวัติการส่ง + โค้ด (Monaco readonly) + ปรับคะแนน
- [ ] Student: หน้าโจทย์: statement ซ้าย, Monaco ขวา (เลือกภาษา, template เริ่มต้นต่อภาษา, อัปโหลดไฟล์ใส่ editor), ปุ่ม Run / Submit, ผลต่อ test case แบบ realtime (socket) + fallback polling ทุก 2 วิ
- **Acceptance:** โจทย์ A+B ภาษา Python: โค้ดถูก → Accepted 100%, ผิด → Wrong Answer, loop ไม่จบ → TLE, syntax error → Compile Error, คะแนนเข้าตาราง Dashboard

### M4 — ข้อสอบ + ระบบป้องกันการออกจากหน้าสอบ
API
- [ ] ExamsModule: CRUD, questions (5 แบบ, CODE ใช้ CodeProblem), start attempt (ข้อ 8.5), autosave answer, submit + auto-grade, grade essay, list attempts
- [ ] Anti-cheat: violation endpoint + socket events ทั้งหมดในข้อ 7, LOCK/decision logic ข้อ 8.6, heartbeat watchdog cron, auto-submit เมื่อเลยเวลา (cron ทุก 30 วิ)
- [ ] Notification ถึงอาจารย์ทุก violation
- [ ] Tests: auto-grade ทุก type, normalize FILL_BLANK, สิทธิ์เมื่อ LOCKED, decision 3 ทาง (RESTART สร้าง attempt ใหม่), watchdog ไม่สร้าง violation ซ้ำ
Web
- [ ] Teacher: question builder (drag reorder, เพิ่ม option, ติ๊กเฉลย, acceptedAnswers หลายค่า), ตั้งค่า (เวลาเปิด-ปิด, duration, shuffle, antiCheat toggle, showResult)
- [ ] Teacher **Live monitor**: ตารางสด + toast ทุก alert + panel "รอการตัดสินใจ" ปุ่ม สอบต่อ/สอบใหม่/ปิดการสอบ + ดู log ต่อคน
- [ ] Teacher: ตรวจอัตนัย
- [ ] Student: หน้าก่อนสอบ, หน้าสอบ (layout ไม่มี drawer, timer นับถอยหลัง, navigator ข้อ, autosave แสดง "บันทึกแล้ว"), `useExamGuard`, overlay ล็อก, รับ decision, หน้าผล
- **Acceptance:** เปิด anti-cheat → นิสิตสลับแท็บ → หน้าสอบล็อกภายใน 1 วิ และอาจารย์เห็น alert ทันที → กด "สอบต่อ" → นิสิตทำต่อได้ คำตอบเดิมอยู่; ปิดแท็บไปเลย → ภายใน 15 วิ อาจารย์เห็น HEARTBEAT_LOST; log แสดงครบ

### M5 — คลิปการสอนและติดตามการดู
API
- [ ] VideosModule ตามข้อ 6.7 + กติกา 8.7; stream-url presigned (MinIO รองรับ Range request สำหรับ seek)
- [ ] Tests: progress update (maxPosition ไม่ลด, completed ที่ 95%), exit reset ตาม policy, forceComplete reject
Web
- [ ] Teacher: อัปโหลด (progress bar), ตั้งค่า 3 แบบ (toggle บังคับดูจบ, radio: ดูต่อจากที่ค้าง / ออกแล้วต้องดูใหม่), ตารางการดูของนิสิต (นาที, %, จบ?)
- [ ] Student: player Video.js + `useVideoTracker` (10 วิ, seek guard, resume, exit reset), แสดง % ที่ดูแล้วในรายการ
- **Acceptance:** ดู 2 นาทีแล้วออก → อาจารย์เห็น 2:00 / x%; forceComplete เปิด → กรอไปข้างหน้าไม่ได้; RESTART_ON_EXIT → กลับมาเริ่ม 0; RESUME → เริ่มที่เดิม

### M6 — ทดสอบ, ความเรียบร้อย, Deploy
- [ ] e2e smoke test (supertest): register → create class → join → assignment → submit → grade → dashboard
- [ ] Responsive check ทุกหน้าหลักบนจอมือถือ (Quasar breakpoints) โดยเฉพาะหน้าสอบและ player
- [ ] Empty states / loading / error toast ทุกหน้า
- [ ] Rate limit auth (`@nestjs/throttler`), helmet
- [ ] Dockerfile สำหรับ api และ web (nginx serve SPA + proxy /api, /ws)
- [ ] `docker-compose.prod.yml` + คู่มือ deploy VPS; ถ้าใช้ Render/Railway ให้ทำเอกสารแยก (Judge0 ต้อง VPS)
- [ ] `docs/api.md` (export จาก Swagger), `docs/er-diagram.md` (dbml), คู่มือผู้ใช้สั้น ๆ
- [ ] ข้อมูล seed สำหรับสาธิต (ชั้นเรียน 1, งาน 3 (1 CODE), ข้อสอบ 1, คลิป 1)

---

## 11. Decisions ที่ตัดสินไว้แล้ว (ไม่ต้องถามซ้ำ)

| เรื่อง | ตัดสินใจ |
| --- | --- |
| สมัครสมาชิก | ทั้งอาจารย์และนิสิตสมัครเองได้ เลือก role ตอนสมัคร (โครงงานสาธิต ไม่ต้องมี admin อนุมัติ) |
| นิสิตที่อาจารย์เพิ่ม/import แต่ยังไม่มีบัญชี | สร้าง user ให้ทันที password เริ่มต้น = รหัสนิสิต บังคับเปลี่ยนไม่ต้อง (จดไว้ใน UI ว่า "รหัสผ่านเริ่มต้นคือรหัสนิสิต") |
| ID | UUID ทุกตาราง |
| Token | access 15 นาที (ใน memory/localStorage), refresh 7 วัน rotate ทุกครั้ง |
| ไฟล์ | ทุกไฟล์ผ่าน MinIO เท่านั้น ไม่เก็บ disk; download ผ่าน presigned URL |
| วิดีโอ | เล่น mp4 ตรงจาก presigned URL (ไม่ทำ HLS ตามข้อ 7.2 ของเอกสาร = งานในอนาคต) |
| QR | เข้ารหัสเฉพาะ URL ที่มี classId นิสิตต้องพิมพ์รหัสเสมอ |
| ส่งช้า | หักเป็น % ของคะแนนที่ได้ ไม่ใช่ต่อวัน |
| Anti-cheat ขณะเน็ตหลุด | นับเป็น HEARTBEAT_LOST ตามข้อจำกัดในเอกสาร 7.1 |
| RESUME หลังล็อก | ไม่ชดเชยเวลาที่เสียไป |
| Judge0 ใน dev ที่รันไม่ได้ | ใช้ `JUDGE0_MOCK=true` และทดสอบจริงบน VPS |
| ภาษาที่รองรับตอนแรก | Python, C, C++, Java, JavaScript (ตามเอกสาร) |
| Chart lib | ECharts (ตัวเดียว ไม่ใช้ Chart.js) |
| i18n | ไม่ทำ ใช้ไทยอย่างเดียว |

---

## 12. สิ่งที่ไม่ทำในเวอร์ชันนี้ (ตามเอกสาร 7.2)
LINE/email แจ้งเตือน, HLS, เช็กชื่อด้วย QR หมุนเวียน, เชื่อมระบบทะเบียน, ตรวจความคล้ายโค้ด — ห้ามเริ่มทำจนกว่า M6 เสร็จ

---

## 13. เทมเพลต `PROGRESS.md`

```markdown
# PROGRESS

## สถานะ Milestone
| M | สถานะ | หมายเหตุ |
| --- | --- | --- |
| M0 | ⬜ not started / 🟨 in progress / ✅ done | |
| M1 | ⬜ | |
| M2 | ⬜ | |
| M3 | ⬜ | |
| M4 | ⬜ | |
| M5 | ⬜ | |
| M6 | ⬜ | |

## บันทึกการทำงาน (ใหม่สุดอยู่บน)
### 2026-xx-xx
- ทำ: ...
- ค้าง/บั๊กที่รู้: ...
- คำสั่งที่ใช้ทดสอบ: ...

## Decisions เพิ่มเติม (นอกเหนือจาก PROJECT_PLAN ข้อ 11)
- YYYY-MM-DD: <เรื่อง> → <ตัดสินใจ> เพราะ <เหตุผล>

## ความต่างจากเอกสารเสนอโครงงาน
- (ว่าง)
```

---

## 14. ลำดับคำสั่งเริ่มงานครั้งแรก (สำหรับ AI)

```bash
mkdir teaching-platform && cd teaching-platform
git init
# คัดลอก PROJECT_PLAN.md และเอกสารเสนอโครงงานเข้ามา
# สร้าง PROGRESS.md จากเทมเพลตข้อ 13
pnpm init
# ... ทำ M0 ตามรายการ
docker compose up -d
pnpm --filter api prisma migrate dev --name init
pnpm --filter api prisma db seed
pnpm dev
```

จบงานทุกรอบ: `pnpm lint && pnpm test` → อัปเดต PROGRESS.md → commit
