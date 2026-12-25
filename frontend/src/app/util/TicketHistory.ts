export interface TicketHistory {
    id: number;
    changed_by_id: number;
    old_status: string;
    new_status: string;
    notes: string;
    updated_at: number;
    email: string;
}