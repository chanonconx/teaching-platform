# ระบบสื่อการสอนและจัดการชั้นเรียนออนไลน์ (Teaching Platform)

เว็บแอปสำหรับอาจารย์และนิสิต: จัดการชั้นเรียน (QR + รหัส), สั่ง/ส่ง/ตรวจงาน, โจทย์เขียนโปรแกรมตรวจอัตโนมัติ (Judge0),
ข้อสอบออนไลน์พร้อมระบบป้องกันการออกจากหน้าสอบแบบ realtime, คลิปการสอนที่ติดตามการดูรายบุคคล และ Dashboard + ส่งออก Excel

- เอกสารเสนอโครงงาน: [docs/เอกสารเสนอโครงงาน.md](docs/เอกสารเสนอโครงงาน.md)
- แผนพัฒนา (สำหรับ AI/นักพัฒนาที่ทำต่อ): [PROJECT_PLAN.md](PROJECT_PLAN.md)
- ความคืบหน้า + decisions: [PROGRESS.md](PROGRESS.md)
- ER diagram: [docs/er-diagram.md](docs/er-diagram.md)

## Tech stack
Quasar (Vue 3 + TS) · Pinia · NestJS · Prisma · PostgreSQL · Socket.IO · JWT · S3 (RustFS/MinIO) · BullMQ + Redis · Judge0 · Monaco · Video.js · ECharts

## รันในเครื่อง (dev)
ต้องมี Node 20+, pnpm 10, Docker Desktop

```bash
docker compose up -d postgres redis s3        # เพิ่ม --profile judge0 ถ้าต้องการรัน Judge0 จริง
cp .env.example apps/api/.env                  # แก้ค่าได้ตามต้องการ (ถ้าไม่มี Judge0 ตั้ง JUDGE0_MOCK=true)
pnpm install
pnpm --filter api exec prisma migrate dev
pnpm --filter api exec prisma db seed
pnpm dev                                       # api http://localhost:3000/api (Swagger: /api/docs), web http://localhost:8081
```

บัญชีทดสอบ (จาก seed): `teacher@test.com` / `password`, `s1@test.com` … `s5@test.com` / `password`, รหัสชั้นเรียน `DEMO42`

## คำสั่งอื่น
```bash
pnpm test                 # unit tests (jest + vitest)
pnpm lint
pnpm --filter api test:e2e
pnpm --filter api exec prisma studio
pnpm build
```

## Deploy (VPS ด้วย Docker)
```bash
cp .env.example .env.prod   # ตั้ง JWT_*_SECRET, POSTGRES_PASSWORD, S3_*, WEB_URL=http://<host>, S3_PUBLIC_ENDPOINT=http://<host>:9000
docker compose -f docker-compose.prod.yml --env-file .env.prod up -d --build
docker compose -f docker-compose.prod.yml exec api sh -c "npx prisma db seed"   # ข้อมูลสาธิต (ไม่บังคับ)
```
- `web` (nginx :80) serve SPA และ proxy `/api`, `/socket.io` ไป `api`
- `S3_PUBLIC_ENDPOINT` คือที่อยู่ที่เบราว์เซอร์เข้าถึง S3 ได้ (presigned URL) ส่วน `S3_ENDPOINT` ใช้ภายใน docker network
- Judge0 ต้องการ `privileged: true` และ cgroup v1 (ดูคู่มือ Judge0) ถ้าโฮสต์รันไม่ได้ให้ตั้ง `JUDGE0_MOCK=true`
- Render/Railway: deploy `api` + `web` เป็น service แยก และชี้ `JUDGE0_URL` ไปยัง VPS ที่รัน Judge0

## โครงสร้าง
```
apps/api   NestJS (src/<module>/...)  prisma/schema.prisma  test/*.e2e-spec.ts
apps/web   Quasar (src/pages/{teacher,student}, components, composables, stores, api)
docs/      เอกสารเสนอโครงงาน, ER diagram
```

## ข้อจำกัดที่ทราบ
- การตรวจจับออกจากหน้าสอบทำได้เฉพาะอุปกรณ์ที่ใช้สอบ; เน็ตหลุดถูกนับเป็น HEARTBEAT_LOST (อาจารย์ดู log ประกอบ)
- การจำกัดการกรอคลิปทำฝั่งเบราว์เซอร์ + server ปฏิเสธการกระโดดเกิน 15 วินาที
- คลิปเล่นเป็น mp4 ตรงจาก S3 (ยังไม่ทำ HLS)
