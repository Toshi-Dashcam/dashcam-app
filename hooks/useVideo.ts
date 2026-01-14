import { useState, useEffect } from 'react';
import { Video, VideosResponse } from '../types/video';

export const API_BASE_URL = 'http://10.0.0.143:3000';

export function useVideos() {
  const [videos, setVideos] = useState<Video[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    page_size: 20,
    total_pages: 1,
  });

  useEffect(() => {
    fetchVideos(1, true);
  }, []);

  const fetchVideos = async (page: number, refresh: boolean = false) => {
    if (!refresh && !hasMore) return;

    try {
      if (refresh) {
        setLoading(true);
      } else {
        setLoadingMore(true);
      }
      setError(null);

      const response = await fetch(`${API_BASE_URL}/api/videos?page=${page}`);

      if (!response.ok) {
        throw new Error('Failed to fetch videos');
      }

      const data: VideosResponse = await response.json();

      if (refresh) {
        setVideos(data.videos);
      } else {
        setVideos((prev) => [...prev, ...data.videos]);
      }

      setPagination({
        total: data.total,
        page: data.page,
        page_size: data.page_size,
        total_pages: data.total_pages,
      });

      setCurrentPage(page);
      setHasMore(page < data.total_pages);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  };

  const loadMore = () => {
    if (!loadingMore && hasMore) {
      fetchVideos(currentPage + 1, false);
    }
  };

  const refetch = async () => {
    setCurrentPage(1);
    setHasMore(true);
    await fetchVideos(1, true);
  };

  return {
    videos,
    loading,
    loadingMore,
    error,
    pagination,
    refetch,
    loadMore,
    hasMore,
  };
}
