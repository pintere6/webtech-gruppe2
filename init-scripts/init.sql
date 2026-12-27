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
    description TEXT,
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
    rating INT NOT NULL check (rating >= 1 and rating <= 5),
    message TEXT,
    created_at BIGINT NOT NULL DEFAULT (EXTRACT(EPOCH FROM now()) * 1000)::BIGINT,
    PRIMARY KEY (service_id, client_id),
    CONSTRAINT fk_rating_service
        FOREIGN KEY (service_id)
        REFERENCES service (id)
        ON DELETE CASCADE,
    CONSTRAINT fk_rating_client
        FOREIGN KEY (client_id)
        REFERENCES users (id)
        ON DELETE CASCADE
);
-- 1. address
INSERT INTO address (country, province, plz, city, street, house_nr, room_nr, floor) VALUES
('AT', 'Kärnten', 9581, 'Ledenitzen', 'Mittagskogelweg', '12', NULL, NULL),
('AT', 'Kärnten', 9500, 'Spital', 'Spittaler Straße', '10', NULL, 1),
('AT', 'Kärnten', 8000, 'Irgendwas', 'St. Martiner Straße', '30', NULL, NULL);


-- 2. security_question
INSERT INTO security_question (question_TEXT) VALUES
('Wie lautet der Name Ihres ersten Haustiers?'),
('In welcher Stadt wurden Sie geboren?');

-- 3. users (1 Client, 1 Serviceowner)
INSERT INTO users (email, hashed_pw, role, firstname, lastname, address_id) VALUES
('elpinter@edu.aau.at', '$argon2id$v=19$m=65536,t=3,p=4$6f0of4Q8g5/1tzGjV/zfKw$ct+2OE923/R7LYaET1QfciYsSxR8Xxk3m/LPkDoJJNo', 'CLIENT', 'Elias', 'Pinter', 1),
('danielmay@edu.aau.at', '$argon2id$v=19$m=65536,t=3,p=4$bPqzymK/vLuxjFcALhxV3A$uSts5RjF3WRYi55aHbAw63PBUoeKfEVx1hhgC+12Z7I', 'SERVICE_OWNER', 'Daniel', 'Mayer', 2),
('jhautz@edu.aau.at', '$argon2id$v=19$m=65536,t=3,p=4$gzz3K9qm5VtZ93OZpPixEw$cWbDjCFkfj8W2x5m9OUo5rilDonG7gquK1IusAMSRT0', 'MANAGER', 'Jessica', 'Hautz', 3);


-- 4. service_category
INSERT INTO service_category (title, description) VALUES
('IT-Support', 'Hilfe bei Hard- und Softwareproblemen'),
('Gebäudetechnik', 'Wartung, Reparaturen und Haustechnik-Services');

-- 5. user_question
INSERT INTO user_question (user_id, question_id, correct_answer) VALUES
(1, 1, '$argon2id$v=19$m=65536,t=3,p=4$SfS/EbtHiWG6aM/0yue/nA$80ZQl7vAcrW0K/98SHYd0hjFGAYLNYkRccN/3RbDUBU'),
(2, 2, '$argon2id$v=19$m=65536,t=3,p=4$rKJfs0zuQJZap/I+HPislA$0KbDQtZa6CN+Bta6/K981fpg1Mgxi3lz2HLJLhhz4DI'), 
(3, 1, '$argon2id$v=19$m=65536,t=3,p=4$GV8yIeeBNjutDik43Z1DGg$ZAA+TqTp6ABT2sZIpsldF7BFPXrLwK0IEGSApS2JKrQ');

