import React, { useState, useRef, useEffect } from 'react';
import { UploadCloud, CheckCircle2, AlertCircle, RefreshCw, Trash2, Film, X, Check, Loader2 } from 'lucide-react';
import { extractVideoDuration, extractVideoDurationFromUrl } from '../../utils/videoDuration';
import {
  startYouTubeDirectUpload,
  pollYouTubeVideoStatus,
  YouTubeUploadState
} from '../../utils/youtubeDirectUpload';

export interface YouTubeLessonMeta {
  videoProvider: 'youtube';
  youtubeVideoId: string;
  youtubePrivacyStatus: string;
  youtubeProcessingStatus: string;
  videoStatus: 'processing' | 'ready' | 'failed';
}

interface LessonVideoUploadButtonProps {
  lessonId: string;
  lessonTitle: string;
  courseTitle?: string;
  currentVideoReference?: string;
  currentDuration?: string;
  driveFileId?: string;
  videoProvider?: 'google_drive' | 'youtube';
  youtubeVideoId?: string;
  youtubeProcessingStatus?: string;
  videoStatus?: string;
  videoFilename?: string;
  videoSize?: number;
  courseId?: string;
  moduleId?: string;
  onVideoUploaded: (
    streamUrl: string,
    driveFileId: string,
    filename: string,
    sizeBytes: number,
    durationFormatted?: string,
    durationSeconds?: number,
    youtubeMeta?: YouTubeLessonMeta
  ) => void;
  onVideoRemoved: () => void;
  onDurationDetected?: (formattedDuration: string, durationSeconds: number) => void;
  disabled?: boolean;
}

