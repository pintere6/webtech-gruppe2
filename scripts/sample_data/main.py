from generate import *

class SQLGenerator:
    @staticmethod
    def categories() -> str:
        query = "INSERT INTO service_category (title, description) VALUES\n"
        for i, c in enumerate(CATEGORIES):
            query += f"('{c.name}', 'Help with: {c.name}')"
            query += ";\n" if i == len(CATEGORIES)-1 else ",\n"
        return query
    
    @staticmethod
    def services(services: list[Service]) -> str:
        query = "INSERT INTO service (owner_id, category_id, terms, name, description, price, available, visible) VALUES\n"
        for i, s in enumerate(services):
            query += f"({s.owner_id}, {s.category.id}, '{s.terms}', '{s.name}', '{s.description}', {s.price}, true, true)"
            query += ";\n" if i == len(services)-1 else ",\n"
        return query

    @staticmethod
    def tickets(tickets: list[Ticket]) -> str:
        query = "INSERT INTO ticket (service_id, client_id, assigned_id, title, description, priority, status, reason, resolve_summary) VALUES\n"
        for i, t in enumerate(tickets):
            query += f"({t.service_id}, {t.client_id}, {t.assignee_id if t.status != STATES.NEW.value else "NULL"}, '{t.title}', '{t.description}', '{t.priority}', '{t.status}', NULL, NULL)"
            query += ";\n" if i == len(tickets)-1 else ",\n"
        return query
    
    @staticmethod
    def reviews(reviews: list[Rating]) -> str:
        query = "INSERT INTO rating (service_id, client_id, rating, message) VALUES\n"
        for i, r in enumerate(reviews):
            query += f"({r.service_id}, {r.client_id}, {r.rating}, '{r.message}')"
            query += ";\n" if i == len(reviews)-1 else ",\n"
        return query

    @staticmethod
    def changes(changes: list[StateChange]) -> str:
        query = "INSERT INTO ticket_state_change (ticket_id, changed_by_id, old_status, new_status, notes) VALUES\n"
        for i, c in enumerate(changes):
            query += f"({c.ticket_id}, {c.changed_by_id}, '{c.old_status}', '{c.new_status}', '{c.notes}')"
            query += ";\n" if i == len(changes)-1 else ",\n"
        return query

    @staticmethod
    def everything(data: GeneratedData) -> str:
        query = SQLGenerator.categories() + "\n"
        query += SQLGenerator.services(data.services) + "\n"
        query += SQLGenerator.tickets(data.tickets) + "\n"
        query += SQLGenerator.reviews(data.reviews) + "\n"
        query += SQLGenerator.changes(data.changes)
        return query

# change number of services + tickets here
data = generate_everything(5, (1, 5))
print(SQLGenerator.everything(data))