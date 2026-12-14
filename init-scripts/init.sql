CREATE DATABASE ticketSystem;
\c ticketsystem
ALTER DATABASE ticketSystem SET timezone TO 'Europe/Vienna';

-- Enums
create type states as enum ('NEW', 'ASSIGNED', 'IN_PROGRESS', 'ON_HOLD', 'RESOLVED', 'CLOSED');
create type priorities as enum ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL');
create type roles as enum ('CLIENT', 'MANAGER', 'SERVICE_OWNER');

-- Tables
create table address (
    id serial primary key,
    country varchar(100) not null,
    province varchar(100) not null,
    street varchar(100) not null,
    house_nr varchar(5) not null,
    room_nr varchar(10),
    floor int
);

create table security_question (
    id serial primary key,
    question_text text not null
);

create table users (
    id serial primary key,
    email varchar(100) unique not null,
    hashed_pw varchar(255) not null, 
    role roles not null default 'CLIENT',
    created_at bigint NOT NULL DEFAULT (EXTRACT(EPOCH FROM now()) * 1000)::bigint,
    firstname varchar(100) not null,
    lastname varchar(100) not null,
    address_id int,
    constraint fk_address
        foreign key (address_id)
        references address (id)
        on delete set null
);

create table service_category (
    id serial primary key, 
    title varchar(100) not null unique,
    description text
);


create table user_question (
    user_id int not null,
    question_id int not null,
    correct_answer varchar(255) not null,
    primary key (user_id, question_id),
    constraint fk_uq_user
        foreign key (user_id)
        references users (id)
        on delete cascade,
    constraint fk_uq_question
        foreign key (question_id)
        references security_question (id)
        on delete restrict
);

create table service (
    id serial primary key,
    owner_id int not null,
    category_id int,
    name varchar(150) not null,
    description text,
    priority priorities not null default 'LOW',
    price decimal(10, 2) not null,
    available boolean not null default true,
    visible boolean not null default true,
    created_at bigint NOT NULL DEFAULT (EXTRACT(EPOCH FROM now()) * 1000)::bigint,
    constraint fk_service_owner
        foreign key (owner_id)
        references users (id)
        on delete restrict,
    constraint fk_service_category
        foreign key (category_id)
        references service_category (id)
        on delete set null
);

create table ticket (
    id serial primary key,
    service_id int not null,
    client_id int not null,
    title varchar(200) not null,
    description text not null,
    priority priorities not null default 'LOW',
    status states not null default 'NEW',
    reason text,
    resolve_summary text,
    created_at bigint NOT NULL DEFAULT (EXTRACT(EPOCH FROM now()) * 1000)::bigint,
    updated_at bigint NOT NULL DEFAULT (EXTRACT(EPOCH FROM now()) * 1000)::bigint,
    constraint fk_ticket_service
        foreign key (service_id)
        references service (id)
        on delete set null,
    constraint fk_ticket_client
        foreign key (client_id)
        references users (id)
        on delete set null
);

create table ticket_state_change (
    id serial primary key,
    ticket_id int not null,
    changed_by_id int,
    old_status states not null,
    new_status states not null,
    notes text,
    updated_at bigint NOT NULL DEFAULT (EXTRACT(EPOCH FROM now()) * 1000)::bigint,
    constraint fk_tsc_ticket
        foreign key (ticket_id)
        references ticket (id)
        on delete restrict,
    constraint fk_tsc_user
        foreign key (changed_by_id)
        references users (id)
        on delete set null
);

create table work_log (
    id serial primary key,
    ticket_id int not null,
    time_spent decimal(10,2) not null,
    material text,
    created_at bigint NOT NULL DEFAULT (EXTRACT(EPOCH FROM now()) * 1000)::bigint,
    constraint fk_worklog_ticket
        foreign key (ticket_id)
        references ticket (id)
        on delete restrict
);

