# คู่มือฉบับย่อ (Quick Reference / Cheat Sheet) — Importal (TPT)

> **Thaiwatsadu Packaging Tracking (v1.1)** · สรุปครบ Workflow, มาตรฐาน SLA, หน้าที่ทั้ง 7 Role, ระบบร่างแบบ Chip, อีเมลแจ้งเตือน และ FAQ สำหรับพกพา/แปะหน้าโต๊ะทำงาน

---

## 1. ผังการทำงาน (End-to-End Workflow)

```mermaid
flowchart LR
  P1["1. แจ้งงาน PI<br/>Import (2/7 วัน)"] --> P2["2. Info Checking<br/>Designer (2 วัน)"]
  P2 -->|ไม่มีรูป| PH["Photo Shoot<br/>Photo (+7 วัน)"] --> P2
  P2 -->|ข้อมูลขาด| INC["Info Incomplete<br/>Import (2 วัน)"] --> P2
  P2 -->|ข้อมูลครบ| P3["3. Drafting<br/>Designer (7 วัน)"]
  P3 --> P4["4. Import → MDSG Review<br/>ตรวจรวม 2 วัน"]
  P4 -->|Fail ทีมใดทีมหนึ่ง| REV["Revising<br/>Designer (3 วัน)"] --> P4
  P4 -->|Pass ทั้ง 2 ทีม| P5["5. Present → EVP<br/>1 + 1 วัน"]
  P5 -->|EVP ไม่อนุมัติ| EVR["EVP Revising<br/>Designer (1 วัน)"] --> P5
  P5 -->|EVP อนุมัติ| P6["6. Final AW<br/>Designer (1 วัน)"]
  P6 --> P7["7. Send to Factory<br/>Import (1 วัน)"]
  P7 --> P8["8. In Production<br/>Leadtime + 20 วัน"]
  P8 -->|SKU แรกเข้า| P9["9. Goods Received"]
```

---

## 2. ตาราง SLA รายขั้น (นับเฉพาะวันทำงานจริง)

| Status | ขั้นตอน (Sub Status) | ผู้รับผิดชอบ | SLA (วันทำงาน) | เงื่อนไขพิเศษ |
|---|---|---|---:|---|
| **Open** | เตรียมข้อมูล / แจ้งงาน | Import | Old 2 / New 7 | นับจาก PI Approval by EVP |
| **Open** | `Info Checking` (ตรวจข้อมูล & Brief) | Designer | **2** | ตรวจ 7 หัวข้อ + ระบุ Brief (Y/N) |
| **Open** | `Photo Shoot` (ถ่ายรูปสินค้า) | Photographer | **7** | เมื่อ `Available Photos = No` (+7 SLA รวม) |
| **Open** | `Info Incomplete` (ส่งข้อมูลเพิ่ม) | Import | **2** | อัปโหลดลง Share Folder |
| **Draft AW** | `Drafting` (ออกแบบ Draft) | Designer | **7** | เริ่มหลัง Confirm Info Complete |
| **Draft AW** | `Import Review` → `MDSG Review` | Import + MDSG | **2 (รวมกัน)** | Import ส่งต่อ MDSG ทุกกรณี (Pass/Fail) |
| **Draft AW** | `Revising` (แก้ไข Draft) | Designer | **3 / รอบ** | แก้ครั้งเดียวจากคอมเมนต์รวม 2 ทีม |
| **Draft AW** | `Present AW` | Designer | **1** | เมื่อ Pass ทั้ง Import และ MDSG |
| **Draft AW** | `EVP Review` | EVP MDSG | **1** | อนุมัติ / ส่งกลับแก้ไข |
| **Draft AW** | `EVP Revising` | Designer | **1** | แก้ไขตามคอมเมนต์ EVP |
| **Final AW** | `Final AW` (Submit `.ai`/`.pdf`) | Designer | **1** | ปิดการนับ On-time Designer |
| **Production** | `Send to Factory` (+Leadtime & SKU) | Import | **1** | Upload Excel SKU (Column A เท่านั้น) |
| **Production** | `In Production` | Factory | **Leadtime + 20** | ปิดงานเมื่อ SKU แรกเข้าคลัง (API Sync) |

---

## 3. ตาราง SLA ตาม Pattern และสูตรบวกวันอัตโนมัติ

| Pattern | รายละเอียด | Info | ตรวจ & Brief | AW | Prod | Insp+Log | **SLA รวม** |
|---|---|---:|---:|---:|---:|---:|---:|
| **Pattern 2** | Old SKUs & Use approval Pattern | 2 | 2 | 15 | 55 | 20 | **94 วัน** |
| **Pattern 3** | New SKUs & Use approval Pattern | 7 | 2 | 15 | 55 | 20 | **99 วัน** |
| **Pattern 4** | Old SKUs & Design New Pattern | 2 | 2 | 25 | 55 | 20 | **104 วัน** |
| **Pattern 5** | New SKUs & Design New Pattern | 7 | 2 | 25 | 55 | 20 | **109 วัน** |

