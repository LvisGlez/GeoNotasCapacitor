export interface NoteDto {
  id: string;
  user_id: string;
  title: string;
  content: string;
  photo_path: string | null;
  latitude: number | null;
  longitude: number | null;
  reminder_at: number | null;
  updated_at: number;
  deleted: boolean;
}
