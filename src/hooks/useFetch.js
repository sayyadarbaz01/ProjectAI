import { useState, useCallback, useRef } from 'react';
import { axiosInstance } from '@/services/api';

/**
 * Custom Hook for API calls with loading, error, and data states
 * @param {string} url - API endpoint
 * @param {object} options - axios config options
 * @returns {object} - { data, loading, error, fetch }
 */
export const useFetch = (url, options = {}) => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const abortControllerRef = useRef(null);

  const fetch = useCallback(
    async (customUrl = url, customOptions = options) => {
      setLoading(true);
      setError(null);
      abortControllerRef.current = new AbortController();

      try {
        const response = await axiosInstance({
          url: customUrl,
          signal: abortControllerRef.current.signal,
          ...customOptions,
        });
        setData(response.data);
        return response.data;
      } catch (err) {
        if (err.name !== 'CanceledError') {
          setError(err.message);
        }
      } finally {
        setLoading(false);
      }
    },
    [url, options],
  );

  const cancel = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
  }, []);

  return { data, loading, error, fetch, cancel };
};

export default useFetch;