export const LessonVideoUploadButton: React.FC<LessonVideoUploadButtonProps> = ({
  lessonId,
  lessonTitle,
  courseTitle,
  currentVideoReference,
  currentDuration,
  driveFileId,
  videoProvider,
  youtubeVideoId,
  youtubeProcessingStatus,
  videoStatus,
  videoFilename,
  videoSize,
  courseId,
  moduleId,
  onVideoUploaded,
  onVideoRemoved,
  onDurationDetected,
  disabled
}) => {
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [selectedProvider, setSelectedProvider] = useState<'youtube' | 'google_drive'>(
    videoProvider === 'google_drive' && !youtubeVideoId ? 'google_drive' : 'youtube'
  );
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadStatus, setUploadStatus] = useState<'idle' | 'select' | 'uploading' | 'processing' | 'success' | 'error'>('idle');
  const [ytStateLabel, setYtStateLabel] = useState<YouTubeUploadState>('Preparing upload');
  const [ytUploadedVideoId, setYtUploadedVideoId] = useState<string>(youtubeVideoId || '');
  const [progressPercent, setProgressPercent] = useState<number>(0);
  const [uploadedBytes, setUploadedBytes] = useState<number>(0);
  const [currentChunk, setCurrentChunk] = useState<number>(0);
  const [totalChunks, setTotalChunks] = useState<number>(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const durationPromiseRef = useRef<Promise<{ formatted: string; seconds: number } | null> | null>(null);
  const probedUrlRef = useRef<string>('');
  const pollTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Consider video attached ONLY if a genuine YouTube ID, Drive ID, or genuine stream URL exists
  const isRealUploadedVideo = (videoRef?: string, driveId?: string, ytId?: string): boolean => {
    if (ytId && ytId.trim().length > 0) return true;
    if (driveId && driveId.trim().length > 0) return true;
    if (!videoRef || !videoRef.trim()) return false;
    const clean = videoRef.trim();
    if (
      clean.includes('commondatastorage.googleapis.com') ||
      clean.includes('gtv-videos-bucket') ||
      clean.includes('BigBuckBunny') ||
      clean.includes('ForBigger') ||
      clean.includes('ElephantsDream') ||
      clean.includes('WeAreGoingOnBullrun') ||
      clean.includes('WhatCarCanYouGet')
    ) {
      return false;
    }
    return (
      clean.startsWith('/api/videos/stream/') ||
      clean.includes('drive.google.com') ||
      clean.includes('youtube.com/embed/')
    );
  };

  const hasExistingVideo = isRealUploadedVideo(currentVideoReference, driveFileId, youtubeVideoId);
  const isYouTubeLesson = Boolean(youtubeVideoId || videoProvider === 'youtube' || currentVideoReference?.includes('youtube.com/embed/'));
  const isStillProcessing = isYouTubeLesson && (videoStatus === 'processing' || youtubeProcessingStatus === 'processing');

  useEffect(() => {
    return () => {
      if (pollTimerRef.current) clearTimeout(pollTimerRef.current);
    };
  }, []);

  // If an existing video is attached but duration is still a default placeholder, auto-probe its metadata
  useEffect(() => {
    if (!hasExistingVideo || !currentVideoReference || !onDurationDetected) return;
    const dur = (currentDuration || '').trim();
    const isPlaceholder = !dur || dur === '15:00' || dur === '14:20' || dur === '12:00' || dur === '10:00' || dur === '00:00';
    if (!isPlaceholder) return;
    if (probedUrlRef.current === currentVideoReference) return;
    probedUrlRef.current = currentVideoReference;

    const token = localStorage.getItem('strem_auth_token');
    const probeUrl =
      token && currentVideoReference.startsWith('/api/videos/stream/') && !currentVideoReference.includes('token=')
        ? `${currentVideoReference}${currentVideoReference.includes('?') ? '&' : '?'}token=${encodeURIComponent(token)}`
        : currentVideoReference;

    extractVideoDurationFromUrl(probeUrl).then((meta) => {
      if (meta) {
        onDurationDetected(meta.formatted, meta.seconds);
      }
    });
  }, [hasExistingVideo, currentVideoReference, currentDuration, onDurationDetected]);

  const formatFileSize = (bytes: number): string => {
    if (!bytes || bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  const validateFile = (file: File): string | null => {
    const validExtensions = ['mp4', 'webm', 'mov', 'mkv', 'ogg'];
    const ext = file.name.split('.').pop()?.toLowerCase();
    if (!ext || !validExtensions.includes(ext)) {
      return 'Invalid video format. Allowed formats: MP4, WebM, MOV, MKV.';
    }
    // Limit to 15 GB
    if (file.size > 15 * 1024 * 1024 * 1024) {
      return 'Video size exceeds 15 GB maximum limit.';
    }
    return null;
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      e.target.value = '';
      const validationError = validateFile(file);
      if (validationError) {
        alert(validationError);
        return;
      }
      setErrorMessage(null);
      setSelectedFile(file);
      setUploadStatus('select');
      setUploadModalOpen(true);
    }
  };

  const pollProcessingUntilReady = async (
    videoId: string,
    embedUrl: string,
    file: File,
    detectedMeta: { formatted: string; seconds: number } | null,
    token: string | null,
    attempts = 0
  ) => {
    if (attempts >= 24) {
      // Stop background polling after ~2 minutes; video remains attached with processing status
      return;
    }
    try {
      const status = await pollYouTubeVideoStatus(videoId, lessonId, token);
      if (status.videoStatus === 'ready') {
        setYtStateLabel('Ready to play');
        setUploadStatus('success');
        onVideoUploaded(
          embedUrl,
          '',
          file.name,
          file.size,
          detectedMeta?.formatted,
          detectedMeta?.seconds,
          {
            videoProvider: 'youtube',
            youtubeVideoId: videoId,
            youtubePrivacyStatus: status.privacyStatus,
            youtubeProcessingStatus: status.processingStatus,
            videoStatus: 'ready'
          }
        );
        return;
      }
      if (status.videoStatus === 'failed') {
        setYtStateLabel('Failed');
        setUploadStatus('error');
        setErrorMessage(status.failureReason || 'YouTube video processing failed.');
        return;
      }
      pollTimerRef.current = setTimeout(() => {
        pollProcessingUntilReady(videoId, embedUrl, file, detectedMeta, token, attempts + 1);
      }, 5000);
    } catch {
      pollTimerRef.current = setTimeout(() => {
        pollProcessingUntilReady(videoId, embedUrl, file, detectedMeta, token, attempts + 1);
      }, 6000);
    }
  };

  const startYouTubeUploadFlow = async (file: File) => {
    setErrorMessage(null);
    setSelectedFile(file);
    const metaPromise = extractVideoDuration(file).then((meta) => {
      if (meta && onDurationDetected) {
        onDurationDetected(meta.formatted, meta.seconds);
      }
      return meta;
    });
    durationPromiseRef.current = metaPromise;
    setUploadModalOpen(true);
    setUploadStatus('uploading');
    setYtStateLabel('Preparing upload');
    setProgressPercent(0);
    setUploadedBytes(0);

    const abortController = new AbortController();
    abortControllerRef.current = abortController;
    const token = localStorage.getItem('strem_auth_token');

    try {
      const detectedMeta = await Promise.race([
        metaPromise,
        new Promise<null>((resolve) => setTimeout(() => resolve(null), 1500))
      ]);

      const result = await startYouTubeDirectUpload({
        file,
        lessonId,
        lessonTitle,
        courseId,
        courseTitle,
        durationFormatted: detectedMeta?.formatted,
        deferLessonUpdate: false,
        authToken: token,
        signal: abortController.signal,
        onProgress: (prog) => {
          setYtStateLabel(prog.state);
          setProgressPercent(prog.percent);
          setUploadedBytes(prog.uploadedBytes);
          if (prog.message) {
            setErrorMessage(null);
          }
        }
      });

      setYtUploadedVideoId(result.videoId);
      const finalMeta = (await durationPromiseRef.current) || detectedMeta;

      if (result.videoStatus === 'ready') {
        setYtStateLabel('Ready to play');
        setUploadStatus('success');
        onVideoUploaded(
          result.embedUrl,
          '',
          file.name,
          file.size,
          finalMeta?.formatted,
          finalMeta?.seconds,
          {
            videoProvider: 'youtube',
            youtubeVideoId: result.videoId,
            youtubePrivacyStatus: result.privacyStatus,
            youtubeProcessingStatus: result.processingStatus,
            videoStatus: 'ready'
          }
        );
      } else if (result.videoStatus === 'failed') {
        setYtStateLabel('Failed');
        setUploadStatus('error');
        setErrorMessage('YouTube rejected or failed to process this video. Existing lesson video was preserved.');
      } else {
        setYtStateLabel('Processing video');
        setUploadStatus('processing');
        onVideoUploaded(
          result.embedUrl,
          '',
          file.name,
          file.size,
          finalMeta?.formatted,
          finalMeta?.seconds,
          {
            videoProvider: 'youtube',
            youtubeVideoId: result.videoId,
            youtubePrivacyStatus: result.privacyStatus,
            youtubeProcessingStatus: result.processingStatus,
            videoStatus: 'processing'
          }
        );
        pollProcessingUntilReady(result.videoId, result.embedUrl, file, finalMeta, token, 0);
      }
    } catch (err: any) {
      if (err?.name === 'AbortError' || err?.message?.includes('cancelled')) {
        setUploadStatus('idle');
        setUploadModalOpen(false);
      } else {
        console.error('YouTube direct upload error:', err);
        setYtStateLabel('Failed');
        setUploadStatus('error');
        setErrorMessage(err?.message || 'Direct YouTube upload failed. Existing lesson video was preserved.');
      }
    } finally {
      abortControllerRef.current = null;
    }
  };

  const startUploadFlow = async (file: File) => {
    if (selectedProvider === 'youtube') {
      return startYouTubeUploadFlow(file);
    }
    setErrorMessage(null);
    const validationError = validateFile(file);
    if (validationError) {
      alert(validationError);
      return;
    }

    setSelectedFile(file);
    const metaPromise = extractVideoDuration(file).then((meta) => {
      if (meta && onDurationDetected) {
        onDurationDetected(meta.formatted, meta.seconds);
      }
      return meta;
    });
    durationPromiseRef.current = metaPromise;
    setUploadModalOpen(true);
    setUploadStatus('uploading');
    setProgressPercent(0);
    setUploadedBytes(0);

    const abortController = new AbortController();
    abortControllerRef.current = abortController;

    const token = localStorage.getItem('strem_auth_token');
    const authHeaders: Record<string, string> = token ? { Authorization: `Bearer ${token}` } : {};

    const retryAsync = async <T,>(fn: () => Promise<T>, maxAttempts = 3): Promise<T> => {
      let lastErr: any;
      for (let attempt = 1; attempt <= maxAttempts; attempt++) {
        if (abortController.signal.aborted) throw new Error('Upload cancelled by user.');
        try {
          return await fn();
        } catch (err: any) {
          lastErr = err;
          if (abortController.signal.aborted || attempt === maxAttempts) throw err;
          await new Promise(r => setTimeout(r, 600 * attempt));
        }
      }
      throw lastErr;
    };

    try {
      // Step 1: Initiate resumable upload session
      const initRes = await fetch('/api/admin/videos/initiate-upload', {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders
        },
        body: JSON.stringify({
          filename: file.name,
          fileSize: file.size,
          mimeType: file.type || 'video/mp4',
          lessonId,
          courseId: courseId || 'temp',
          moduleId: moduleId || 'temp',
          deferLessonUpdate: true
        }),
        signal: abortController.signal
      });

      if (!initRes.ok) {
        const errorData = await initRes.json().catch(() => ({}));
        throw new Error(errorData.error || `Upload session initiation failed (${initRes.status})`);
      }

      const { uploadSessionId, resumableUrl } = await initRes.json();
      if (!uploadSessionId) {
        throw new Error('Server did not return an upload session token.');
      }

      let finalStreamUrl = '';
      let finalDriveFileId = '';
      let usedDirectUpload = Boolean(resumableUrl);
      let activeSessionId = uploadSessionId;

      // Step 2A: Fast Direct Browser -> Google Drive Upload (8 MB chunks, bypasses Vercel 10s/4.5MB limits)
      if (usedDirectUpload && resumableUrl) {
        const directChunkSize = 8 * 1024 * 1024;
        const directChunks = Math.ceil(file.size / directChunkSize);
        setTotalChunks(directChunks);
        setCurrentChunk(0);

        let directBytesSent = 0;
        try {
          for (let i = 0; i < directChunks; i++) {
            if (abortController.signal.aborted) {
              throw new Error('Upload cancelled by user.');
            }
            const start = i * directChunkSize;
            const end = Math.min(start + directChunkSize, file.size);
            const chunkBlob = file.slice(start, end);
            setCurrentChunk(i + 1);

            const driveRes = await retryAsync(async () => {
              const chunkTimeoutCtrl = new AbortController();
              const onParentAbort = () => chunkTimeoutCtrl.abort();
              abortController.signal.addEventListener('abort', onParentAbort, { once: true });
              // Fail fast (10s on first chunk, 45s on subsequent) so stalled CORS/sockets never hang at 0%
              const timer = setTimeout(() => chunkTimeoutCtrl.abort(), i === 0 ? 10000 : 45000);
              try {
                const r = await fetch(resumableUrl, {
                  method: 'PUT',
                  headers: {
                    'Content-Range': `bytes ${start}-${end - 1}/${file.size}`
                  },
                  body: chunkBlob,
                  signal: chunkTimeoutCtrl.signal
                });
                // Google Drive returns 308 while in progress, 200/201 when complete
                if (r.status !== 308 && r.status !== 200 && r.status !== 201) {
                  throw new Error(`Direct upload status ${r.status}`);
                }
                return r;
              } finally {
                clearTimeout(timer);
                abortController.signal.removeEventListener('abort', onParentAbort);
              }
            }, i === 0 ? 1 : 3);

            directBytesSent = end;
            setUploadedBytes(end);
            setProgressPercent(Math.round((end / file.size) * 100));

            if (driveRes.status === 200 || driveRes.status === 201) {
              const driveData = await driveRes.json();
              const completeRes = await fetch('/api/admin/videos/complete-upload', {
                method: 'POST',
                credentials: 'include',
                headers: {
                  'Content-Type': 'application/json',
                  ...authHeaders
                },
                body: JSON.stringify({
                  sessionId: activeSessionId,
                  driveFileId: driveData.id
                }),
                signal: abortController.signal
              });
              if (!completeRes.ok) {
                const completeErr = await completeRes.json().catch(() => ({}));
                throw new Error(completeErr.error || 'Failed to finalize uploaded video.');
              }
              const completeJson = await completeRes.json();
              finalStreamUrl = completeJson.streamUrl || '';
              finalDriveFileId = completeJson.driveFileId || driveData.id || '';
            }
          }
        } catch (directErr: any) {
          if (abortController.signal.aborted) throw directErr;
          console.warn('Direct Google Drive upload unavailable, falling back to chunked proxy:', directErr?.message);
          usedDirectUpload = false;
          // If partial bytes were already sent to the direct session, initiate a clean session for proxy fallback
          if (directBytesSent > 0) {
            setUploadedBytes(0);
            setProgressPercent(0);
            const reInitRes = await fetch('/api/admin/videos/initiate-upload', {
              method: 'POST',
              credentials: 'include',
              headers: { 'Content-Type': 'application/json', ...authHeaders },
              body: JSON.stringify({
                filename: file.name,
                fileSize: file.size,
                mimeType: file.type || 'video/mp4',
                lessonId,
                courseId: courseId || 'temp',
                moduleId: moduleId || 'temp',
                deferLessonUpdate: true
              }),
              signal: abortController.signal
            });
            if (!reInitRes.ok) {
              throw new Error('Could not re-initiate fallback upload session.');
            }
            const reInitData = await reInitRes.json();
            activeSessionId = reInitData.uploadSessionId;
          }
        }
      }

      // Step 2B: Reliable Fallback via Backend Proxy (1.5 MB chunks with automatic retries)
      if (!usedDirectUpload) {
        const proxyChunkSize = 1536 * 1024; // 1.5 MB (6 x 256 KB, well under Vercel 4.5MB & 10s timeout)
        const proxyChunks = Math.ceil(file.size / proxyChunkSize);
        setTotalChunks(proxyChunks);
        setCurrentChunk(0);

        for (let i = 0; i < proxyChunks; i++) {
          if (abortController.signal.aborted) {
            throw new Error('Upload cancelled by user.');
          }

          const start = i * proxyChunkSize;
          const end = Math.min(start + proxyChunkSize, file.size);
          const chunkBlob = file.slice(start, end);

          setCurrentChunk(i + 1);

          const chunkResult = await retryAsync(async () => {
            const chunkTimeoutCtrl = new AbortController();
            const onParentAbort = () => chunkTimeoutCtrl.abort();
            abortController.signal.addEventListener('abort', onParentAbort, { once: true });
            const timer = setTimeout(() => chunkTimeoutCtrl.abort(), 25000);
            try {
              const chunkRes = await fetch(
                `/api/admin/videos/upload-chunk?sessionId=${encodeURIComponent(activeSessionId)}&start=${start}&end=${end}&total=${file.size}`,
                {
                  method: 'POST',
                  credentials: 'include',
                  headers: {
                    'Content-Type': 'application/octet-stream',
                    ...authHeaders
                  },
                  body: chunkBlob,
                  signal: chunkTimeoutCtrl.signal
                }
              );

              if (!chunkRes.ok) {
                const chunkErr = await chunkRes.json().catch(() => ({}));
                throw new Error(chunkErr.error || `Chunk ${i + 1}/${proxyChunks} upload failed.`);
              }
              return chunkRes.json();
            } finally {
              clearTimeout(timer);
              abortController.signal.removeEventListener('abort', onParentAbort);
            }
          });

          setUploadedBytes(end);
          setProgressPercent(Math.round((end / file.size) * 100));

          if (chunkResult.success && chunkResult.streamUrl) {
            finalStreamUrl = chunkResult.streamUrl;
            finalDriveFileId = chunkResult.driveFileId || '';
          }
        }
      }

      const streamUrl = finalStreamUrl || `/api/videos/stream/${lessonId}`;
      const detectedMeta = durationPromiseRef.current ? await durationPromiseRef.current : null;
      setUploadStatus('success');
      setProgressPercent(100);

      // Associate with lesson state (including auto-detected duration)
      onVideoUploaded(
        streamUrl,
        finalDriveFileId,
        file.name,
        file.size,
        detectedMeta?.formatted,
        detectedMeta?.seconds
      );

      // Automatically close modal after brief checkmark
      setTimeout(() => {
        setUploadModalOpen(false);
        setUploadStatus('idle');
        setSelectedFile(null);
      }, 1500);

    } catch (err: any) {
      if (err.name === 'AbortError' || err.message?.includes('cancelled')) {
        setUploadStatus('idle');
        setUploadModalOpen(false);
      } else {
        console.error('Video upload error:', err);
        setUploadStatus('error');
        setErrorMessage(err.message || 'Video upload failed. Please ensure Google Drive is authorized.');
      }
    } finally {
      abortControllerRef.current = null;
    }
  };

  const handleCancelUpload = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    setUploadModalOpen(false);
    setUploadStatus('idle');
    setSelectedFile(null);
  };

  const handleTriggerUpload = () => {
    setErrorMessage(null);
    setSelectedFile(null);
    setUploadStatus('select');
    setUploadModalOpen(true);
  };

  const handleRemove = () => {
    if (confirm(`Remove the attached video from "${lessonTitle}"?`)) {
      onVideoRemoved();
    }
  };

  return (
    <div style={{ position: 'relative', display: 'inline-flex', alignItems: 'center' }}>
      {/* Hidden native file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="video/mp4,video/webm,video/quicktime,video/x-matroska,.mp4,.webm,.mov,.mkv"
        style={{ display: 'none' }}
        onChange={handleFileChange}
        disabled={disabled || uploadStatus === 'uploading'}
      />

      {/* Upload Video Button or Attached Video Actions */}
      {hasExistingVideo ? (
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
          {/* Status Badge */}
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.3rem',
              padding: '0.28rem 0.55rem',
              fontSize: '0.74rem',
              fontWeight: 600,
              borderRadius: '6px',
              backgroundColor: isStillProcessing ? '#FFF8E1' : '#E8F5E9',
              color: isStillProcessing ? '#E65100' : '#2E7D32',
              border: isStillProcessing ? '1px solid #FFE0B2' : '1px solid #C8E6C9',
              whiteSpace: 'nowrap'
            }}
            title={
              youtubeVideoId
                ? `YouTube Unlisted (${youtubeVideoId}) — ${youtubeProcessingStatus || videoStatus || 'ready'}`
                : videoFilename
                ? `${videoFilename}${videoSize ? ` (${formatFileSize(videoSize)})` : ''}`
                : 'Video attached'
            }
          >
            {isStillProcessing ? <Loader2 size={13} color="#E65100" /> : <CheckCircle2 size={13} color="#2E7D32" />}
            <span>
              {youtubeVideoId
                ? isStillProcessing
                  ? `YT Processing (${youtubeVideoId})`
                  : `YouTube Ready (${youtubeVideoId})`
                : 'Video Ready'}
            </span>
          </span>

          {/* Direct Replace Video Button */}
          <button
            type="button"
            onClick={handleTriggerUpload}
            disabled={disabled}
            title="Upload a new video to replace current video"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.25rem',
              padding: '0.28rem 0.45rem',
              fontSize: '0.72rem',
              fontWeight: 500,
              borderRadius: '6px',
              backgroundColor: '#FFFFFF',
              color: 'var(--text-muted)',
              border: '1px solid var(--border-subtle)',
              cursor: 'pointer',
              whiteSpace: 'nowrap'
            }}
          >
            <RefreshCw size={11} />
            <span>Replace</span>
          </button>

          {/* Direct Remove Video Button */}
          <button
            type="button"
            onClick={handleRemove}
            disabled={disabled}
            title="Remove attached video from lesson"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              padding: '0.28rem 0.4rem',
              fontSize: '0.72rem',
              borderRadius: '6px',
              backgroundColor: '#FFFFFF',
              color: '#D32F2F',
              border: '1px solid #FFCDD2',
              cursor: 'pointer'
            }}
          >
            <Trash2 size={12} />
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={handleTriggerUpload}
          disabled={disabled}
          title="Upload video from PC to Google Drive"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.35rem',
            padding: '0.3rem 0.7rem',
            fontSize: '0.75rem',
            fontWeight: 600,
            borderRadius: '6px',
            backgroundColor: '#FFFFFF',
            color: 'var(--color-berry)',
            border: '1px solid rgba(139, 58, 74, 0.35)',
            cursor: 'pointer',
            whiteSpace: 'nowrap',
            boxShadow: '0 1px 2px rgba(0,0,0,0.03)',
            transition: 'all 0.15s ease'
          }}
        >
          <UploadCloud size={13} />
          <span>Upload Video</span>
        </button>
      )}

      {/* Progress / Uploading Modal */}
      {uploadModalOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 9999,
            backgroundColor: 'rgba(0,0,0,0.6)',
            backdropFilter: 'blur(3px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1rem'
          }}
        >
          <div
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: '14px',
              maxWidth: '480px',
              width: '100%',
              padding: '1.75rem',
              boxShadow: '0 20px 40px rgba(0,0,0,0.25)',
              border: '1px solid var(--border-subtle)'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.15rem', color: 'var(--color-plum)', fontWeight: 600 }}>
                  {uploadStatus === 'select'
                    ? 'Upload Lesson Video'
                    : uploadStatus === 'processing'
                    ? 'YouTube Processing Video'
                    : uploadStatus === 'success'
                    ? 'Upload Complete'
                    : uploadStatus === 'error'
                    ? 'Upload Failed'
                    : selectedProvider === 'youtube'
                    ? 'Direct Upload to YouTube'
                    : 'Uploading Video to Google Drive'}
                </h3>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
                  Lesson: {lessonTitle}
                </div>
              </div>
              {uploadStatus !== 'uploading' && (
                <button
                  type="button"
                  onClick={() => setUploadModalOpen(false)}
                  style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}
                >
                  <X size={18} />
                </button>
              )}
            </div>

            {selectedFile && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.75rem',
                  padding: '0.75rem',
                  backgroundColor: 'var(--color-cream)',
                  borderRadius: '8px',
                  marginBottom: '1.25rem'
                }}
              >
                <Film size={24} color="var(--color-berry)" style={{ flexShrink: 0 }} />
                <div style={{ overflow: 'hidden', flex: 1 }}>
                  <div style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--color-plum)', textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>
                    {selectedFile.name}
                  </div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    {formatFileSize(selectedFile.size)} • {selectedFile.type || selectedFile.name.split('.').pop()?.toUpperCase()} • {selectedProvider === 'youtube' ? 'Direct Browser-to-YouTube (Unlisted)' : 'Google Drive Storage'}
                  </div>
                </div>
              </div>
            )}

            {/* Provider & File Selection View */}
            {uploadStatus === 'select' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <div>
                  <div style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--color-plum)', marginBottom: '0.4rem' }}>
                    Video Storage Provider
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                    <button
                      type="button"
                      onClick={() => setSelectedProvider('youtube')}
                      style={{
                        padding: '0.6rem 0.75rem',
                        borderRadius: '8px',
                        border: selectedProvider === 'youtube' ? '2px solid var(--color-berry)' : '1px solid var(--border-subtle)',
                        backgroundColor: selectedProvider === 'youtube' ? '#FFF8F5' : '#FFFFFF',
                        textAlign: 'left',
                        cursor: 'pointer'
                      }}
                    >
                      <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--color-plum)' }}>YouTube (Unlisted)</div>
                      <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Direct browser upload</div>
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedProvider('google_drive')}
                      style={{
                        padding: '0.6rem 0.75rem',
                        borderRadius: '8px',
                        border: selectedProvider === 'google_drive' ? '2px solid var(--color-berry)' : '1px solid var(--border-subtle)',
                        backgroundColor: selectedProvider === 'google_drive' ? '#FFF8F5' : '#FFFFFF',
                        textAlign: 'left',
                        cursor: 'pointer'
                      }}
                    >
                      <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--color-plum)' }}>Google Drive</div>
                      <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Private backend proxy</div>
                    </button>
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.6rem' }}>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="btn btn-secondary btn-sm"
                  >
                    {selectedFile ? 'Change Video File' : 'Choose Video File'}
                  </button>
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <button
                      type="button"
                      onClick={() => setUploadModalOpen(false)}
                      className="btn btn-secondary btn-sm"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={!selectedFile}
                      onClick={() => selectedFile && startUploadFlow(selectedFile)}
                      className="btn btn-primary btn-sm"
                    >
                      Start Upload
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Uploading progress view */}
            {uploadStatus === 'uploading' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                <div style={{ width: '100%', height: '10px', backgroundColor: '#E0D6D2', borderRadius: '5px', overflow: 'hidden' }}>
                  <div
                    style={{
                      width: `${progressPercent}%`,
                      height: '100%',
                      backgroundColor: 'var(--color-berry)',
                      transition: 'width 0.25s ease-out'
                    }}
                  />
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                  <span>{selectedProvider === 'youtube' ? `${ytStateLabel} • ${progressPercent}%` : `${progressPercent}% completed`}</span>
                  <span>{formatFileSize(uploadedBytes)} / {selectedFile ? formatFileSize(selectedFile.size) : ''}</span>
                </div>

                <div style={{ fontSize: '0.75rem', color: 'var(--color-plum)', opacity: 0.8, textAlign: 'center' }}>
                  {selectedProvider === 'youtube'
                    ? 'Direct browser-to-YouTube resumable transfer (zero Vercel video bandwidth)'
                    : `Chunk ${currentChunk} of ${totalChunks} • Direct private backend stream`}
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '0.5rem' }}>
                  <button
                    type="button"
                    onClick={handleCancelUpload}
                    className="btn btn-secondary btn-sm"
                    style={{ fontSize: '0.8rem' }}
                  >
                    Cancel Upload
                  </button>
                </div>
              </div>
            )}

            {/* YouTube Processing view */}
            {uploadStatus === 'processing' && (
              <div style={{ textAlign: 'center', padding: '1rem 0' }}>
                <div style={{ fontSize: '0.95rem', fontWeight: 600, color: '#E65100', marginBottom: '0.4rem' }}>
                  {ytStateLabel} — YouTube ID: <code>{ytUploadedVideoId}</code>
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '1rem' }}>
                  Upload finished directly to YouTube (Unlisted). Checking processing status automatically...
                </div>
                <button
                  type="button"
                  onClick={() => setUploadModalOpen(false)}
                  className="btn btn-secondary btn-sm"
                >
                  Continue Editing (Check in Background)
                </button>
              </div>
            )}

            {/* Success view */}
            {uploadStatus === 'success' && (
              <div style={{ textAlign: 'center', padding: '1rem 0' }}>
                <div
                  style={{
                    width: '50px',
                    height: '50px',
                    borderRadius: '50%',
                    backgroundColor: '#E8F5E9',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    margin: '0 auto 0.75rem auto'
                  }}
                >
                  <Check size={28} color="#2E7D32" />
                </div>
                <div style={{ fontSize: '0.95rem', fontWeight: 600, color: '#2E7D32', marginBottom: '0.3rem' }}>
                  {selectedProvider === 'youtube' ? `Video Ready on YouTube (${ytUploadedVideoId})` : 'Video Ready on Google Drive'}
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  Associated with {lessonTitle}. Click "Save Masterclass" when done to publish your course changes.
                </div>
                <div style={{ display: 'flex', justifyContent: 'center', marginTop: '1.2rem' }}>
                  <button
                    type="button"
                    onClick={() => setUploadModalOpen(false)}
                    className="btn btn-primary btn-sm"
                    style={{ padding: '0.4rem 1.4rem' }}
                  >
                    Done
                  </button>
                </div>
              </div>
            )}

            {/* Error view */}
            {uploadStatus === 'error' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '0.6rem',
                    padding: '0.75rem',
                    backgroundColor: '#FFEBEE',
                    borderRadius: '8px',
                    color: '#C62828',
                    fontSize: '0.82rem'
                  }}
                >
                  <AlertCircle size={18} style={{ flexShrink: 0, marginTop: '2px' }} />
                  <div>{errorMessage}</div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
                  <button
                    type="button"
                    onClick={() => setUploadModalOpen(false)}
                    className="btn btn-secondary btn-sm"
                  >
                    Dismiss
                  </button>
                  {errorMessage?.includes('Admin Settings') ? (
                    <a
                      href={selectedProvider === 'youtube' ? '/api/admin/storage/youtube/auth' : '/api/admin/storage/google-drive/auth'}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-primary btn-sm"
                      style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}
                    >
                      <UploadCloud size={14} />
                      <span>{selectedProvider === 'youtube' ? 'Authorize YouTube Now' : 'Authorize Google Drive Now'}</span>
                    </a>
                  ) : selectedFile ? (
                    <button
                      type="button"
                      onClick={() => startUploadFlow(selectedFile)}
                      className="btn btn-primary btn-sm"
                    >
                      Retry Upload
                    </button>
                  ) : null}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
