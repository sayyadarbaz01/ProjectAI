import { useState, useEffect } from 'react';

/**
 * Custom Hook for checking if component is mounted
 * Prevents memory leaks from state updates on unmounted components
 * @returns {boolean} - true if component is mounted
 */
export const useIsMounted = () => {
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
    return () => setIsMounted(false);
  }, []);

  return isMounted;
};

export default useIsMounted;
