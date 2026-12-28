#!/usr/bin/python3

"""
this script generates SQL for
- random tickets
- random services
- reviews
- state changes
for given
- users
- categories
"""

import random
from enum import Enum

from words import *

first_service_id = 1
first_ticket_id = 1

class User:
    def __init__(self, ID, role):
        self.ID = ID
        self.role = role

class Ticket:
    def __init__(self, service_id, client_id, title, description, priority):
        global first_ticket_id
        self.service_id = service_id
        self.client_id = client_id
        self.assignee_id = random.choice([user for user in USERS if user.role == ROLES.SERVICE_OWNER.value]).ID
        self.title = title
        self.description = description
        self.priority = priority
        self.id = first_ticket_id
        first_ticket_id += 1
        self.status = "NEW"

class Category:
    def __init__(self, id, name):
        self.id = id
        self.name = name

class Service:
    def __init__(self, owner_id, category: Category, terms, name, description, price):
        global first_service_id
        self.owner_id = owner_id
        self.category = category
        self.terms = terms
        self.name = name
        self.description = description
        self.price = price
        self.id = first_service_id
        first_service_id += 1

class StateChange:
    def __init__(self, ticket_id, changed_by_id, old_status, new_status, notes):
        self.ticket_id = ticket_id
        self.changed_by_id = changed_by_id
        self.old_status = old_status
        self.new_status = new_status
        self.notes = notes

class Rating:
    def __init__(self, service_id, client_id, rating, message):
        self.service_id = service_id
        self.client_id = client_id
        self.rating = rating
        self.message = message

class PRIORITIES(Enum):
    LOW = "LOW"
    MEDIUM = "MEDIUM"
    HIGH = "HIGH"
    CRITICAL = "CRITICAL"


class STATES(Enum):
    NEW = "NEW"
    ASSIGNED = "ASSIGNED"
    IN_PROGRESS = "IN_PROGRESS"
    ON_HOLD = "ON_HOLD"
    RESOLVED = "RESOLVED"
    CLOSED = "CLOSED"

ALLOWED_TRANSITIONS = {
    "NEW": {
        "ASSIGNED": ["MANAGER"],
        "CLOSED": ["CLIENT", "MANAGER"]
    },
    "ASSIGNED": {
        "IN_PROGRESS": ["SERVICE_OWNER"],
        "NEW": ["MANAGER"],
        "ON_HOLD": ["SERVICE_OWNER"],
        "ASSIGNED": ["MANAGER"],
        "CLOSED": ["MANAGER"]
    },
    "IN_PROGRESS": {
        "RESOLVED": ["SERVICE_OWNER"],
        "ON_HOLD": ["SERVICE_OWNER"],
        "ASSIGNED": ["MANAGER"],
        "NEW": ["SERVICE_OWNER"],
        "CLOSED": ["MANAGER"]
    },
    "ON_HOLD": {
        "IN_PROGRESS": ["SERVICE_OWNER"],
        "CLOSED": ["MANAGER"]
    },
    "RESOLVED": {
        "IN_PROGRESS": ["SERVICE_OWNER", "CLIENT"],
        "CLOSED": ["CLIENT", "MANAGER"]
    },
    "CLOSED": {}
}

class ROLES(Enum):
    MANAGER = "MANAGER"
    CLIENT = "CLIENT"
    SERVICE_OWNER = "SERVICE_OWNER"

USERS = [
    User(1, ROLES.CLIENT.value),
    User(2, ROLES.SERVICE_OWNER.value),
    User(3, ROLES.MANAGER.value)
]

CATEGORIES = [ Category(index+1, key) for index, key in enumerate(SUBJECTS.keys()) ]

# ------ random """getters"""
def get_random_user(roles: list) -> User:
    users = [user for user in USERS if user.role in roles]
    return random.choice(users)

def get_random_category() -> Category:
    return random.choice(CATEGORIES)

# ------ generation

def generate_service() -> Service:
    name = random.choice(SERVICE_PREDICATES) + " " + random.choice(CATEGORIES).name

    return Service(
        get_random_user([ROLES.SERVICE_OWNER.value]).ID,
        get_random_category(),
        random.choice(TERMS),
        name,
        name + ". We are looking forward to hearing from you.",
        random.randint(100, 10000) /100
    )

def generate_ticket(service: Service) -> Ticket:
    title = random.choice(SUBJECTS[service.category.name]) + " " + random.choice(TICKET_PREDICATES)
    descr = title + " " + random.choice(EXTRA)
    return Ticket(
        service.id,
        get_random_user([ROLES.CLIENT.value]).ID,
        title,
        descr, 
        random.choice(list(PRIORITIES)).value
    )
    
def generate_review(service: Service, user: User) -> Rating:
    return Rating(
        service.id,
        user.ID,
        random.randint(1, 5),
        random.choice(REVIEW_BODIES)
    )

def generate_singular_state_change(ticket: Ticket, finalState: str) -> StateChange:
    oldState = ticket.status
    possibleStates = list(ALLOWED_TRANSITIONS[oldState])

    if finalState != "CLOSED":
        possibleStates = [state for state in possibleStates if state != "CLOSED"]

    newState = random.choice(possibleStates)
    requiredRole = random.choice(ALLOWED_TRANSITIONS[oldState][newState])
    user = get_random_user([requiredRole])
    notes = random.choice(CHANGE_NOTES)

    ticket.status = newState
    return StateChange(
        ticket.id,
        user.ID,
        oldState,
        newState,
        notes
    )

def generate_state_changes(ticket: Ticket, finalState) -> list[StateChange]:
    changes: list[StateChange] = []
    while True:
        changes.append(generate_singular_state_change(ticket, finalState))
        if (changes[-1].new_status == finalState): return changes

class GeneratedData:
    def __init__(self, services: list[Service], tickets: list[Ticket], reviews: list[Rating], changes: list[StateChange]):
        self.services = services
        self.tickets = tickets
        self.reviews = reviews
        self.changes = changes

def generate_everything(serviceCount: int, ticketsPerService: tuple[int, int]) -> GeneratedData:
    services: list[Service] = []
    tickets: list[Ticket] = []
    reviews: list[Rating] = []
    changes: list[StateChange] = []

    for i in range(serviceCount):
        services.append(generate_service())

    for s in services:
        ticketCount = random.randint(ticketsPerService[0], ticketsPerService[1])
        for i in range(ticketCount):
            tickets.append(generate_ticket(s))

    for s in services:
        for u in USERS:
            if (u.role == ROLES.CLIENT.value):
                reviews.append(generate_review(s, u))

    for t in tickets:
        ticketChanges = generate_state_changes(t, random.choice([state.value for state in STATES]))
        for change in ticketChanges:
            changes.append(change)

    return GeneratedData(
        services,
        tickets,
        reviews,
        changes
    )
