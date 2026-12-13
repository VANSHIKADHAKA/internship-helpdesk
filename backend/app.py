import os, sqlite3, secrets, hashlib, hmac
from datetime import datetime, timezone
from typing import Literal, Optional
from fastapi import FastAPI, HTTPException, Header, Depends
from pydantic import BaseModel, Field

DB = os.getenv("DB_PATH", "helpdesk.db")
Status = Literal["Open", "In Progress", "Waiting for Student", "Resolved", "Rejected"]
Priority = Literal["Low", "Medium", "High"]
app = FastAPI(title="Internship Help Desk API")

def db():
    c = sqlite3.connect(DB, check_same_thread=False)
    c.row_factory = sqlite3.Row
    try:
        yield c
        c.commit()
    finally:
        c.close()

def now(): return datetime.now(timezone.utc).isoformat(timespec="seconds")
def hashpw(p, salt): return hashlib.pbkdf2_hmac("sha256", p.encode(), bytes.fromhex(salt), 200_000).hex()

def add_user(c, email, pw, role):
    salt = secrets.token_hex(16)
    c.execute("INSERT INTO users(email,salt,pw,role) VALUES(?,?,?,?)", (email, salt, hashpw(pw, salt), role))

def init():
    c = sqlite3.connect(DB)
    c.executescript("""
    CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY, email TEXT UNIQUE, salt TEXT, pw TEXT, role TEXT);
    CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY, user_id INTEGER);
    CREATE TABLE IF NOT EXISTS tickets(code TEXT PRIMARY KEY, user_id INTEGER, programme TEXT, batch TEXT, enrolment TEXT, subject TEXT,
      description TEXT, category TEXT, priority TEXT, status TEXT, created TEXT, updated TEXT);
    CREATE TABLE IF NOT EXISTS history(id INTEGER PRIMARY KEY, code TEXT, status TEXT, note TEXT, at TEXT);""")
    email = os.getenv("ADMIN_EMAIL", "admin@example.com")
    if not c.execute("SELECT 1 FROM users WHERE role='admin'").fetchone():
        pw = os.getenv("ADMIN_PASSWORD") or secrets.token_urlsafe(9)
        add_user(c, email, pw, "admin")
        print(f"Admin created: {email} / {pw}")
    c.commit(); c.close()
init()

def current_user(authorization: Optional[str] = Header(None), c=Depends(db)):
    if not authorization: return None
    u = c.execute("SELECT u.* FROM users u JOIN sessions s ON s.user_id=u.id WHERE s.token=?",
                  (authorization.removeprefix("Bearer "),)).fetchone()
    if not u: raise HTTPException(401, "Session expired, please log in again")
    return u

def require_user(u=Depends(current_user)):
    if not u: raise HTTPException(401, "Login required")
    return u

def require_admin(u=Depends(require_user)):
    if u["role"] != "admin": raise HTTPException(403, "Admin only")
    return u

