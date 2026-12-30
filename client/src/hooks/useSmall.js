import { useEffect, useState } from 'react';
import brand from '../config/brand.js';

// Waits until the user stops typing.
export function useDebounce(value, delay = 350) {
  const [result, setResult] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setResult(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return result;
}

// Sets the text of the browser tab.
export function useTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} | ${brand.name}` : `${brand.name} | ${brand.tagline}`;
  }, [title]);
}

// Reads the clock again every few seconds, for countdowns.
export function useNow(seconds = 30) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), seconds * 1000);
    return () => clearInterval(timer);
  }, [seconds]);
  return now;
}
