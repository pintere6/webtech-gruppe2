// service object received from API
export interface Service {
  id: number;
  owner_id: number;
  category_id: number | null;
  title: string,
  name: string;
  description: string | null;
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  price: string;
  available: boolean;
  visible: boolean;
  created_at: string;
}