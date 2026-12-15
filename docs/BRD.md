# Business Requirements Document

## Internship Student Help Desk

## 1. Document Control

| Field | Details |
|---|---|
| Document title | Business Requirements Document: Internship Student Help Desk |
| Project | Digital Grievance Redressal System for Internship Students |
| Version | 1.0 |
| Status | Final |
| Prepared by | Vanshika |
| Date | 15 December 2026 |
| Intended audience | Project mentor, reviewers, developers, testers |

**Revision history**

| Version | Date | Author | Description |
|---|---|---|---|
| 1.0 | 15 December 2026 | Vanshika | Initial release covering scope, modules, technology stack and data model |

## 2. Executive Summary

The Internship Student Help Desk is a web-based ticketing portal through which internship students report problems and follow them to resolution. Typical problems include login and registration errors, fee and payment issues, missing session links, attendance queries, project and mentor concerns, and certificate delays.

A student can raise a ticket with or without an account. Every ticket receives a unique ID, which is used to track its status and history. Administrators review all tickets on a dashboard, set the status and priority, and add resolution notes. A student may be asked for more information and can reply directly on the tracking page.

The system is built as a React single-page application that communicates with a FastAPI REST service backed by an SQLite database. It provides ticket categorisation, anonymous reporting, status tracking, role-based access and a rule-based priority suggestion.

## 3. Scope

**In scope**

- Student registration and login, and an administrator account
- Ticket creation by programme and category, with anonymous option
- Ticket tracking by ID, with status history and student reply
- Student view of their own tickets
- Administrator dashboard with counters, filters, search and ticket updates
- Rule-based priority suggestion
- Frequently asked questions page
- REST API with input validation

**Out of scope**

- Email, SMS or push notifications
- File and image attachments
- Multiple administrator roles or department-wise assignment
- Integration with external systems
- Machine learning based classification

## 4. Stakeholders and Access Control

**Stakeholder profiles**

- **Guest:** an unauthenticated visitor who can raise a ticket anonymously, track a ticket by ID and read the FAQ.
- **Student:** a registered user who can additionally view the history of their own tickets and attach an enrolment ID.
- **Administrator:** reviews all tickets, changes status and priority, and records resolution notes.

**Permission matrix**

| Action | Guest | Student | Administrator |
|---|---|---|---|
| Raise a ticket (anonymous) | Yes | Yes | Yes |
| Raise a ticket under own account | No | Yes | Yes |
| Track a ticket using its ID | Yes | Yes | Yes |
| Reply when status is Waiting for Student | Yes (with ticket ID) | Yes (with ticket ID) | Yes |
| View own ticket list | No | Yes | No |
| View all tickets with full details | No | No | Yes |
| Update status, priority and notes | No | No | Yes |

## 5. Functional Requirements

### Module A: Authentication and User Management

| ID | Requirement | Acceptance criteria | Priority |
|---|---|---|---|
| FR-01 | Student registration with email and password | Password has at least 6 characters; a duplicate email returns 409; the password is stored as a salted PBKDF2-SHA256 hash | Must |
| FR-02 | Login and session token | Valid credentials return a token sent as a Bearer header; invalid credentials return 401 | Must |
| FR-03 | Administrator account | Created on first start from the ADMIN_EMAIL and ADMIN_PASSWORD settings; a random password is generated and printed if none is set | Must |
| FR-04 | Role-based access | Admin endpoints return 401 without a token and 403 for a non-admin user | Must |

### Module B: Ticket Submission

| ID | Requirement | Acceptance criteria | Priority |
|---|---|---|---|
| FR-05 | Ticket form | Fields: programme, category, optional batch, optional enrolment ID (logged-in users), subject (5 to 120 characters) and description (10 to 2000 characters) | Must |
| FR-06 | Unique ticket ID | An ID in the format MPI-YYYYMMDD-XXXXXXXX is shown on confirmation, with a copy option | Must |
| FR-07 | Anonymous reporting | Guests always report anonymously; logged-in students may choose to; anonymous tickets store no user ID and no enrolment ID | Must |
| FR-08 | Server-side validation | Invalid input is rejected with a clear message | Must |