**สูตรบวก SLA เพิ่มเติม:**
- **> 30 SKUs/PI:** `+7 วัน` ทุกๆ 30 SKUs ที่เกิน *(บวกช่วง AW)*
- **ถ่ายรูปสินค้าใหม่:** `+7 วัน` *(บวกช่วง Info)*
- **TISI (มอก.):** `+90 วัน` *(บวกช่วง Production · ไม่หยุดนับ SLA Designer)*
- **อย.:** `+60 วัน` *(บวกช่วง Production · ไม่หยุดนับ SLA Designer)*

---

## 4. สรุปหน้าที่ "ฉันต้องทำอะไรบ้าง?" (ครบทั้ง 7 Role)

| Role | สิ่งที่ต้องทำประจำวัน | เมนูหลักที่ใช้ |
|---|---|---|
| **Import** | แจ้งงานใหม่ (เฉพาะ Sdept ทีมตน) / จัดการร่างแบบ Chip (`Job No.` + Hover Tooltip) & ปุ่ม `+ สร้างงานใหม่` · เติมข้อมูลหากโดนตีกลับ · ตรวจ Draft (ขั้น 1/2) · ส่งโรงงาน + Leadtime + Upload SKU Excel | `/create`, `/`, `/jobs` |
| **Designer** | ตรวจข้อมูล 7 หัวข้อ & ยืนยัน Brief (Y/N) · ส่งถ่ายรูปถ้าไม่มีรูป · ออกแบบ & ส่ง Draft · แก้ไข Draft · Present AW · ส่ง Final AW (`.ai`/`.pdf`) | `/`, `/jobs`, `/dashboard?tab=2` |
| **Photographer** | รับงาน `Photo Shoot` → ถ่ายรูปอัปโหลดลง Share Folder → กดส่งรูปให้ Designer (ภายใน 7 วัน) | `/` |
| **MDSG** | ตรวจ Draft (ขั้น 2/2) ตามสาย Sdept (`Buyer/GM/VP`) ติ๊กผู้ตรวจ + ใส่คอมเมนต์ → กดสรุปผลรวม | `/`, `/jobs` |
| **EVP MDSG** | พิจารณา AW หลัง Designer Present → กดอนุมัติ หรือส่งกลับแก้ไขพร้อมระบุ Reason (ภายใน 1 วัน) | `/`, `/dashboard` |
| **ผู้บริหาร (MGMT)** | ติดตาม KPI 3 แท็บใน Dashboard (`% On-time ≥ 80%`), Export Excel รายงาน 5 ชีต, ยกเลิกงานกรณีจำเป็น | `/dashboard`, `/jobs` |
| **Admin** | จัดการผู้ใช้งาน & Sdept, อัปเดตวันหยุดบริษัท, ตั้งค่ารูปแบบอีเมลแจ้งเตือน, Review เกณฑ์ SLA/KPI | `/users`, `/rules`, `/notifications` |

---

## 5. ระบบแจ้งเตือนอัตโนมัติ (SLA Escalation)

| ประเภทการเตือน | เงื่อนไข | ส่งถึง (To) | สำเนา (CC) | รอบเวลา |
|---|---|---|---|---|
| **ใกล้ครบ SLA** | เหลือ 1 วันทำงาน | ผู้รับผิดชอบขั้นนั้น | – | สรุปรายวัน 08:30 |
| **เกิน SLA** | วันแรกที่เกิน SLA | ผู้รับผิดชอบขั้นนั้น | **หัวหน้าทีม** | ทันที + สรุปรายวัน |
| **เกิน SLA นาน** | เกิน ≥ 3 วันทำงาน | ผู้รับผิดชอบขั้นนั้น | **หัวหน้าทีม + Director** | สรุปรายวัน 08:30 |
| **สรุปงานรายวัน** | มีงานค้างในมือ | ทุกคนที่มีงานรอ | – | ทุกวันทำงาน 08:30 |

---

## 6. กติกาเหล็ก 5 ข้อ & FAQ ด่วน

1. **นับเฉพาะวันทำงาน:** ไม่รวมเสาร์-อาทิตย์ และวันหยุดประจำปีบริษัท (ตั้งค่าโดย Admin ที่ `/rules`)
2. **Import + MDSG ตรวจคู่กัน:** Import กด Fail ก็ยังส่งต่อ MDSG เพื่อรวมคอมเมนต์ส่งกลับ Designer แก้รอบเดียว
3. **Upload SKU ต้องใช้ Column A:** ดาวน์โหลดแบบฟอร์มจากหน้า `Send to Factory` กรอกเลข SKU ใน Column A (แถว 1 = `SKU`)
4. **ปิดงานเมื่อ SKU แรกเข้า:** On-time Overall นับจาก `PI Approval by EVP → วันที่ SKU แรกเข้าคลัง` (ไม่รวมงาน Cancelled)
5. **สิทธิ์ดูร่าง (Draft) & การสาธิตอบรม:** ร่างแสดงเป็น Chip เลขที่ `Job No.` (ชี้เมาส์ดูรายละเอียด) เห็นได้เฉพาะเจ้าของร่าง + หัวหน้าทีม Import (ระดับสูงกว่า) + MGMT + Admin · กด **รีเซ็ตข้อมูล Demo** ล่างซ้ายได้ชุดตัวอย่าง **15 งาน (ครบ 15 Sub-Status)** สำหรับใช้ซ้อม/อบรมทันที
