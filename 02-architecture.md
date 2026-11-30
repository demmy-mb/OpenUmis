# Open UMIS — Architectural Decisions (Member Two)

**Course:** BU-SEN 209  
**Project:** Open UMIS  
**Platform:** Mobile App (iOS and Android) & Web Admin Dashboard  

---

## 1. Shape-of-System Decision and Reason

### Decision: Modular Monolith with an Offline-First Mobile Client and Managed Backend-as-a-Service (BaaS)

For Open UMIS, the system will be built as a **Modular Monolith** on the backend, accessed by two distinct frontend clients:
1. **An Offline-First Mobile Application** (React Native with Expo) for students.
2. **A Web Dashboard** (Next.js) for lecturers and university administrators.

The backend logic and data access are unified within a single managed backend platform (Supabase) organized into clear functional domains:
- **Academic Core Module** (Course registration, prerequisite checks, timetables, grades, and CGPA calculation)
- **Smart Attendance Module** (NFC check-in, 10-second expiring dynamic QR codes, and classroom geolocation checks)
- **Campus Credits & Wallet Module** (Tuition clearance status, cafeteria/meal credits, and utility balances)
- **Virtual Classroom & Official News Module** (Course links, slides, assignment deadlines, and targeted announcements)

### Reasons for This Decision

1. **Strong Transactional Consistency Across Shared University Data:**  
   All core modules depend on the same foundational entities—student profiles, departments, levels, course enrollments, and role permissions. A modular monolith running against a single unified database allows strict ACID transactions (for example, checking prerequisites and credit-unit limits during course registration or verifying enrollment before recording attendance) without the network latency or distributed data-sync issues of microservices.

2. **High-Concurrency Burst Handling for Attendance:**  
   The PRD requires recording attendance for 100 students in under 60 seconds using NFC tags or dynamic QR codes that expire every 10 seconds. Keeping attendance validation, session token verification, and enrollment checks inside one unified backend eliminates cross-service hops and keeps check-in latency low.

3. **Offline-First Requirement on Mobile:**  
   Students frequently experience poor connectivity on campus. By pairing the centralized backend with a local on-device cache (SQLite / MMKV) on the React Native client, the mobile app can display saved timetables, semester grades, and last-known campus balances within the 1-second target while offline, and synchronize changes when connectivity returns.

4. **Team Size and Operational Simplicity:**  
   For a student engineering team building an MVP, microservices would introduce unnecessary deployment, monitoring, and inter-service communication overhead. A modular monolith gives clear separation of concerns in code while keeping testing, deployment, and debugging simple and fast.

---

## 2. Database Decision and Hosting Plan

### Database Decision: PostgreSQL (Relational Database) Paired with On-Device SQLite / MMKV

We chose **PostgreSQL** as the primary server database, combined with **SQLite and MMKV** on the student mobile app for offline local storage.

#### Why PostgreSQL for the Primary Database:
- **Highly Structured and Relational Domain Data:** University records have strict relationships (`Faculties -> Departments -> Courses -> Prerequisites -> Enrollments -> Grades / Attendance Sessions`). PostgreSQL enforces referential integrity with foreign keys and constraints so invalid registrations or orphaned attendance logs cannot occur.
- **ACID Compliance for Registration and Balances:** Course registration requires checking prerequisites and credit-unit limits atomically, and campus wallet balances require consistent state updates.
- **Row-Level Security (RLS) for Role-Based Access Control:** The PRD requires strict access control between Students, Lecturers, and Administrators. PostgreSQL's built-in Row-Level Security policies ensure students can only read their own grades and balances, lecturers can only manage attendance and grades for their assigned courses, and administrators can publish announcements across faculties, departments, and levels.
- **Real-Time Subscriptions:** When paired with Supabase Realtime, PostgreSQL changes can push live attendance counts to a lecturer's web dashboard as students scan the dynamic QR code.

#### Why SQLite / MMKV on the Mobile Device:
- To meet the non-functional requirement of loading timetables, grades, and campus balances in **under 1 second while offline**, the mobile app caches structured tables (timetable slots, course grades, attendance history) in local **SQLite** and lightweight key-value state (session tokens, user preferences, last-synced balance snapshot) in **MMKV**.

