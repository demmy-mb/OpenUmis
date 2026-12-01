# 01 – Architecture

**Course:** BU-SEN 209  
**Assignment:** Second Assignment – Architectural Layers and Steps  
**Member:** Member One  
**Product:** Open UMIS

---

## 1. Architectural Layer and Step

Open UMIS follows a **layered client–server architecture**. The system is split into clear layers so that mobile clients, the staff dashboard, and the backend can evolve independently while still sharing the same data and rules.

### Layers

| Layer | Responsibility | Main technology |
|-------|----------------|-----------------|
| **Presentation** | Screens and user interaction for students (mobile) and staff (web) | React Native (Expo) + Next.js |
| **Application / API** | Business rules, authentication, role checks, attendance sessions, registration validation | Backend service (Convex or Supabase Edge Functions / API) |
| **Domain / Data** | Academic records, attendance, announcements, balances, course metadata | Database + backend data model |
| **Integration** | Connection to university UMIS, identity provider, and campus balance sources | Service adapters / API clients |
| **Device / Offline** | Local cache of timetable, grades, balances and offline queue for supported actions | SQLite or MMKV on the mobile app |

### Architectural Step (Release Plan)

This document describes the architecture for **Phase 1 (Foundations)** and the start of **Phase 2 (MVP Product)** from the PRD:

- Confirm roles, data ownership and academic policies
- Finalise authentication and integration boundaries
- Define the core data model and access rules
- Prepare the backend components that will support registration, attendance, grades, materials and announcements

Later phases (pilot and release readiness) will reuse the same layered structure; they will mainly add policy confirmation, monitoring and operational hardening.

---

## 2. Components of the Backend

The backend is the system of record for the MVP. It is responsible for authority, validation and synchronisation. The main components are:

### 2.1 Authentication and Authorisation Service
- Verifies university identity (subject to final identity-provider approval)
- Issues and validates session tokens
- Enforces role-based access (Student, Lecturer, Administrator)
- Restricts lecturers to their assigned courses and students to their own records

### 2.2 Core Academic API
Handles the main student and staff workflows:
- Course registration (prerequisites, credit limits, clashes, draft/pending/confirmed/rejected states)
- Timetable and grade retrieval
- CGPA calculation from approved grade and credit data
- Campus balance read endpoints
- Course materials and virtual-class links
- Assignment deadline records

### 2.3 Attendance Service
- Creates and closes lecturer attendance sessions
- Issues short-lived dynamic QR payloads (≈ 10 second expiry)
- Accepts NFC or QR check-ins
- Optional classroom location validation (when enabled and consented)
- Prevents duplicate attendance records
- Calculates attendance percentage and supports the 75% threshold warning (policy still to be confirmed)

### 2.4 Announcement Service
- Creates draft and published announcements
- Targets audiences by faculty, department and level
- Delivers push notifications only to opted-in users who match the target profile
- Serves a chronological feed filtered to the signed-in student

### 2.5 Data Store
- Stores students, courses, enrolments, sessions, attendance events, grades, materials, balances and announcements
- Keeps audit fields (who, when, source) for significant changes
- Supports synchronisation status so the mobile app can show “last updated” times

### 2.6 Integration Adapters
Thin adapters that talk to external university systems:
- UMIS / student and course records
- Grade source
- Campus balance / clearance systems
- Identity provider
- Push notification provider

These adapters isolate the rest of the backend from changes in external systems.

### 2.7 Real-time and Sync Support
- Pushes live attendance updates to the lecturer dashboard while a session is open
- Allows the mobile app to pull or receive updates for announcements and session state
- Supports a clear pending → success / failure flow when the network is unstable

---

## 3. Technology Choice and Justification

The PRD proposes the following stack. The choices below follow that proposal and the constraints of a university pilot (mobile-first students, web staff tools, offline reading, role security, and limited team capacity).

| Area | Chosen technology | Why this choice |
|------|-------------------|-----------------|
| **Student mobile app** | React Native with Expo | One codebase for iOS and Android. Expo speeds up development, camera/NFC access, and over-the-air updates. Matches the mobile-first goal of the product. |
| **Staff dashboard** | Next.js | Fast to build a secure, responsive web UI for lecturers and administrators. Good fit for forms, tables and real-time attendance monitoring. |
| **Backend & real-time** | Supabase (preferred starting point) or Convex | Both give a hosted database, authentication helpers and real-time capabilities. Supabase is chosen as the primary candidate because of mature Postgres, Row Level Security (useful for role isolation), and straightforward REST/realtime APIs. Convex remains a valid alternative if the team prefers a more reactive document-style model. Final choice depends on university hosting and data-residency requirements. |
| **Local storage (mobile)** | SQLite (via Expo) or MMKV | Needed for offline timetable, grades and balances. SQLite is a safe default for structured academic data; MMKV is lighter if only key-value cache is required. |
| **Auth** | University identity + backend-enforced roles | Authentication must ultimately use the approved university identity mechanism. The backend (not the client) must enforce every permission check. |

### Why this overall approach

1. **Clear separation of concerns** – Presentation, business rules and data stay in different layers. This makes it easier to change the mobile UI or the staff dashboard without rewriting core academic logic.
2. **Offline-first student experience** – Caching timetable, grades and balances on the device directly addresses the PRD problem of poor connectivity.
3. **Role safety** – Backend enforcement plus Row Level Security (if Supabase is used) reduces the risk of students seeing other students’ data or lecturers acting on unassigned courses.
4. **Integration isolation** – University systems are reached only through adapters. The rest of the product does not depend on the exact shape of every external API.
5. **Realistic for a student team** – React Native + Next.js + a managed backend is widely documented and can produce a working pilot without needing a large infrastructure team.
6. **Aligned with the PRD** – The stack matches the technology table in Section 11 of the Product Requirements Document and supports the in-scope MVP features (registration, attendance, offline reads, announcements, grade entry).

### Decisions still open (from the PRD)

- Final choice between Supabase and Convex (or another university-approved host)
- Exact identity provider and session policy
- Confirmed 75% attendance rule and location-validation policy
- Authoritative sources for grades, balances and registration approval

These do not change the layered structure; they only affect configuration and adapter implementation.

---

## Summary

- **Architecture:** Layered client–server (Presentation → Application/API → Domain/Data → Integration → Device/Offline).
- **Step:** Foundations + early MVP (Phase 1 and start of Phase 2).
- **Backend components:** Auth, Academic API, Attendance Service, Announcement Service, Data Store, Integration Adapters, Real-time/Sync.
- **Technology:** React Native (Expo), Next.js, Supabase (or Convex), SQLite/MMKV — chosen for mobile reach, staff usability, offline support, role security and team velocity.

This architecture gives the project a clear boundary between what runs on the phone, what runs in the browser, and what must remain authoritative on the server.
