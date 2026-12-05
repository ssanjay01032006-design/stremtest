export type YouTubeUploadState =
  | 'Preparing upload'
  | 'Uploading'
  | 'Upload interrupted'
  | 'Resuming upload'
  | 'Upload completed'
  | 'Processing video'
  | 'Ready to play'
  | 'Failed';

export interface YouTubeUploadProgress {
  state: YouTubeUploadState;
  percent: number;
  uploadedBytes: number;
  totalBytes: number;
  message?: string;
}

export interface YouTubeUploadResult {
  videoId: string;
  embedUrl: string;
  privacyStatus: string;
  processingStatus: string;
  videoStatus: 'processing' | 'ready' | 'failed';
}

export interface StartYouTubeDirectUploadOptions {
  file: File;
  lessonId: string;
  lessonTitle: string;
  courseId?: string;
  courseTitle?: string;
  durationFormatted?: string;
  deferLessonUpdate?: boolean;
  authToken?: string | null;
  signal?: AbortSignal;
  onProgress: (progress: YouTubeUploadProgress) => void;
}

// 8 MB chunk size (must be a multiple of 256 KB per Google's resumable upload protocol)
const CHUNK_SIZE = 8 * 1024 * 1024;
const MAX_RESUME_RETRIES = 3;

function parseRangeEnd(rangeHeader: string | null): number | null {
  if (!rangeHeader) return null;
  const match = rangeHeader.match(/bytes=0-(\d+)/i);
  return match ? Number(match[1]) : null;
}

function queryResumableOffset(uploadUrl: string, totalBytes: number, signal?: AbortSignal): Promise<number> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('PUT', uploadUrl, true);
    xhr.setRequestHeader('Content-Range', `bytes */${totalBytes}`);

    const onAbort = () => {
      xhr.abort();
      reject(new DOMException('Upload cancelled', 'AbortError'));
    };
    if (signal) {
      if (signal.aborted) return onAbort();
      signal.addEventListener('abort', onAbort, { once: true });
    }

    xhr.onload = () => {
      signal?.removeEventListener('abort', onAbort);
      if (xhr.status === 308) {
        const lastByte = parseRangeEnd(xhr.getResponseHeader('Range'));
        resolve(lastByte !== null ? lastByte + 1 : 0);
      } else if (xhr.status === 200 || xhr.status === 201) {
        resolve(totalBytes);
      } else {
        reject(new Error(`Unable to resume YouTube upload (HTTP ${xhr.status}).`));
      }
    };

    xhr.onerror = () => {
      signal?.removeEventListener('abort', onAbort);
      reject(new Error('Network error while checking resumable upload offset (possible CORS or connectivity issue).'));
    };

    xhr.send();
  });
}

function uploadChunkWithXHR(
  uploadUrl: string,
  chunk: Blob,
  startByte: number,
  endByte: number,
  totalBytes: number,
  mimeType: string,
  onChunkProgress: (loadedInChunk: number) => void,
  signal?: AbortSignal
): Promise<{ status: number; responseText: string; rangeHeader: string | null }> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('PUT', uploadUrl, true);
    xhr.setRequestHeader('Content-Type', mimeType || 'video/mp4');
    xhr.setRequestHeader('Content-Range', `bytes ${startByte}-${endByte}/${totalBytes}`);

    const onAbort = () => {
      xhr.abort();
      reject(new DOMException('Upload cancelled', 'AbortError'));
    };
    if (signal) {
      if (signal.aborted) return onAbort();
      signal.addEventListener('abort', onAbort, { once: true });
    }

    xhr.upload.onprogress = (evt) => {
      if (evt.lengthComputable) {
        onChunkProgress(evt.loaded);
      }
    };

    xhr.onload = () => {
      signal?.removeEventListener('abort', onAbort);
      resolve({
        status: xhr.status,
        responseText: xhr.responseText || '',
        rangeHeader: xhr.getResponseHeader('Range')
      });
    };

    xhr.onerror = () => {
      signal?.removeEventListener('abort', onAbort);
      reject(new Error('Direct browser-to-YouTube upload failed (network error or CORS blocked).'));
    };

    xhr.send(chunk);
  });
}

/**
 * Coordinates a direct browser-to-YouTube resumable upload:
 * 1. Requests a resumable upload session URL from StreamTest backend (no video bytes sent to Vercel).
 * 2. Streams file chunks directly from browser to YouTube's upload server via XMLHttpRequest.
 * 3. Validates the uploaded video resource & initial processing status via StreamTest backend.
 */
