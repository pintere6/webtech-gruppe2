CREATE DATABASE ticketSystem;
\c ticketsystem
ALTER DATABASE ticketSystem SET timezone TO 'Europe/Vienna';

-- Enums
CREATE TYPE states AS ENUM ('NEW', 'ASSIGNED', 'IN_PROGRESS', 'ON_HOLD', 'RESOLVED', 'CLOSED');
CREATE TYPE priorities AS ENUM ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL');
CREATE TYPE roles AS ENUM ('CLIENT', 'MANAGER', 'SERVICE_OWNER');

-- TABLEs
CREATE TABLE address (
    id SERIAL PRIMARY KEY,
    country VARCHAR(2) NOT NULL,
    province VARCHAR(100) NOT NULL,
    plz INT NOT NULL,
    city VARCHAR(50) NOT NULL,
    street VARCHAR(100) NOT NULL,
    house_nr VARCHAR(5) NOT NULL,
    room_nr VARCHAR(10),
    floor INT
);

CREATE TABLE security_question (
    id SERIAL PRIMARY KEY,
    question_TEXT TEXT NOT NULL
);

CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    email VARCHAR(100) UNIQUE NOT NULL,
    hashed_pw VARCHAR(255) NOT NULL, 
    role roles NOT NULL DEFAULT 'CLIENT',
    created_at BIGINT NOT NULL DEFAULT (EXTRACT(EPOCH FROM now()) * 1000)::BIGINT,
    firstname VARCHAR(100) NOT NULL,
    lastname VARCHAR(100) NOT NULL,
    address_id INT,
    CONSTRAINT fk_address
        FOREIGN KEY (address_id)
        REFERENCES address (id)
        ON DELETE SET NULL
);

CREATE TABLE service_category (
    id SERIAL PRIMARY KEY, 
    title VARCHAR(100) NOT NULL UNIQUE,
    description TEXT
);


CREATE TABLE user_question (
    user_id INT NOT NULL,
    question_id INT NOT NULL,
    correct_answer VARCHAR(255) NOT NULL,
    PRIMARY KEY (user_id, question_id),
    CONSTRAINT fk_uq_user
        FOREIGN KEY (user_id)
        REFERENCES users (id)
        ON DELETE CASCADE,
    CONSTRAINT fk_uq_question
        FOREIGN KEY (question_id)
        REFERENCES security_question (id)
        ON DELETE RESTRICT
);

CREATE TABLE service (
    id SERIAL PRIMARY KEY,
    owner_id INT NOT NULL,
    category_id INT,
    name VARCHAR(150) NOT NULL,
    description TEXT NOT NULL,
    terms TEXT,
    priority priorities NOT NULL DEFAULT 'LOW',
    price decimal(10, 2) NOT NULL,
    available boolean NOT NULL DEFAULT true,
    visible boolean NOT NULL DEFAULT true,
    created_at BIGINT NOT NULL DEFAULT (EXTRACT(EPOCH FROM now()) * 1000)::BIGINT,
    CONSTRAINT fk_service_owner
        FOREIGN KEY (owner_id)
        REFERENCES users (id)
        ON DELETE RESTRICT,
    CONSTRAINT fk_service_category
        FOREIGN KEY (category_id)
        REFERENCES service_category (id)
        ON DELETE SET NULL
);

CREATE TABLE ticket (
    id SERIAL PRIMARY KEY,
    service_id INT,
    client_id INT,
    assigned_id INT DEFAULT NULL,
    title VARCHAR(200) NOT NULL,
    description TEXT NOT NULL,
    priority priorities NOT NULL DEFAULT 'LOW',
    status states NOT NULL DEFAULT 'NEW',
    reason TEXT,
    resolve_summary TEXT,
    created_at BIGINT NOT NULL DEFAULT (EXTRACT(EPOCH FROM now()) * 1000)::BIGINT,
    updated_at BIGINT NOT NULL DEFAULT (EXTRACT(EPOCH FROM now()) * 1000)::BIGINT,
    CONSTRAINT fk_ticket_service
        FOREIGN KEY (service_id)
        REFERENCES service (id)
        ON DELETE SET NULL,
    CONSTRAINT fk_ticket_client
        FOREIGN KEY (client_id)
        REFERENCES users (id)
        ON DELETE SET NULL,
    CONSTRAINT fk_ticket_assignee
        FOREIGN KEY (assigned_id)
        REFERENCES users (id)
        ON DELETE SET NULL
);

