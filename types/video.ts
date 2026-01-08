export interface Video {
  name: string;
  duration: number;
  size_in_bytes: number;
  locked: boolean;
  /// Base64 encoded image
  thumbnail: string;
  created_at: string; // ISO 8601 datetime string
  modified_at: string; // ISO 8601 datetime string
}

export interface VideosResponse {
  videos: Video[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
