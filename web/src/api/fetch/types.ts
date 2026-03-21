export interface ApiResponse<T> {
  ok: boolean;
  status: number;
  error: string | null;
  details: Array<{ field: string; error: string }> | null;
  data: T | null;
}