CREATE TABLE ticket_state_change (
    id SERIAL PRIMARY KEY,
    ticket_id INT NOT NULL,
    changed_by_id INT,
    old_status states NOT NULL,
    new_status states NOT NULL,
    notes TEXT,
    updated_at BIGINT NOT NULL DEFAULT (EXTRACT(EPOCH FROM now()) * 1000)::BIGINT,
    CONSTRAINT fk_tsc_ticket
        FOREIGN KEY (ticket_id)
        REFERENCES ticket (id)
        ON DELETE RESTRICT,
    CONSTRAINT fk_tsc_user
        FOREIGN KEY (changed_by_id)
        REFERENCES users (id)
        ON DELETE SET NULL
);

CREATE TABLE work_log (
    id SERIAL PRIMARY KEY,
    ticket_id INT NOT NULL,
    time_spent decimal(10,2) NOT NULL,
    material TEXT,
    updated_at BIGINT NOT NULL DEFAULT (EXTRACT(EPOCH FROM now()) * 1000)::BIGINT,
    CONSTRAINT fk_worklog_ticket
        FOREIGN KEY (ticket_id)
        REFERENCES ticket (id)
        ON DELETE RESTRICT
);

CREATE TABLE rating (
    service_id INT NOT NULL,
    client_id INT NOT NULL,
    ticket_id INT NOT NULL,
    rating INT NOT NULL check (rating >= 1 and rating <= 5),
    message TEXT,
    created_at BIGINT NOT NULL DEFAULT (EXTRACT(EPOCH FROM now()) * 1000)::BIGINT,
    PRIMARY KEY (service_id, client_id, ticket_id),
    CONSTRAINT fk_rating_service
        FOREIGN KEY (service_id)
        REFERENCES service (id)
        ON DELETE CASCADE,
    CONSTRAINT fk_rating_client
        FOREIGN KEY (client_id)
        REFERENCES users (id)
        ON DELETE CASCADE,
    CONSTRAINT fk_rating_ticket
        FOREIGN KEY (ticket_id)
        REFERENCES ticket (id)
        ON DELETE SET NULL
);
-- 1. address
INSERT INTO address (country, province, plz, city, street, house_nr, room_nr, floor) VALUES
('AT', 'Carinthia', 9581, 'Ledenitzen', 'Mittagskogelweg', '12', NULL, NULL),
('AT', 'Carinthia', 9500, 'Spital', 'Spittalerstraße', '10', NULL, 1),
('AT', 'Carinthia', 8000, 'Sample City', 'St. Martin Straße', '30', NULL, NULL);


-- 2. security_question
INSERT INTO security_question (question_TEXT) VALUES
('What was the name of your first pet?'),
('In which city were you born?'),
('What was the name of your elementary school?'),
('What is the name of the street where you grew up?'),
('What was your childhood nickname?');

-- 3. users (1 Client, 1 Serviceowner)
INSERT INTO users (email, hashed_pw, role, firstname, lastname, address_id) VALUES
('elpinter@edu.aau.at', '$argon2id$v=19$m=65536,t=3,p=4$6f0of4Q8g5/1tzGjV/zfKw$ct+2OE923/R7LYaET1QfciYsSxR8Xxk3m/LPkDoJJNo', 'CLIENT', 'Elias', 'Pinter', 1),
('danielmay@edu.aau.at', '$argon2id$v=19$m=65536,t=3,p=4$bPqzymK/vLuxjFcALhxV3A$uSts5RjF3WRYi55aHbAw63PBUoeKfEVx1hhgC+12Z7I', 'SERVICE_OWNER', 'Daniel', 'Mayer', 2),
('jhautz@edu.aau.at', '$argon2id$v=19$m=65536,t=3,p=4$gzz3K9qm5VtZ93OZpPixEw$cWbDjCFkfj8W2x5m9OUo5rilDonG7gquK1IusAMSRT0', 'MANAGER', 'Jessica', 'Hautz', 3);


-- 4. service_category
INSERT INTO service_category (title, description) VALUES
('IT Support', 'Help with hardware and software issues'),
('Building Services', 'Maintenance, repairs, and facility services');

-- 5. user_question
INSERT INTO user_question (user_id, question_id, correct_answer) VALUES
(1, 1, '$argon2id$v=19$m=65536,t=3,p=4$SfS/EbtHiWG6aM/0yue/nA$80ZQl7vAcrW0K/98SHYd0hjFGAYLNYkRccN/3RbDUBU'),
(2, 2, '$argon2id$v=19$m=65536,t=3,p=4$rKJfs0zuQJZap/I+HPislA$0KbDQtZa6CN+Bta6/K981fpg1Mgxi3lz2HLJLhhz4DI'), 
(3, 1, '$argon2id$v=19$m=65536,t=3,p=4$GV8yIeeBNjutDik43Z1DGg$ZAA+TqTp6ABT2sZIpsldF7BFPXrLwK0IEGSApS2JKrQ');