export async function startYouTubeDirectUpload(
  options: StartYouTubeDirectUploadOptions
): Promise<YouTubeUploadResult> {
  const {
    file,
    lessonId,
    lessonTitle,
    courseId,
    courseTitle,
    durationFormatted,
    deferLessonUpdate,
    authToken,
    signal,
    onProgress
  } = options;

  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (authToken) headers['Authorization'] = `Bearer ${authToken}`;

  onProgress({
    state: 'Preparing upload',
    percent: 0,
    uploadedBytes: 0,
    totalBytes: file.size,
    message: 'Creating YouTube resumable upload session...'
  });

  const sessionRes = await fetch('/api/admin/storage/youtube/create-upload-session', {
    method: 'POST',
    credentials: 'include',
    headers,
    signal,
    body: JSON.stringify({
      lessonId,
      courseId,
      lessonTitle,
      courseTitle,
      filename: file.name,
      fileSize: file.size,
      mimeType: file.type || 'video/mp4'
    })
  });

  const sessionData = await sessionRes.json().catch(() => ({}));
  if (!sessionRes.ok || !sessionData.uploadUrl) {
    throw new Error(sessionData.error || 'Failed to create YouTube resumable upload session.');
  }

  const uploadUrl: string = sessionData.uploadUrl;
  const mimeType = file.type || 'video/mp4';

  let offset = 0;
  let retries = 0;
  let youtubeVideoId = '';

  while (offset < file.size) {
    if (signal?.aborted) {
      throw new DOMException('Upload cancelled', 'AbortError');
    }

    const endByte = Math.min(offset + CHUNK_SIZE, file.size) - 1;
    const chunk = file.slice(offset, endByte + 1);

    try {
      const res = await uploadChunkWithXHR(
        uploadUrl,
        chunk,
        offset,
        endByte,
        file.size,
        mimeType,
        (loadedInChunk) => {
          const uploadedBytes = Math.min(file.size, offset + loadedInChunk);
          const percent = Math.min(99, Math.round((uploadedBytes / file.size) * 100));
          onProgress({
            state: 'Uploading',
            percent,
            uploadedBytes,
            totalBytes: file.size
          });
        },
        signal
      );

      if (res.status === 200 || res.status === 201) {
        const parsed = JSON.parse(res.responseText || '{}');
        youtubeVideoId = parsed.id || '';
        offset = file.size;
        break;
      } else if (res.status === 308) {
        const rangeEnd = parseRangeEnd(res.rangeHeader);
        offset = rangeEnd !== null ? rangeEnd + 1 : endByte + 1;
        retries = 0;
      } else if (res.status >= 500 && retries < MAX_RESUME_RETRIES) {
        retries++;
        onProgress({
          state: 'Upload interrupted',
          percent: Math.round((offset / file.size) * 100),
          uploadedBytes: offset,
          totalBytes: file.size,
          message: `YouTube returned ${res.status}. Resuming upload (attempt ${retries}/${MAX_RESUME_RETRIES})...`
        });
        await new Promise((r) => setTimeout(r, 1500 * retries));
        onProgress({
          state: 'Resuming upload',
          percent: Math.round((offset / file.size) * 100),
          uploadedBytes: offset,
          totalBytes: file.size
        });
        offset = await queryResumableOffset(uploadUrl, file.size, signal);
      } else {
        throw new Error(`YouTube upload rejected with HTTP ${res.status}: ${res.responseText}`);
      }
    } catch (err: any) {
      if (err?.name === 'AbortError') throw err;
      if (retries < MAX_RESUME_RETRIES) {
        retries++;
        onProgress({
          state: 'Upload interrupted',
          percent: Math.round((offset / file.size) * 100),
          uploadedBytes: offset,
          totalBytes: file.size,
          message: `Connection interrupted. Checking YouTube offset (attempt ${retries}/${MAX_RESUME_RETRIES})...`
        });
        await new Promise((r) => setTimeout(r, 1500 * retries));
        try {
          onProgress({
            state: 'Resuming upload',
            percent: Math.round((offset / file.size) * 100),
            uploadedBytes: offset,
            totalBytes: file.size
          });
          offset = await queryResumableOffset(uploadUrl, file.size, signal);
        } catch (probeErr: any) {
          if (retries >= MAX_RESUME_RETRIES) throw probeErr;
        }
      } else {
        throw err;
      }
    }
  }

  if (!youtubeVideoId) {
    throw new Error('YouTube upload finished but did not return a video ID.');
  }

  onProgress({
    state: 'Upload completed',
    percent: 100,
    uploadedBytes: file.size,
    totalBytes: file.size,
    message: 'Upload complete. Verifying YouTube video resource...'
  });

  const completeRes = await fetch('/api/admin/storage/youtube/complete-upload', {
    method: 'POST',
    credentials: 'include',
    headers,
    body: JSON.stringify({
      lessonId,
      courseId,
      youtubeVideoId,
      filename: file.name,
      fileSize: file.size,
      duration: durationFormatted,
      deferLessonUpdate
    })
  });

  const completeData = await completeRes.json().catch(() => ({}));
  if (!completeRes.ok || !completeData.success) {
    throw new Error(completeData.error || 'Failed to validate uploaded YouTube video.');
  }

  const videoStatus: 'processing' | 'ready' | 'failed' = completeData.videoStatus || 'processing';
  onProgress({
    state: videoStatus === 'ready' ? 'Ready to play' : videoStatus === 'failed' ? 'Failed' : 'Processing video',
    percent: 100,
    uploadedBytes: file.size,
    totalBytes: file.size
  });

  return {
    videoId: completeData.videoId,
    embedUrl: completeData.embedUrl,
    privacyStatus: completeData.privacyStatus,
    processingStatus: completeData.processingStatus,
    videoStatus
  };
}

export async function pollYouTubeVideoStatus(
  videoId: string,
  lessonId?: string,
  authToken?: string | null
): Promise<{
  videoId: string;
  privacyStatus: string;
  processingStatus: string;
  videoStatus: 'processing' | 'ready' | 'failed';
  failureReason?: string;
}> {
  const headers: Record<string, string> = {};
  if (authToken) headers['Authorization'] = `Bearer ${authToken}`;

  const qs = new URLSearchParams({ videoId });
  if (lessonId) qs.set('lessonId', lessonId);

  const res = await fetch(`/api/admin/storage/youtube/video-status?${qs.toString()}`, {
    credentials: 'include',
    headers
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || 'Failed to check YouTube video processing status.');
  }
  return data;
}
