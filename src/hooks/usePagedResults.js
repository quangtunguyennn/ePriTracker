import { useCallback, useEffect, useRef, useState } from "react";
import { validatePageResponse } from "../utils/pagination";

const PAGE_SIZE = 20;
const SEARCH_DELAY_MS = 300;
const RETRY_DELAY_MS = 15000;
const MAX_RETRIES = 8;

export default function usePagedResults(fetchPage, initialFilters, { enabled = true, retryUnavailable = false } = {}) {
  const [filters, setFilters] = useState(initialFilters);
  const [page, setPageState] = useState(1);
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState({ data: null, loading: enabled, error: null, retrying: false });
  const requestId = useRef(0);

  const updateFilters = useCallback((updates) => {
    requestId.current += 1;
    setResult((previous) => ({ ...previous, loading: enabled, error: null, retrying: false }));
    setFilters((previous) => ({ ...previous, ...updates }));
    setPageState(1);
  }, [enabled]);

  const setPage = useCallback((nextPage) => {
    requestId.current += 1;
    setResult((previous) => ({ ...previous, loading: enabled, error: null, retrying: false }));
    setPageState(nextPage);
  }, [enabled]);

  const refresh = useCallback(() => {
    requestId.current += 1;
    setResult((previous) => ({ ...previous, loading: enabled, error: null, retrying: false }));
    setRevision((value) => value + 1);
  }, [enabled]);

  useEffect(() => {
    const currentRequest = ++requestId.current;
    let timer;
    let active = true;
    const isCurrent = () => active && requestId.current === currentRequest;

    if (!enabled) {
      setResult({ data: null, loading: false, error: null, retrying: false });
      return () => { active = false; };
    }

    setResult((previous) => ({ ...previous, loading: true, error: null, retrying: false }));
    const load = async (retries = 0) => {
      try {
        const data = await fetchPage({ ...filters, search: filters.search?.trim() || undefined, page, pageSize: PAGE_SIZE });
        if (!isCurrent()) return;
        const lastPage = validatePageResponse(data, page);
        if (page > lastPage) {
          setPageState(lastPage);
          return;
        }
        setResult({ data, loading: false, error: null, retrying: false });
      } catch (error) {
        if (!isCurrent()) return;
        if (retryUnavailable && error.response?.status === 503 && retries < MAX_RETRIES) {
          setResult({ data: null, loading: true, error, retrying: true });
          timer = setTimeout(() => load(retries + 1), RETRY_DELAY_MS);
          return;
        }
        console.error("Error loading paginated results:", error);
        setResult({ data: null, loading: false, error, retrying: false });
      }
    };

    timer = setTimeout(() => load(), filters.search?.trim() ? SEARCH_DELAY_MS : 0);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [fetchPage, filters, page, revision, enabled, retryUnavailable]);

  return { ...result, filters, page, updateFilters, setPage, refresh };
}