create table rating (
    service_id int not null,
    client_id int not null,
    rating int not null check (rating >= 1 and rating <= 5),
    message text,
    created_at bigint NOT NULL DEFAULT (EXTRACT(EPOCH FROM now()) * 1000)::bigint,
    primary key (service_id, client_id),
    constraint fk_rating_service
        foreign key (service_id)
        references service (id)
        on delete cascade,
    constraint fk_rating_client
        foreign key (client_id)
        references users (id)
        on delete cascade
);
-- 1. address
INSERT INTO address (country, province, street, house_nr, room_nr, floor) VALUES
('Österreich', 'Kärnten', 'Mittagskogelweg', '12', Null, Null),
('Österreich', 'Kärnten', 'Spittaler Straße', '10', NULL, 1),
('Österreich', 'Kärnten', 'St. Martiner Straße', '30', Null, Null);


-- 2. security_question
INSERT INTO security_question (question_text) VALUES
('Wie lautet der Name Ihres ersten Haustiers?'),
('In welcher Stadt wurden Sie geboren?');

-- 3. users (1 Client, 1 Serviceowner)
INSERT INTO users (email, hashed_pw, role, firstname, lastname, address_id) VALUES
('elpinter@edu.aau.at', '6cf615d5bcaac778352a8f1f3360d23f02f34ec182e259897fd6ce485d7870d4', 'CLIENT', 'Elias', 'Pinter', 1),
('madaniel@edu.aau.at', '0b14d501a594442a01c6859541bcb3e8164d183d32937b851835442f69d5c94e', 'SERVICE_OWNER', 'Daniel', 'Mayer', 2),
('jhautz@edu.aau.at', '5906ac361a137e2d286465cd6588ebb5ac3f5ae955001100bc41577c3d751764', 'MANAGER', 'Jessica', 'Hautz', 3);


-- 4. service_category
INSERT INTO service_category (title, description) VALUES
('IT-Support', 'Hilfe bei Hard- und Softwareproblemen'),
('Gebäudetechnik', 'Wartung, Reparaturen und Haustechnik-Services');

-- 5. user_question
INSERT INTO user_question (user_id, question_id, correct_answer) VALUES
(1, 1, 'Bello'),
(2, 2, 'Graz'), 
(3, 1, 'IDK');

-- 6. service (erstellt von Serviceowner mit id = 2)
INSERT INTO service (owner_id, category_id, name, description, price, available, visible) VALUES
(2, 1, 'Arbeitsplatz-Einrichtung', 'Komplette Einrichtung von Laptop, Monitoren und VPN-Zugang', 89.90, true, true),
(2, 2, 'Klimaanlagen-Wartung', 'Jährliche Inspektion und Filterreinigung für Büroräume', 149.00, true, true);

-- 7. ticket (erstellt von Client mit id = 1)
INSERT INTO ticket (service_id, client_id, title, description, priority, status, reason, resolve_summary) VALUES
(1, 1, 'VPN-Verbindung bricht ständig ab', 'Seit dem letzten Update trennt sich der VPN-Client alle 10 Minuten.', 'HIGH', 'IN_PROGRESS', NULL, NULL),
(2, 1, 'Klimaanlage im Besprechungsraum kühlt nicht', 'Das Gerät läuft, aber es kommt nur warme Luft heraus.', 'MEDIUM', 'CLOSED', 'Kein Bedarf', NULL);

-- 8. ticket_state_change
INSERT INTO ticket_state_change (ticket_id, changed_by_id, old_status, new_status, notes) VALUES
(1, 2, 'NEW', 'ASSIGNED', 'Ticket akzeptiert.'),
(1, 2, 'ASSIGNED', 'IN_PROGRESS', 'Analyse der Log-Dateien gestartet.'),
(2, 2, 'NEW', 'CLOSED', 'Ticket nicht akzeptiert.');


-- 9. work_log
INSERT INTO work_log (ticket_id, time_spent, material) VALUES
(1, 2, 'Keine Hardware benötigt, Software-Konfiguration angepasst'),
(2, 5, '1x Ersatzfilter Typ B, 500ml Kältemittel R32');

-- 10. rating (Client id = 1 bewertet beide Services)
INSERT INTO rating (service_id, client_id, rating, message) VALUES
(1, 1, 4, 'Sehr schnelle Reaktion, Problem wird bereits aktiv bearbeitet.'),
(2, 1, 5, 'Top Service! Techniker war pünktlich und alles läuft wieder einwandfrei.');