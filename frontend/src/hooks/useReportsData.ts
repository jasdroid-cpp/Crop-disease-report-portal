
import { useCallback, useEffect, useRef, useState } from 'react';

import {
  apiRequest,
  apiUrl,
  ApiError,
} from '@/lib/api';

import type {
  CropReport,
  ExpertResponse,
} from '@/lib/reportTypes';

// Expert functionality has been removed.
// Keep an empty array for compatibility with Dashboard.tsx.
const EMPTY_RESPONSES: ExpertResponse[] = [];

export function useReportsData(enabled = true) {

  const [reports, setReports] = useState<CropReport[]>([]);

  const [loading, setLoading] = useState(enabled);

  const [error, setError] = useState<string | null>(null);

  // Prevent older requests from overwriting newer results.
  const requestId = useRef(0);

  // ==========================================
  // LOAD FARMER REPORTS
  // ==========================================

  const load = useCallback(async () => {

    const currentRequest = ++requestId.current;

    // Do not fetch until authentication is ready.
    if (!enabled) {

      setReports([]);
      setError(null);
      setLoading(false);

      return;
    }

    setLoading(true);
    setError(null);

    try {

      // Fetch only the reports endpoint.
      // Expert responses are no longer required.

      const reportList = await apiRequest<CropReport[]>(
        '/reports'
      );

      // Ignore outdated requests.
      if (currentRequest !== requestId.current) {
        return;
      }

      if (!Array.isArray(reportList)) {

        throw new Error(
          'Unexpected response from the reports API.'
        );
      }

      // Store reports returned by the backend.
      setReports(reportList);

    } catch (err) {

      if (currentRequest !== requestId.current) {
        return;
      }

      setReports([]);

      if (err instanceof ApiError && err.status === 401) {

        setError(
          'Your login session has expired. Please log in again.'
        );

      } else {

        setError(
          err instanceof Error
            ? err.message
            : 'Could not load your crop reports.'
        );

      }

    } finally {

      if (currentRequest === requestId.current) {
        setLoading(false);
      }

    }

  }, [enabled]);

  // ==========================================
  // AUTOMATIC REPORT LOADING
  // ==========================================

  useEffect(() => {

    const requestRef = requestId;

    void load();

    return () => {
      requestRef.current++;
    };

  }, [load]);

  return {
    reports,

    // Expert functionality is disabled.
    responses: EMPTY_RESPONSES,

    loading,
    error,

    refetch: load,
  };
}

// ==========================================
// PHOTO / VIDEO URL
// ==========================================

const urlCache = new Map<string, string>();

export async function getPhotoUrl(
  ref: string
): Promise<string | null> {

  if (!ref) {
    return null;
  }

  if (urlCache.has(ref)) {
    return urlCache.get(ref)!;
  }

  const url = apiUrl(ref);

  urlCache.set(ref, url);

  return url;
}

// ==========================================
// ADD MEDIA TO AN EXISTING REPORT
// ==========================================

export async function uploadReportMedia(
  reportId: string,
  file: File
): Promise<string | null> {

  try {

    const body = new FormData();
    body.append('photo', file);

    await apiRequest(
      `/reports/${encodeURIComponent(reportId)}/photo`,
      {
        method: 'POST',
        body,
      }
    );

    return null;

  } catch (err) {

    return err instanceof Error
      ? err.message
      : 'Could not upload the photo.';

  }
}

// ==========================================
// DELETE REPORT
// ==========================================

export async function deleteReport(
  reportId: string
): Promise<string | null> {

  try {

    await apiRequest(
      `/reports/${encodeURIComponent(reportId)}`,
      {
        method: 'DELETE',
      }
    );

    return null;

  } catch (err) {

    return err instanceof Error
      ? err.message
      : 'Could not delete the report.';

  }
}

// ==========================================
// UPDATE REPORT STATUS
// ==========================================

export async function setReportStatus(
  reportId: string,
  status: CropReport['status']
): Promise<string | null> {

  try {

    await apiRequest(
      `/reports/${encodeURIComponent(reportId)}/status`,
      {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      }
    );

    return null;

  } catch (err) {

    return err instanceof Error
      ? err.message
      : 'Could not update the report status.';

  }
}