### How We Plan to Host It

- **Primary Database & Backend Hosting (Supabase Cloud):**  
  We will host the PostgreSQL database on **Supabase** (Managed Cloud PostgreSQL). Supabase provides automated backups, connection pooling (PgBouncer) to handle sudden spikes when a lecture hall of 100+ students checks in simultaneously, built-in authentication, real-time WebSocket channels, and object storage for lecture slides and course materials.
- **Web Admin Dashboard Hosting (Vercel):**  
  The Next.js web dashboard for lecturers and administrators will be hosted on **Vercel**, connected directly to the Supabase backend over HTTPS.
- **Mobile App Distribution (Expo / EAS):**  
  The React Native mobile app will be built and distributed using **Expo Application Services (EAS)** for iOS and Android test devices, storing offline data locally on each student's phone.

---

## 3. What to Buy and What to Build

To deliver the MVP reliably without reinventing commodity infrastructure, we separate external services/hardware we will **buy (or adopt as managed services)** from the university-specific logic we will **build**.

### What to Buy (Managed Services, Third-Party APIs, and Hardware)

1. **Managed Backend & Database Platform (Supabase):**  
   Instead of managing raw Linux servers, configuring database replication, and writing custom authentication from scratch, we will use Supabase for managed PostgreSQL hosting, JWT authentication, Row-Level Security, real-time subscriptions, and file storage (for course slides).
2. **Web Hosting & CI/CD (Vercel & Expo EAS):**  
   We will use Vercel to host the Next.js lecturer/admin dashboard and Expo Application Services (EAS) to build and deliver the iOS and Android apps.
3. **Push Notification Delivery Service (Expo Push Notifications / FCM & APNs):**  
   Rather than building a custom notification delivery infrastructure, we will use Expo's Push Notification service (backed by Firebase Cloud Messaging for Android and Apple Push Notification service for iOS) to deliver targeted official announcements and low-attendance warnings.
4. **Physical Classroom NFC Tags:**  
   We will purchase standard programmable NFC tags (e.g., NTAG213/NTAG215 stickers) to place in classrooms for tap-to-check-in attendance.
5. **Existing University Financial / UMIS Data Feeds (Integration):**  
   Rather than building a payment gateway or banking ledger from scratch, Open UMIS will consume the university's existing tuition clearance, cafeteria, and utility balance records (or simulate that external feed via an integration endpoint for the MVP).

### What to Build (Custom Application Logic & User Interfaces)

1. **Academic Core & Course Registration Engine:**  
   - Custom business logic to validate course prerequisites and enforce minimum/maximum credit-unit limits.
   - Registration workflow tracking (`pending`, `confirmed`, `rejected`) and automated CGPA calculation from recorded semester grades.
2. **Smart Attendance Verification System:**  
   - **Dynamic QR Generator & Validator:** The lecturer dashboard feature that rotates cryptographic QR session tokens every 10 seconds to prevent students from sharing screenshots outside the classroom.
   - **NFC & Geolocation Check-In Logic:** Mobile check-in verification that validates the classroom NFC tag / QR token together with the student device's GPS coordinates against the configured classroom boundary.
   - **Attendance Analytics & 75% Threshold Alerts:** Logic to calculate attendance percentages per course and warn students before they fall below the 75% exam eligibility requirement.
3. **Offline-First Sync Layer on Mobile:**  
   - The local SQLite/MMKV caching layer in React Native that stores timetables, grades, and balances on the device so screens load in under 1 second offline, and queues or syncs data cleanly when reconnected.
4. **Targeted Announcement & Virtual Classroom Engine:**  
   - Audience-filtering logic that lets administrators target announcements by specific **faculty, department, and level**, matching them against student profiles.
   - Course materials module for lecturers to post online class links, lecture slides, and assignment deadlines.
5. **Student Mobile App & Lecturer/Admin Web Interfaces:**  
   - The custom React Native (Expo) student mobile experience and the Next.js web dashboard tailored to university workflows.
