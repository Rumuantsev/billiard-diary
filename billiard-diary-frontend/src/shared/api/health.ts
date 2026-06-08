import { apiFetch } from './client';

export interface HeathItem {
  id: string;
  name: string;
  description: string | null;
  createdAt: string;
}

export interface HeathResponse {
  ok: true;
  entity: string;
  items: HeathItem[];
}

export function getHeath() {
  return apiFetch<HeathResponse>('/heath', null);
}