Programmes: Software Engineering, Digital Marketing, Advanced Digital Marketing, AI/ML and SE Certification.

Categories: Login/Registration, Fee and Payment, Batch and Session Link, Attendance, Project and Mentor, Certificate and Other.

### Module C: Ticket Tracking and Student Reply

| ID | Requirement | Acceptance criteria | Priority |
|---|---|---|---|
| FR-09 | Track by ticket ID | Shows subject, programme, category, priority, status and timeline; the description and reporter are not exposed; an unknown ID returns 404 | Must |
| FR-10 | Progress indicator | Displays Open, In Progress and Resolved (or Rejected) stages | Should |
| FR-11 | Student reply | When status is Waiting for Student, a reply of up to 500 characters is added to the history and the status changes to In Progress; otherwise 409 is returned | Should |

### Module D: Student Ticket List

| ID | Requirement | Acceptance criteria | Priority |
|---|---|---|---|
| FR-12 | My Tickets | A logged-in student sees their non-anonymous tickets, newest first, and can open any ticket for tracking | Should |

### Module E: Administrator Dashboard

| ID | Requirement | Acceptance criteria | Priority |
|---|---|---|---|
| FR-13 | Status counters | Counts of All, Open, In Progress, Waiting for Student, Resolved and Rejected tickets | Must |
| FR-14 | Filter and search | Filter by status, programme and category; search by ticket ID | Must |
| FR-15 | Ticket details | Shows description, programme, batch, enrolment ID and reporter (or Anonymous) | Must |
| FR-16 | Update ticket | Administrator sets status, priority and a note; the update is added to the history and the list refreshes without reloading the page | Must |

### Module F: Priority Suggestion

| ID | Requirement | Acceptance criteria | Priority |
|---|---|---|---|
| FR-17 | Rule-based priority | High for the Batch and Session Link category or for words such as urgent, deducted, failed, deadline and today; Low for the Other category or a subject ending with a question; otherwise Medium. The administrator can override the value | Could |

### Module G: Help Centre

| ID | Requirement | Acceptance criteria | Priority |
|---|---|---|---|
| FR-18 | FAQ page | Displays frequently asked questions in expandable sections | Could |

## 6. Ticket Lifecycle

| Status | Meaning | Set by |
|---|---|---|
| Open | Ticket received and awaiting review | System |
| In Progress | Under review or being worked on | Administrator, or system after a student reply |
| Waiting for Student | More information requested from the student | Administrator |
| Resolved | Problem solved | Administrator |
| Rejected | Request cannot be taken forward | Administrator |

## 7. Non-Functional Requirements

| ID | Category | Requirement |
|---|---|---|
| NFR-01 | Security | Passwords are hashed with salted PBKDF2-SHA256 (200,000 iterations); database queries are parameterised; administrator endpoints are protected by role checks |
| NFR-02 | Privacy | Anonymous tickets store no user or enrolment information; public tracking excludes the ticket description |
| NFR-03 | Usability | Responsive layout for desktop, tablet and mobile; visible focus states; animations are disabled for users who prefer reduced motion |
| NFR-04 | Data integrity | Input is validated with Pydantic models; status, priority, programme and category accept only defined values |
| NFR-05 | Maintainability | The frontend and backend are separate and communicate only through the REST API |
| NFR-06 | Traceability | Every status change is stored with a timestamp and note in the ticket history |

## 8. Technology Stack

**Frontend**

| Component | Technology | Purpose |
|---|---|---|
| Library | React 18 | Component-based user interface |
| Build tool | Vite 5 | Development server and production build |
| Language | JavaScript (JSX), HTML5, CSS3 | Application logic, markup and styling |
| State management | React hooks: useState, useEffect, useReducer | Local state and ticket list updates |
| API communication | Fetch API | Calls to the REST service |
| Session storage | Browser localStorage | Keeps the login session |