-- 6. service (erstellt von Serviceowner mit id = 2)
INSERT INTO service (owner_id, category_id, terms, name, description, price, available, visible, priority) VALUES
(2, 1, 'Wichtige Regeln','Arbeitsplatz-Einrichtung', 'Komplette Einrichtung von Laptop, Monitoren und VPN-Zugang', 89.90, true, true, 'HIGH'),
(2, 1, 'Wichtige Regeln','MS-Office Hilfe', 'Hilfe mit MS-Office Produkte', 10.90, true, true, 'LOW'),
(2, 1, 'Wichtige Regeln','Windows Hilfe', 'Hilfe mit Windows-Problemen', 15.00, true, true, 'LOW'),
(2, 1, 'Wichtige Regeln','Microsoft Account Setup', 'Setup von Microsoft Account mit Windows und Office', 28.95, true, true, 'MEDIUM'),
(2, 1, 'Wichtige Regeln','Schlüsseldienst', 'Austauschen von Chipkarten-Schlössern und Ausstellen neuer Karten', 70.00, true, true, 'CRITICAL'),
(2, 1, 'Wichtige Regeln','Glühbirne Wechseln', 'Austausch von Glühbirnen', 1.99, true, true, 'LOW'),
(2, 2, 'Wichtige Regeln','Klimaanlagen-Wartung', 'Jährliche Inspektion und Filterreinigung für Büroräume', 149.00, true, true, 'MEDIUM');

-- 7. ticket (erstellt von Client mit id = 1)
INSERT INTO ticket (service_id, client_id, assigned_id, title, description, priority, status, reason, resolve_summary) VALUES
(1, 1, 2, 'VPN-Verbindung bricht ständig ab', 'Seit dem letzten Update trennt sich der VPN-Client alle 10 Minuten.', 'HIGH', 'IN_PROGRESS', NULL, NULL),
(2, 1, 2, 'Word funktioniert nicht', ':(', 'LOW', 'RESOLVED', NULL, NULL),
(2, 1, 2, 'Word funktioniert schon WIEDER nicht', '>:(', 'MEDIUM', 'ON_HOLD', NULL, NULL),
(2, 1, 2, 'PowerPoint Präsentation corrupted', 'PowerPoint gibt eine Fehlermeldung aus, dass presentation_final_v2.pptx corrupted ist.', 'MEDIUM', 'CLOSED', NULL, NULL),
(5, 1, 2, 'Schlüssel verloren', 'Hab die Chipkarte verlegt', 'HIGH', 'IN_PROGRESS', NULL, NULL),
(6, 1, 2, 'Ich sitz im Dunkeln', 'Die Glühbirne ist kaputt. Ich will nur Word im dark-mode, nicht mein Büro!', 'HIGH', 'ASSIGNED', NULL, NULL),
(7, 1, 2, 'Klimaanlage im Besprechungsraum kühlt nicht', 'Das Gerät läuft, aber es kommt nur warme Luft heraus.', 'MEDIUM', 'CLOSED', 'Kein Bedarf', NULL),
(7, 1, NULL, 'Klimaanlage im Besprechungsraum kühlt nicht schon wieder', 'Das Gerät läuft, aber es kommt nur warme Luft heraus.', 'MEDIUM', 'NEW', NULL, NULL);


-- 8. ticket_state_change
INSERT INTO ticket_state_change (ticket_id, changed_by_id, old_status, new_status, notes) VALUES
(1, 3, 'NEW', 'ASSIGNED', 'Ticket akzeptiert.'),
(1, 2, 'ASSIGNED', 'IN_PROGRESS', 'Analyse der Log-Dateien gestartet.'),
(2, 2, 'NEW', 'RESOLVED', 'Ticket nicht akzeptiert.');


-- 9. work_log
INSERT INTO work_log (ticket_id, time_spent, material) VALUES
(1, 2, 'Keine Hardware benötigt, Software-Konfiguration angepasst'),
(2, 5, '1x Ersatzfilter Typ B, 500ml Kältemittel R32');

-- 10. rating (Client id = 1 bewertet beide Services)
INSERT INTO rating (service_id, client_id, rating, message) VALUES
(1, 1, 4, 'Sehr schnelle Reaktion, Problem wird bereits aktiv bearbeitet.'),
(2, 1, 5, 'Top Service! Techniker war pünktlich und alles läuft wieder einwandfrei.');
