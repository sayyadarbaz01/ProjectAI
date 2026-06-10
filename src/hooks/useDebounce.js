import { useState, useEffect } from 'react';

/**
 * Custom Hook for debounced values
 * @param {any} value - value to debounce
 * @param {number} delay - debounce delay in ms
 * @returns {any} - debounced value
 */
export const useDebounce = (value, delay = 500) => {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => clearTimeout(handler);
  }, [value, delay]);

  return debouncedValue;
};

export default useDebounce;
