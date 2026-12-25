# webtech-gruppe2
## Setup für Teammitglieder
```bash
git clone https://github.com/pintere6/webtech-gruppe2.git
git switch -c <featurename>
```

## Hochpushen
Wichtig bitte nicht direkt ins Main pushen
```bash
git switch -c <featurname>
git add .
git commit -m 'sinnvolle Message'
git push
```
Wenn man wieder auf das Repository online geht müsste ein Feld mit Pull-Requests auftauchen. Bitte dann irgendwen anderes zumm Durchschauen assignen und Pull-Request abschicken. Der der Assigned ist muss den Code durchschauen und freigeben, dann wird es erst ins Main gepusht

## Docker installieren
```bash
sudo apt install docker.io
sudo apt install docker-compose-v2
```

## Rootless Docker
```bash
sudo usermod -aG docker $USER
newgrp docker
```

## JWT Configuration

Generiere vor dem Start der Anwendung einmalig ein JWT-Secret, indem Sie im Stammverzeichnis folgenden Befehl ausführen:
```bash
node -e "require('fs').writeFileSync('.env.local', 'JWT_SECRET=' + require('crypto').randomBytes(64).toString('hex'), {flag: 'wx'})"
```

## HTTPS Setup
Erstelle vor dem Start einmalig einen ssl Ordner und führe folgenden Befehl darin aus:
```bash
openssl req -x509 -newkey rsa:4096 -keyout key.pem -out cert.pem -sha256 -days 365 -nodes
```
Anschließend noch in die `hosts` Datei des Betriebssystem einen neuen Eintrag für `webtech_gruppe2.at` erstellen. IP wäre die wo der Containerstack läuft.


## Container starten
```bash
docker compose down -v # Um alte daten zu löschen
docker compose up # Neue DB Daten einspielen 

# Nur machen, wenn configs sich geändert haben (z.B. package.json)
docker compose up --build # Neu builden
```

## Alte Builds entfernen
```bash
docker builder prune
```

## Info zu Angula fetch Anweisung
Als Urlbasis `/api` nutzen. Beipsiel steht in `frontend/src/app/app.ts` drin. Wichtig für den fetch zum Backend Container ist die `frontend/proxy.conf.json` Datei

## Database Schema
![Database Schema](planning/database.drawio.svg)
Standard User Passwords and Security Questions
  - elpinter@edu.aau.at:password2:Wie lautet der Name Ihres ersten Haustiers?:Bello
  - danielmay@edu.aau.at:password1:In welcher Stadt wurden Sie geboren?:Graz
  - jhautz@edu.aau.at:password3:Wie lautet der Name Ihres ersten Haustiers?:IDK

## Backend Routes

| Method | Endpoint                            | Description                                                                        |
| ------ | ----------------------------------- | ---------------------------------------------------------------------------------- |
| POST   | `/users/login`                      | user login                                                                         |
| POST   | `/users`                            | create user + addresse                                                             |
| GET    | `/users`                            | get users for managers                                                             |
| GET    | `/security-questions`               | get security questions                                                             |
| GET    | `/users/security-questions`         | get user id and assigned security question by email                                |
| GET    | `/users/:id`                        | get user info                                                                      |
| PUT    | `/users/:id`                        | update user info                                                                   |
| PATCH  | `/users/:id`                        | check answer, change password. answer hash in request body                         |
| PATCH  | `/users/role/:id`                   | manager can update role from users                                                 |
| POST   | `/services`                         | create service                                                                     |
| GET    | `/services`                         | get all services                                                                   |
| GET    | `/services/owner/:ownerID`          | get all services by an owner                                                       |
| PUT    | `/services/:id`                     | update services                                                                    |
| DELETE | `/services/:id`                     | delete services, set refs to null                                                  |
| GET    | `/services/recommended/:clientID`   | get top 5 service recommendations for a client based on ratings and ticket history |
| GET    | `/categories`                       | get all service categories                                                         |
| POST   | `/tickets`                          | create ticket + history entry                                                      |
| GET    | `/tickets/client/:clientID`         | get all tickets from a client                                                      |
| GET    | `/tickets/assignee/:assigneeID`     | get all tickets which is assigned to a service owner                               |
| PATCH  | `/tickets/:id/:state`               | update ticket state                                                                |
| PATCH  | `/tickets/assigning/:id`            | assigns or unassigns ticket                                                        |
| DELETE | `/tickets/assignee/:ticketID`       | set a ticket's assignee to NULL                                                    |
| GET    | `/tickets/history/:id`              | get full ticket history                                                            |
| GET    | `/tickets/workload/:assigneeID`     | count the tickets with a certain assigned id, grouped by ticket status             |
| GET    | `/tickets/news/:assigneeID/:amount` | get the last n ticket_status_change entries related to a service owner             |
| GET    | `/tickets/:ticketID`                | get a singular ticket with a specific ID                                           |
| GET    | `/worklogs/:ticketID`               | get the log for a specific ticket                                                  |
| POST   | `/worklogs`                         | create work log                                                                    |
| POST   | `/ratings/:service`                 | create rating                                                                      |
| PUT    | `/worklogs`                         | update work log                                                                    |
| GET    | `/ratings/:service`                 | get all ratings for a service                                                      |