-- 6. service (erstellt von Serviceowner mit id = 2)
INSERT INTO service (owner_id, category_id, terms, name, description, price, available, visible, priority) VALUES
(2, 1, 'Provide device and account details upfront. Active network required for VPN.', 'Workstation Setup', 'Complete setup of a laptop, monitors, and VPN access', 89.90, true, true, 'HIGH'),
(2, 1, 'Have Microsoft account credentials ready. Licenses not included.', 'Microsoft Office Help', 'Help with Microsoft Office applications', 10.90, true, true, 'LOW'),
(2, 1, 'Describe the issue and share your Windows version. Restart may be required.', 'Windows Support', 'Help with Windows issues', 15.00, true, true, 'LOW'),
(2, 1, 'Access to verification email required. License fees not included.', 'Microsoft Account Setup', 'Set up a Microsoft account for Windows and Office', 28.95, true, true, 'MEDIUM'),
(2, 1, 'ID required. Replacement cards issued to authorized holders only.', 'Access Card Service', 'Replace chip-card locks and issue new access cards', 70.00, true, true, 'CRITICAL'),
(2, 1, 'Specify bulb type and ensure safe access. Special bulbs cost extra.', 'Light Bulb Replacement', 'Replace light bulbs', 1.99, true, true, 'LOW'),
(2, 2, 'Ensure clear access to the unit. Replacement parts billed separately.', 'Air Conditioning Maintenance', 'Annual inspection and filter cleaning for office rooms', 149.00, true, true, 'MEDIUM');

-- 7. ticket (erstellt von Client mit id = 1)
INSERT INTO ticket (service_id, client_id, assigned_id, title, description, priority, status, reason, resolve_summary) VALUES
(1, 1, 2, 'VPN connection keeps dropping', 'Since the latest update, the VPN client disconnects every 10 minutes.', 'HIGH', 'IN_PROGRESS', NULL, NULL),
(2, 1, 2, 'Word is not working', 'Microsoft Word fails to open documents.', 'LOW', 'RESOLVED', NULL, 'Repaired the Office installation and confirmed that documents open correctly.'),
(2, 1, 2, 'Word stopped working again', 'Microsoft Word closes unexpectedly when opening a document.', 'MEDIUM', 'ON_HOLD', NULL, NULL),
(2, 1, 2, 'PowerPoint presentation is corrupted', 'PowerPoint reports that presentation_final_v2.pptx is corrupted.', 'MEDIUM', 'CLOSED', NULL, 'Recovered the presentation from the latest available backup.'),
(5, 1, 2, 'Lost access card', 'I misplaced my access card.', 'HIGH', 'IN_PROGRESS', NULL, NULL),
(6, 1, 2, 'The office light is out', 'The bulb is broken. I only wanted dark mode in Word, not in my office!', 'HIGH', 'ASSIGNED', NULL, NULL),
(7, 1, 2, 'Meeting room air conditioner is not cooling', 'The unit is running, but only warm air is coming out.', 'MEDIUM', 'CLOSED', NULL, 'Cooling was restored after cleaning the filter.'),
(7, 1, NULL, 'Meeting room air conditioner is not cooling again', 'The unit is running, but only warm air is coming out.', 'MEDIUM', 'NEW', NULL, NULL);


