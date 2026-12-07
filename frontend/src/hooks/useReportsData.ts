import { useCallback, useEffect, useState } from 'react';
import { apiRequest, apiUrl, ApiError } from '@/lib/api';
import type { CropReport, ExpertResponse } from '@/lib/reportTypes';

export function useReportsData() {
  const [reports, setReports] = useState<CropReport[]>([]);
  const [responses, setResponses] = useState<ExpertResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [reportList, responseList] = await Promise.all([
        apiRequest<CropReport[]>('/reports'),
        apiRequest<ExpertResponse[]>('/expert-responses'),
      ]);
      setReports(reportList ?? []);
      setResponses(responseList ?? []);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        // Logged-out visitors simply have no reports to show.
        setReports([]);
        setResponses([]);
      } else {
        setError(err instanceof Error ? err.message : 'Could not load reports.');
        setReports([]);
        setResponses([]);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  return { reports, responses, loading, error, refetch: load };
}

const urlCache = new Map<string, string>();

export async function getPhotoUrl(ref: string): Promise<string | null> {
  if (!ref) return null;
  if (urlCache.has(ref)) return urlCache.get(ref)!;
  const url = apiUrl(ref);
  urlCache.set(ref, url);
  return url;
}

export async function setReportStatus(reportId: string, status: CropReport['status']): Promise<string | null> {
  try {
    await apiRequest(`/reports/${reportId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    return null;
  } catch (err) {
    return err instanceof Error ? err.message : 'Could not update the report status.';
  }
}
