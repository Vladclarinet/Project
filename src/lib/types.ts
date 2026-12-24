export type Sex = 'male' | 'female' | 'unknown';
export type Confirmation = 'confirmed' | 'family' | 'hypothesis' | 'unknown';

export interface Person {
  id: number;
  first_name: string;
  last_name: string;
  patronymic: string;
  sex: Sex;
  birth_date: string;
  birth_place: string;
  death_date: string;
  death_place: string;
  occupation: string;
  photo_file: string;
  biography: string;
  is_placeholder: number;
  confirmation: Confirmation;
  notes: string;
  created_at: string;
  updated_at: string;
}

export interface ParentChildLink {
  parent_id: number;
  child_id: number;
}

export interface SpouseLink {
  person_a: number;
  person_b: number;
}

export interface Source {
  id: number;
  person_id: number | null;
  title: string;
  archive: string;
  document_number: string;
  document_date: string;
  url: string;
  event_place: string;
  credibility: Confirmation | 'unverified';
  comment: string;
  created_at: string;
}

export interface Place {
  id: number;
  name: string;
  lat: number;
  lon: number;
  person_id: number | null;
  event_type: 'birth' | 'residence' | 'death';
  note: string;
}

export interface HistoricalEvent {
  id: number;
  date: string;
  title: string;
  description: string;
}

export interface FamilyData {
  persons: Person[];
  parentChild: ParentChildLink[];
  spouses: SpouseLink[];
  sources: Source[];
  places: Place[];
  historicalEvents: HistoricalEvent[];
}