-- 8. ticket_state_change
INSERT INTO ticket_state_change(ticket_id, changed_by_id, old_status, new_status, notes, updated_at) VALUES
(1, 1, 'NEW', 'NEW', 'Ticket created and awaiting assignment.', (EXTRACT(EPOCH FROM now()) * 1000)::BIGINT + 1),
(1, 3, 'NEW', 'ASSIGNED', 'Ticket assigned to the service owner.', (EXTRACT(EPOCH FROM now()) * 1000)::BIGINT + 2),
(1, 2, 'ASSIGNED', 'IN_PROGRESS', 'Started analyzing the connection logs.', (EXTRACT(EPOCH FROM now()) * 1000)::BIGINT + 3),
(2, 3, 'NEW', 'NEW', 'Ticket created and awaiting assignment.', (EXTRACT(EPOCH FROM now()) * 1000)::BIGINT + 4),
(2, 3, 'NEW', 'ASSIGNED', 'Ticket assigned to the service owner.', (EXTRACT(EPOCH FROM now()) * 1000)::BIGINT + 5),
(2, 2, 'ASSIGNED', 'IN_PROGRESS', 'Started troubleshooting the Office installation.', (EXTRACT(EPOCH FROM now()) * 1000)::BIGINT + 6),
(2, 2, 'IN_PROGRESS', 'RESOLVED', 'Repaired the Office installation and verified that it works.', (EXTRACT(EPOCH FROM now()) * 1000)::BIGINT + 7),
(3, 1, 'NEW', 'NEW', 'Ticket created and awaiting assignment.', (EXTRACT(EPOCH FROM now()) * 1000)::BIGINT + 8),
(3, 3, 'NEW', 'ASSIGNED', 'Ticket assigned to the service owner.', (EXTRACT(EPOCH FROM now()) * 1000)::BIGINT + 9),
(3, 2, 'ASSIGNED', 'IN_PROGRESS', 'Started investigating the repeated application failure.', (EXTRACT(EPOCH FROM now()) * 1000)::BIGINT + 10),
(3, 2, 'IN_PROGRESS', 'ON_HOLD', 'Paused troubleshooting while waiting for the client to provide more details.', (EXTRACT(EPOCH FROM now()) * 1000)::BIGINT + 11),
(4, 1, 'NEW', 'NEW', 'Ticket created and awaiting assignment.', (EXTRACT(EPOCH FROM now()) * 1000)::BIGINT + 12),
(4, 3, 'NEW', 'ASSIGNED', 'Ticket assigned to the service owner.', (EXTRACT(EPOCH FROM now()) * 1000)::BIGINT + 13),
(4, 2, 'ASSIGNED', 'IN_PROGRESS', 'Started recovery and validation of the presentation file.', (EXTRACT(EPOCH FROM now()) * 1000)::BIGINT + 14),
(4, 2, 'IN_PROGRESS', 'RESOLVED', 'Recovered the presentation from the latest available backup.', (EXTRACT(EPOCH FROM now()) * 1000)::BIGINT + 15),
(4, 3, 'RESOLVED', 'CLOSED', 'Client confirmed the file was recovered; ticket closed.', (EXTRACT(EPOCH FROM now()) * 1000)::BIGINT + 16),
(5, 1, 'NEW', 'NEW', 'Ticket created and awaiting assignment.', (EXTRACT(EPOCH FROM now()) * 1000)::BIGINT + 17),
(5, 3, 'NEW', 'ASSIGNED', 'Ticket assigned to the service owner.', (EXTRACT(EPOCH FROM now()) * 1000)::BIGINT + 18),
(5, 2, 'ASSIGNED', 'IN_PROGRESS', 'Started verifying access-card ownership before issuing a replacement.', (EXTRACT(EPOCH FROM now()) * 1000)::BIGINT + 19),
(6, 1, 'NEW', 'NEW', 'Ticket created and awaiting assignment.', (EXTRACT(EPOCH FROM now()) * 1000)::BIGINT + 20),
(6, 3, 'NEW', 'ASSIGNED', 'Ticket assigned to the service owner.', (EXTRACT(EPOCH FROM now()) * 1000)::BIGINT + 21),
(7, 3, 'NEW', 'NEW', 'Ticket created and awaiting assignment.', (EXTRACT(EPOCH FROM now()) * 1000)::BIGINT + 22),
(7, 3, 'NEW', 'ASSIGNED', 'Ticket assigned to the service owner.', (EXTRACT(EPOCH FROM now()) * 1000)::BIGINT + 23),
(7, 2, 'ASSIGNED', 'IN_PROGRESS', 'Started inspecting the air conditioning unit.', (EXTRACT(EPOCH FROM now()) * 1000)::BIGINT + 24),
(7, 2, 'IN_PROGRESS', 'RESOLVED', 'Cleaned the filter and verified that cooling was restored.', (EXTRACT(EPOCH FROM now()) * 1000)::BIGINT + 25),
(7, 3, 'RESOLVED', 'CLOSED', 'Client confirmed the resolve; ticket closed.', (EXTRACT(EPOCH FROM now()) * 1000)::BIGINT + 26),
(8, 1, 'NEW', 'NEW', 'Ticket created and awaiting assignment.', (EXTRACT(EPOCH FROM now()) * 1000)::BIGINT + 27);


-- 9. work_log
INSERT INTO work_log (ticket_id, time_spent, material) VALUES
(1, 2, 'No hardware required; adjusted the software configuration.'),
(2, 5, 'One type B replacement filter and 500 ml of R32 refrigerant.');

-- 10. rating (Client id = 1 bewertet beide Services)
INSERT INTO rating (ticket_id, service_id, client_id, rating, message) VALUES
(1,1, 1, 4, 'Very quick response; the issue is already being actively investigated.'),
(2,2, 1, 5, 'Excellent service! The technician arrived on time and everything is working perfectly again.');