## Projekt 
### Common Functionalities
All team members share responsibility for the shared foundation used by every role. It contributes **20%** to the project grade.

| Feature | Description |
| :--- | :--- |
| **User Registration & Authentication** | Email + password sign-up, password reset, basic profile fields. Role-based UI routing – No distinction between roles at login – different user credentials grant access to the appropriate UI based on the user’s role. |
| **Profile Management** | Users can edit personal data and change passwords. |
| **Responsive UI** | Layout adapts to smartphones, tablets, and desktops. |
| **Security Basics** | Prepared statements / parameterized queries, input validation and sanitization, proper authorization checks, no exposure of sensitive data, and other concepts taught in the lectures. |
| **Database Layer** | SQL schema design and seed data (sample services, tickets, users, ratings). |
| **REST API** | CRUD endpoints for the main entities (users, services, tickets, ratings, reports), JWT-based authentication, and proper HTTP status codes. |
| **Shared UI Components** | Navigation bar, user notifications, loading screens, user information, error handling dialogs. |

### Rollen
Groups with 3 students – Implement the following roles and still deliver a fully functional
system:
-  Client (Pinter)
-  Manager (Hautz)
-  Service Owner (Mayer)

#### Manager Module
- **Dashboard**
    - Overview cards/charts: total tickets, open vs. resolved, tickets by status, service usage counts.
    - Recently updated tickets.
- **Service Catalog Management**
    - Create, edit, and delete service categories and services (name, description, price/fee or SLA tier).
    - Toggle service availability and visibility.
- **Ticket Creation & Triage**
    - Create tickets (e.g., on behalf of a client, or for internal issues).
    - Set initial priority/severity and service.
    - Assign/unassign tickets to a service owner, or leave them in an “unassigned” pool.

#### Client Module
- **Service Browsing**
    - Search and filter services by category, rating, price, availability, or proximity/coverage.
    - View service details: description, terms, price/fee, average rating, recent reviews.
- **Request Service / Open Ticket**
    - Create a ticket: select service, describe the issue, choose urgency.
- **Ticket Tracking & Actions**
    - View own tickets with status updates and history/logs.
    - Receive updates as statuses change (statuses follow the unified ticket state machine, see 11.1 Ticket State Machine).
    - Cancel tickets in NEW state before assignment (with reason).
    - Reopen tickets in RESOLVED state (with reason).
    - Submit rating and written review for RESOLVED tickets.

#### Service Owner Module
- **Personal Dashboard** 
    - Display an overview of assigned tickets, including open, in-progress, and resolved tickets.
    - Display recently assigned or recently updated tickets.
    - Display one simple statistic or chart related to the service owner’s workload.
- **Ticket Inbox**
    - View assigned tickets.
    - Filter tickets by status, priority, service, or area.
    - Accept or reject assigned tickets.
- **Ticket Processing**
    - Change the ticket status according to the unified ticket state machine, see 11.1 Ticket State Machine.
    - Record information such as internal notes, time spent, and materials used.
    - Add a resolution summary when resolving a ticket.
    - Create, edit, and delete timestamped work-log entries.
 
### Addendum

#### Ticket State Machine
**Required:** All modules must use these six statuses for tickets:

| State | Meaning | Who |
| :--- | :--- | :--- |
| `NEW` | Unassigned ticket | Manager (assign/reject), Client (cancel) |
| `ASSIGNED` | Service Owner assigned | Service Owner (start/unclaim), Manager (reassign/unassign) |
| `IN_PROGRESS` | Work ongoing | Service Owner (resolve/pause/escalate) |
| `ON_HOLD` | Paused | Service Owner (resume/close) |
| `RESOLVED` | Done, awaiting confirmation | Client (close/reopen) |
| `CLOSED` | Terminal state | None |

#### Valid Transitions (`From → To (action)`)
* `NEW` → `ASSIGNED` (assign), `CLOSED` (reject/cancel)
* `ASSIGNED` → `IN_PROGRESS` (start), `NEW` (unassign/unclaim), `ON_HOLD`, `CLOSED`
* `IN_PROGRESS` → `RESOLVED` (complete), `ON_HOLD`, `ASSIGNED` (escalate\*), `CLOSED`
* `ON_HOLD` → `IN_PROGRESS`, `CLOSED`
* `RESOLVED` → `CLOSED`, `IN_PROGRESS` (reopen)
* `CLOSED` → *(none)*

> \* *Escalate returns ticket to `ASSIGNED` for reassignment — not a separate state.*

#### Implementation Requirements
* **Database:** Constraint limiting status to six values.
* **Backend:** Validate every transition; invalid = `HTTP 409`.
* **Frontend:** Read status from backend; no hardcoded values client-side.