**Backend**

| Component | Technology | Purpose |
|---|---|---|
| Language | Python 3 | Server-side logic |
| Framework | FastAPI | REST API with automatic documentation at /docs |
| Server | Uvicorn | ASGI application server |
| Validation | Pydantic | Request validation and typed models |
| Security | hashlib, hmac, secrets | Password hashing and session token generation |

**Database**

| Component | Technology | Purpose |
|---|---|---|
| Database | SQLite | Persistent storage in a single file |
| Access layer | Python sqlite3 module | Parameterised queries |

**Development tools**

| Tool | Use |
|---|---|
| Visual Studio Code | Code editor |
| npm and pip | Package management |
| Git and GitHub | Version control and hosting |

## 9. System Architecture

The system follows a three-layer client-server design.

| Layer | Description |
|---|---|
| Presentation | React single-page application running in the browser, with pages for reporting, tracking, help, login, student tickets and the administrator dashboard |
| Application | FastAPI service exposing JSON endpoints under /api, responsible for validation, authentication, priority rules and ticket history |
| Data | SQLite database with users, sessions, tickets and history tables |

During development the Vite server forwards all /api requests to the FastAPI service running on port 8000.

## 10. Database Design

**users**

| Column | Type | Description |
|---|---|---|
| id | Integer | Primary key |
| email | Text | Unique login email |
| salt | Text | Random salt for the password hash |
| pw | Text | PBKDF2-SHA256 password hash |
| role | Text | citizen or admin |

**sessions**

| Column | Type | Description |
|---|---|---|
| token | Text | Primary key, random session token |
| user_id | Integer | Owner of the session |

**tickets**

| Column | Type | Description |
|---|---|---|
| code | Text | Primary key, ticket ID (MPI-YYYYMMDD-XXXXXXXX) |
| user_id | Integer | Reporter; empty for anonymous tickets |
| programme | Text | Internship programme |
| batch | Text | Batch name (optional) |
| enrolment | Text | Enrolment ID (optional, empty if anonymous) |
| subject | Text | Short title |
| description | Text | Full description |
| category | Text | Problem category |
| priority | Text | Low, Medium or High |
| status | Text | Current status |
| created, updated | Text | UTC timestamps |

**history**

| Column | Type | Description |
|---|---|---|
| id | Integer | Primary key |
| code | Text | Related ticket ID |
| status | Text | Status at that point |
| note | Text | Administrator note or student reply |
| at | Text | UTC timestamp |

## 11. Assumptions, Constraints and Risks

| Item | Description |
|---|---|
| Assumption | Students have a modern web browser and internet access |
| Assumption | A single administrator account is sufficient for the current scope |
| Constraint | SQLite is suitable for a prototype and small user base only |
| Risk | Anyone who holds a ticket ID can view its history and reply to it, so IDs must be kept private |
| Risk | Session tokens do not expire in this version |
| Risk | Anonymous submission without rate limiting may attract spam |
| Risk | Priority rules are keyword based and can misjudge a ticket, which is why the administrator can override them |

## 12. Future Enhancements

- Email or SMS notification on status change
- File attachments such as payment screenshots
- Token expiry, rate limiting and HTTPS deployment
- Migration to PostgreSQL for production use
- Multiple administrator roles with assignment of tickets
- Trained classification model for category and priority prediction

## 13. Acceptance Criteria

1. A guest can raise a ticket, receive a unique ID and track it.
2. A logged-in student can raise a ticket under their account or anonymously and see their own tickets.
3. A non-administrator cannot access administrator endpoints.
4. An administrator can filter, search and update tickets, and the update appears on the tracking page.
5. A student reply moves a ticket from Waiting for Student back to In Progress.
6. Invalid input is rejected with a clear message.
