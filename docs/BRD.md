---
title: "Business Requirements Document: Internship Student Help Desk"
---

## 1. Problem
Internship students need one place to report problems (login, fees, session links, attendance, mentoring, certificates) and see progress. This is a student project inspired by the MPOnline Internship Program, not an official system.

## 2. Objectives
- Let students raise tickets with or without an account.
- Give every ticket a unique, trackable ID.
- Let administrators resolve tickets from one dashboard.

## 3. Scope
In: web portal, REST API, tracking, student reply, admin dashboard, FAQs, rule-based priority.
Out: email/SMS alerts, file uploads, multiple admin roles, integration with MPOnline systems, trained ML model.

## 4. Users
- Student: quick filing and visible progress.
- Administrator: search, filter and update tickets.

## 5. Functional requirements

| ID | Requirement | Priority |
|----|-------------|----------|
| FR1 | Register and log in | Must |
| FR2 | Anonymous or logged-in tickets by programme and category | Must |
| FR3 | Unique ticket ID (MPI-date-code) | Must |
| FR4 | Track status and history | Must |
| FR5 | Student sees own non-anonymous tickets | Should |
| FR6 | Admin filters by status, programme, category and ID | Must |
| FR7 | Admin updates status, priority and note | Must |
| FR8 | Student replies when status is Waiting for Student | Should |
| FR9 | FAQ page | Could |
| FR10 | Suggested Low/Medium/High priority | Could |

## 6. Non-functional
Salted password hashes, admin role checks, server-side validation, responsive UI, reduced-motion support. Anonymous tickets store no user or enrolment ID.

## 7. Workflow
Open, In Progress, Waiting for Student (if details are needed), then Resolved or Rejected.

## 8. API
- `POST /api/auth/register`, `/api/auth/login`: public
- `POST /api/tickets`: public or student
- `GET /api/tickets/{code}`, `POST /api/tickets/{code}/reply`: anyone with the ID
- `GET /api/my/tickets`: student
- `GET /api/admin/tickets`, `PATCH /api/admin/tickets/{code}`: admin

## 9. Data
users, sessions, tickets, history (SQLite).

## 10. Risks
Anyone holding a ticket ID can read its history and reply. Anonymous filing may attract spam. Production needs HTTPS, session expiry, rate limits and a server database.

## 11. Acceptance criteria
- An anonymous student can raise and track a ticket.
- A student cannot call admin APIs.
- An admin update appears in tracking, and a reply moves the ticket back to In Progress.
