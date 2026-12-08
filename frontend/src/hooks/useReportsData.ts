
import { useCallback, useEffect, useRef, useState } from 'react';
import { apiRequest, apiUrl, ApiError } from '@/lib/api';
import type { CropReport, ExpertResponse } from '@/lib/reportTypes';

export function useReportsData(enabled = true) {
  const [reports, setReports] = useState<CropReport[]>([]);
  const [responses, setResponses] = useState<ExpertResponse[]>([]);
  const [loading, setLoading] = useState(enabled);
  const [error, setError] = useState<string | null>(null);

  // Prevent outdated requests from updating the dashboard.
  const requestId = useRef(0);

  const load = useCallback(async () => {
    const currentRequest = ++requestId.current;

    // Do not load reports until authentication is ready.
    if (!enabled) {
      setReports([]);
      setResponses([]);
      setError(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const [reportList, responseList] = await Promise.all([
        apiRequest<CropReport[]>('/reports'),
        apiRequest<ExpertResponse[]>('/expert-responses'),
      ]);

      if (currentRequest !== requestId.current) return;

      if (!Array.isArray(reportList) || !Array.isArray(responseList)) {
        throw new Error('Unexpected response from the reports API.');
      }

      setReports(reportList);
      setResponses(responseList);

    } catch (err) {
      if (currentRequest !== requestId.current) return;

      if (err instanceof ApiError && err.status === 401) {
        setReports([]);
        setResponses([]);
      } else {
        setError(
          err instanceof Error
            ? err.message
            : 'Could not load reports.'
        );
        setReports([]);
        setResponses([]);
      }
    } finally {
      if (currentRequest === requestId.current) {
        setLoading(false);
      }
    }
  }, [enabled]);

  useEffect(() => {
    void load();

    return () => {
      requestId.current++;
    };
  }, [load]);

  return {
    reports,
    responses,
    loading,
    error,
    refetch: load,
  };
}

const urlCache = new Map<string, string>();

export async function getPhotoUrl(ref: string): Promise<string | null> {
  if (!ref) return null;

  if (urlCache.has(ref)) {
    return urlCache.get(ref)!;
  }

  const url = apiUrl(ref);
  urlCache.set(ref, url);

  return url;
}

export async function setReportStatus(
  reportId: string,
  status: CropReport['status']
): Promise<string | null> {
  try {
    await apiRequest(`/reports/${reportId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });

    return null;
  } catch (err) {
    return err instanceof Error
      ? err.message
      : 'Could not update the report status.';
  }
}
