# PROGRESS

## สถานะ Milestone
| M | สถานะ | หมายเหตุ |
| --- | --- | --- |
| M0 | 🟨 in progress | |
| M1 | ⬜ | |
| M2 | ⬜ | |
| M3 | ⬜ | |
| M4 | ⬜ | |
| M5 | ⬜ | |
| M6 | ⬜ | |

## บันทึกการทำงาน (ใหม่สุดอยู่บน)
### 2026-11-11
- เริ่มโปรเจค สร้างโครง monorepo, docker-compose, แผน

## Decisions เพิ่มเติม (นอกเหนือจาก PROJECT_PLAN ข้อ 11)
- 2026-11-11: Judge0 ใน docker-compose อยู่ใต้ profile `judge0` (รัน `docker compose --profile judge0 up -d`) เพื่อให้ dev ที่ไม่มี cgroup v1 รัน postgres/redis/minio ได้ก่อน
- 2026-11-11: Quasar dev server ใช้ port 8080 (WEB_URL=http://localhost:8080) เพราะ 9000 ชนกับ MinIO

## ความต่างจากเอกสารเสนอโครงงาน
- (ว่าง)