class Creds(BaseModel):
    email: str = Field(pattern=r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
    password: str = Field(min_length=6)

class NewTicket(BaseModel):
    programme: Literal["Software Engineering", "Digital Marketing", "Advanced Digital Marketing", "AI/ML", "SE Certification"]
    category: Literal["Login/Registration", "Fee and Payment", "Batch and Session Link", "Attendance", "Project and Mentor", "Certificate", "Other"]
    subject: str = Field(min_length=5, max_length=120)
    description: str = Field(min_length=10, max_length=2000)
    batch: str = Field("", max_length=60)
    enrolment: str = Field("", max_length=40)
    anonymous: bool = False

class Update(BaseModel):
    status: Status
    priority: Priority
    note: str = Field("", max_length=500)

# Optional enhancement: transparent priority rules (admin can override)
def priority(category, text):
    t = text.lower()
    if category == "Batch and Session Link" or any(w in t for w in ("urgent", "deducted", "failed", "deadline", "today")):
        return "High"
    return "Low" if category == "Other" or t.rstrip().endswith("?") else "Medium"

def session(c, u):
    token = secrets.token_urlsafe(32)
    c.execute("INSERT INTO sessions VALUES(?,?)", (token, u["id"]))
    return {"token": token, "email": u["email"], "role": u["role"]}

@app.post("/api/auth/register", status_code=201)
def register(b: Creds, c=Depends(db)):
    try: add_user(c, b.email.lower(), b.password, "citizen")
    except sqlite3.IntegrityError: raise HTTPException(409, "Email already registered")
    return session(c, c.execute("SELECT * FROM users WHERE email=?", (b.email.lower(),)).fetchone())

@app.post("/api/auth/login")
def login(b: Creds, c=Depends(db)):
    u = c.execute("SELECT * FROM users WHERE email=?", (b.email.lower(),)).fetchone()
    if not u or not hmac.compare_digest(u["pw"], hashpw(b.password, u["salt"])):
        raise HTTPException(401, "Wrong email or password")
    return session(c, u)

@app.post("/api/tickets", status_code=201)
def create(b: NewTicket, u=Depends(current_user), c=Depends(db)):
    code = f"MPI-{datetime.now():%Y%m%d}-{secrets.token_hex(4).upper()}"
    anon = b.anonymous or not u
    t = now()
    c.execute("INSERT INTO tickets VALUES(?,?,?,?,?,?,?,?,?,?,?,?)",
              (code, None if anon else u["id"], b.programme, b.batch, "" if anon else b.enrolment,
               b.subject, b.description, b.category, priority(b.category, f"{b.subject} {b.description}"), "Open", t, t))
    c.execute("INSERT INTO history(code,status,note,at) VALUES(?,?,?,?)", (code, "Open", "Ticket received", t))
    return {"code": code}

@app.get("/api/tickets/{code}")
def track(code: str, c=Depends(db)):
    r = c.execute("SELECT code,programme,subject,category,priority,status,created FROM tickets WHERE code=?",
                  (code.strip().upper(),)).fetchone()
    if not r: raise HTTPException(404, "No ticket with that ID")
    h = c.execute("SELECT status,note,at FROM history WHERE code=? ORDER BY id", (r["code"],)).fetchall()
    return {**dict(r), "history": [dict(x) for x in h]}

class Reply(BaseModel):
    message: str = Field(min_length=2, max_length=500)

@app.post("/api/tickets/{code}/reply")
def reply(code: str, b: Reply, c=Depends(db)):
    t, code = now(), code.strip().upper()
    n = c.execute("UPDATE tickets SET status='In Progress',updated=? WHERE code=? AND status='Waiting for Student'", (t, code)).rowcount
    if not n: raise HTTPException(409, "This ticket is not waiting for a reply")
    c.execute("INSERT INTO history(code,status,note,at) VALUES(?,?,?,?)", (code, "In Progress", "Student: " + b.message, t))
    return {"code": code}

@app.get("/api/my/tickets")
def mine(u=Depends(require_user), c=Depends(db)):
    return [dict(r) for r in c.execute("SELECT * FROM tickets WHERE user_id=? ORDER BY created DESC", (u["id"],))]

@app.get("/api/admin/tickets")
def all_tickets(u=Depends(require_admin), c=Depends(db)):
    q = "SELECT t.*, COALESCE(u.email,'Anonymous') reporter FROM tickets t LEFT JOIN users u ON u.id=t.user_id ORDER BY created DESC"
    return [dict(r) for r in c.execute(q)]

@app.patch("/api/admin/tickets/{code}")
def update(code: str, b: Update, u=Depends(require_admin), c=Depends(db)):
    t = now()
    n = c.execute("UPDATE tickets SET status=?,priority=?,updated=? WHERE code=?", (b.status, b.priority, t, code)).rowcount
    if not n: raise HTTPException(404, "Ticket not found")
    c.execute("INSERT INTO history(code,status,note,at) VALUES(?,?,?,?)", (code, b.status, b.note, t))
    return {"code": code, "status": b.status, "priority": b.priority, "updated": t}
