# PROGRESS

## สถานะ Milestone
| M | สถานะ | หมายเหตุ |
| --- | --- | --- |
| M0 | ✅ done | monorepo, docker-compose, prisma, seed, swagger |
| M1 | ✅ done | auth, classes, members, import, QR join, notifications, realtime gateway, web pages |
| M2 | ✅ done | assignments / submissions / grading / dashboard / export (api+web, smoke tested) |
| M3 | ✅ done | code judge api+web ทดสอบผ่านใน JUDGE0_MOCK; ยังไม่ได้ทดสอบกับ Judge0 จริง (image กำลัง pull / ต้องใช้ VPS) |
| M4 | ✅ done | exams + anti-cheat api+web; smoke/socket/watchdog tests ผ่าน |
| M5 | ✅ done | videos api+web (upload, 3 settings, progress tracking, teacher table) smoke ผ่าน |
| M6 | 🟨 in progress | e2e test, Dockerfiles, prod compose, docs, demo seed |

## วิธีรัน (dev)
```
docker compose up -d postgres redis s3     # Judge0: docker compose --profile judge0 up -d
cp .env.example apps/api/.env
pnpm install
pnpm --filter api exec prisma migrate dev
pnpm --filter api exec prisma db seed      # teacher@test.com / password, s1..s5@test.com / password, class code DEMO42
pnpm dev                                   # api :3000 (/api/docs), web :8080
```

## บันทึกการทำงาน (ใหม่สุดอยู่บน)
### 2026-11-11 (รอบ 2)
- M1 เสร็จ: web (Quasar) login/register/join/QR/students tab, API tests 14 ผ่าน, vitest 3 ผ่าน, vue-tsc 0 error
- เริ่ม M2: AssignmentsModule, DashboardModule

### 2026-11-11 (รอบ 1)
- สร้างโครง monorepo, docker-compose, แผน, API M0+M1, smoke test ผ่าน (login → create class → QR → join → import CSV)
- ปัญหาที่เจอและแก้แล้ว: ดิสก์เต็ม (ลบ Docker vhdx/npm cache), MinIO image ดึงไม่ได้ (เปลี่ยนเป็น RustFS), bcrypt native build ไม่ผ่านใน pnpm 10 (เปลี่ยนเป็น bcryptjs), port 5432 ถูกใช้ (ย้ายเป็น 5433)

## Decisions เพิ่มเติม (นอกเหนือจาก PROJECT_PLAN ข้อ 11)
- 2026-11-11: Judge0 ใน docker-compose อยู่ใต้ profile `judge0` (รัน `docker compose --profile judge0 up -d`) เพื่อให้ dev ที่ไม่มี cgroup v1 รัน postgres/redis/s3 ได้ก่อน
- 2026-11-11: Quasar dev server ใช้ port 8081 (WEB_URL=http://localhost:8081) เพราะ 9000 ชนกับ S3 และ 8080 มี process อื่นของเครื่อง dev ใช้อยู่
- 2026-11-11: Object storage ใช้ **RustFS** (`rustfs/rustfs`) แทน MinIO เพราะ image `minio/minio` ไม่สามารถ pull ได้แล้ว; API ใช้ AWS S3 SDK จึงสลับกลับเป็น MinIO/S3 จริงได้โดยเปลี่ยน env เท่านั้น
- 2026-11-11: ใช้ `bcryptjs` แทน `bcrypt` (ไม่ต้อง build native)
- 2026-11-11: Postgres map ออก host port **5433** (เครื่อง dev มี process ค้างบน 5432)
- 2026-11-11: Socket.IO namespace `/ws` (path มาตรฐาน `/socket.io`) และ Quasar dev proxy `/api`, `/socket.io` → api

## ความต่างจากเอกสารเสนอโครงงาน
- File Storage: เอกสารระบุ MinIO → ใช้ RustFS (S3-compatible) ใน dev ด้วยเหตุผลข้างต้น ฟังก์ชันเท่ากัน
