// ticket object received from API
export interface Ticket {
  id: number;
  service_id: number | null;
  client_id: number | null;
  assigned_id: number | null;
  assignee_firstname: string | null;
  assignee_lastname: string | null;
  name: string | null; // name of the service
  title: string;
  description: string;
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  status: 'NEW' | 'ASSIGNED' | 'IN_PROGRESS' | 'ON_HOLD' | 'RESOLVED' | 'CLOSED';
  reason: string | null;
  resolve_summary: string | null;
  created_at: string;
  updated_at: string;
}