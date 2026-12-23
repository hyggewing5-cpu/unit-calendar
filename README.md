# ปฏิทินกิจกรรมหน่วย

หน้าเว็บอยู่บน GitHub Pages ข้อมูลเก็บใน Google Sheet ผ่าน Apps Script

## 1. เตรียม Google Sheet (หลังบ้าน)
1. เปิดชีตของระบบ > ส่วนขยาย > Apps Script
2. วาง `apps-script/Code.gs` ทับของเดิม แล้วบันทึก
3. Project Settings > Script properties: ตั้ง `VIEW_PIN` (รหัสเข้าดู) และ `EDIT_PIN` (รหัสแก้ไข) ให้ต่างกัน แนะนำ 8 ตัวขึ้นไป
4. เลือกฟังก์ชัน `setup` แล้วกด Run
5. Deploy > Manage deployments > แก้ไข > New version
   (Execute as: Me, Who has access: Anyone) แล้วคัดลอกลิงก์ที่ลงท้าย `/exec`

## 2. ขึ้น GitHub Pages
1. แก้ `config.js` ใส่ลิงก์ `/exec`
2. สร้าง repository ใหม่ แล้ว Add file > Upload files
   อัปโหลด `index.html`, `config.js`, `README.md`, `.nojekyll` ไว้ชั้นบนสุด
3. Settings > Pages > Source: Deploy from a branch > `main` / `(root)` > Save
4. รอสักครู่ แล้วเปิดลิงก์ที่หน้า Pages แสดง

ถ้า `.nojekyll` ไม่ติดไปด้วย (ไฟล์ซ่อน) ระบบยังใช้ได้

## ข้อควรระวัง
- หน้าเว็บ ตราหน่วย และลิงก์ API เป็นสาธารณะ
- ห้ามใส่รหัส ข้อมูลผู้ป่วย หรือข้อมูลลับใน repository
- ตรวจระเบียบ รปภ. และขออนุญาตผู้บังคับบัญชาก่อนเผยแพร่
