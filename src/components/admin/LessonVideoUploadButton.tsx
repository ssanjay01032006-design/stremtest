import React, { useState, useRef, useEffect } from 'react';
import { UploadCloud, CheckCircle2, AlertCircle, RefreshCw, Trash2, Film, X, Check, Loader2, Link2 } from 'lucide-react';
import { extractVideoDuration } from '../../utils/videoDuration';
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

function extractYouTubeId(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
  try {
    const url = new URL(trimmed);
    if (url.hostname.includes('youtu.be')) {
      const id = url.pathname.replace(/^\//, '').split('/')[0];
      return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
    }
    if (url.hostname.includes('youtube.com')) {
      const v = url.searchParams.get('v');
      if (v && /^[a-zA-Z0-9_-]{11}$/.test(v)) return v;
      const parts = url.pathname.split('/').filter(Boolean);
      const idx = parts.findIndex((p) => p === 'embed' || p === 'shorts' || p === 'live');
      if (idx >= 0 && parts[idx + 1] && /^[a-zA-Z0-9_-]{11}$/.test(parts[idx + 1])) {
        return parts[idx + 1];
      }
    }
  } catch {
    return null;
  }
  return null;
}

export const LessonVideoUploadButton: React.FC<LessonVideoUploadButtonProps> = ({
  lessonId,
  lessonTitle,
  courseTitle,
  currentVideoReference,
  youtubeVideoId,
  youtubeProcessingStatus,
  videoStatus,
  videoFilename,
  videoSize,
  courseId,
  onVideoUploaded,
  onVideoRemoved,
  onDurationDetected,
  disabled
}) => {
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'upload' | 'paste'>('upload');
  const [pastedUrl, setPastedUrl] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadStatus, setUploadStatus] = useState<'idle' | 'select' | 'uploading' | 'processing' | 'success' | 'error'>('idle');
  const [ytStateLabel, setYtStateLabel] = useState<YouTubeUploadState>('Preparing upload');
  const [ytUploadedVideoId, setYtUploadedVideoId] = useState<string>(youtubeVideoId || '');
  const [progressPercent, setProgressPercent] = useState<number>(0);
  const [uploadedBytes, setUploadedBytes] = useState<number>(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const durationPromiseRef = useRef<Promise<{ formatted: string; seconds: number } | null> | null>(null);
  const pollTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const isRealYouTubeVideo = (videoRef?: string, ytId?: string): boolean => {
    if (ytId && ytId.trim().length > 0) return true;
    if (!videoRef || !videoRef.trim()) return false;
    return videoRef.includes('youtube.com/embed/');
  };

  const hasExistingVideo = isRealYouTubeVideo(currentVideoReference, youtubeVideoId);
  const isStillProcessing = hasExistingVideo && (videoStatus === 'processing' || youtubeProcessingStatus === 'processing');

  useEffect(() => {
    return () => {
      if (pollTimerRef.current) clearTimeout(pollTimerRef.current);
    };
  }, []);

  const formatFileSize = (bytes: number): string => {
    if (!bytes) return '0 B';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
  };

  const validateFile = (file: File): string | null => {
    const validExtensions = ['mp4', 'webm', 'mov', 'mkv'];
    const ext = file.name.split('.').pop()?.toLowerCase();
    if (!ext || !validExtensions.includes(ext)) {
      return 'Invalid video format. Allowed formats: MP4, WebM, MOV, MKV.';
    }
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
      setModalMode('upload');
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
    if (attempts >= 24) return;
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

  const handleAttachPastedLink = () => {
    setErrorMessage(null);
    const extractedId = extractYouTubeId(pastedUrl);
    if (!extractedId) {
      setErrorMessage('Please enter a valid YouTube Unlisted link (e.g. https://youtu.be/VIDEO_ID or https://www.youtube.com/watch?v=VIDEO_ID).');
      return;
    }
    const embedUrl = `https://www.youtube.com/embed/${extractedId}`;
    setYtUploadedVideoId(extractedId);
    onVideoUploaded(
      embedUrl,
      '',
      `youtube-${extractedId}`,
      0,
      undefined,
      undefined,
      {
        videoProvider: 'youtube',
        youtubeVideoId: extractedId,
        youtubePrivacyStatus: 'unlisted',
        youtubeProcessingStatus: 'succeeded',
        videoStatus: 'ready'
      }
    );
    setUploadStatus('success');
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
    setPastedUrl('');
    setModalMode('upload');
    setUploadStatus('select');
    setUploadModalOpen(true);
  };

  const handleRemove = () => {
    if (confirm(`Remove the attached YouTube video from "${lessonTitle}"?`)) {
      onVideoRemoved();
    }
  };

  return (
    <div style={{ position: 'relative', display: 'inline-flex', alignItems: 'center' }}>
      <input
        ref={fileInputRef}
        type="file"
        accept="video/mp4,video/webm,video/quicktime,video/x-matroska,.mp4,.webm,.mov,.mkv"
        style={{ display: 'none' }}
        onChange={handleFileChange}
        disabled={disabled || uploadStatus === 'uploading'}
      />

      {hasExistingVideo ? (
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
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
                : 'YouTube video attached'
            }
          >
            {isStillProcessing ? <Loader2 size={13} color="#E65100" /> : <CheckCircle2 size={13} color="#2E7D32" />}
            <span>
              {youtubeVideoId
                ? isStillProcessing
                  ? `YT Processing (${youtubeVideoId})`
                  : `YouTube Ready (${youtubeVideoId})`
                : 'YouTube Ready'}
            </span>
          </span>

          <button
            type="button"
            onClick={handleTriggerUpload}
            disabled={disabled}
            title="Upload or link a new YouTube video"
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
          title="Upload directly to YouTube or paste Unlisted YouTube link"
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
                    ? 'Add YouTube Lesson Video'
                    : uploadStatus === 'processing'
                    ? 'YouTube Processing Video'
                    : uploadStatus === 'success'
                    ? 'YouTube Video Attached'
                    : uploadStatus === 'error'
                    ? 'Upload Failed'
                    : 'Direct Upload to YouTube'}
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

            {selectedFile && modalMode === 'upload' && (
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
                    {formatFileSize(selectedFile.size)} • {selectedFile.type || selectedFile.name.split('.').pop()?.toUpperCase()} • Direct Browser-to-YouTube (Unlisted)
                  </div>
                </div>
              </div>
            )}

            {uploadStatus === 'select' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                  <button
                    type="button"
                    onClick={() => {
                      setModalMode('upload');
                      setErrorMessage(null);
                    }}
                    style={{
                      padding: '0.6rem 0.75rem',
                      borderRadius: '8px',
                      border: modalMode === 'upload' ? '2px solid var(--color-berry)' : '1px solid var(--border-subtle)',
                      backgroundColor: modalMode === 'upload' ? '#FFF8F5' : '#FFFFFF',
                      textAlign: 'left',
                      cursor: 'pointer'
                    }}
                  >
                    <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--color-plum)', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                      <UploadCloud size={14} /> Direct Upload
                    </div>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Browser to YouTube (Unlisted)</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setModalMode('paste');
                      setErrorMessage(null);
                    }}
                    style={{
                      padding: '0.6rem 0.75rem',
                      borderRadius: '8px',
                      border: modalMode === 'paste' ? '2px solid var(--color-berry)' : '1px solid var(--border-subtle)',
                      backgroundColor: modalMode === 'paste' ? '#FFF8F5' : '#FFFFFF',
                      textAlign: 'left',
                      cursor: 'pointer'
                    }}
                  >
                    <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--color-plum)', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                      <Link2 size={14} /> Paste YouTube Link
                    </div>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Use existing Unlisted URL</div>
                  </button>
                </div>

                {errorMessage && (
                  <div style={{ padding: '0.65rem 0.8rem', backgroundColor: '#FFEBEE', borderRadius: '8px', color: '#C62828', fontSize: '0.8rem' }}>
                    {errorMessage}
                  </div>
                )}

                {modalMode === 'upload' ? (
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
                        onClick={() => selectedFile && startYouTubeUploadFlow(selectedFile)}
                        className="btn btn-primary btn-sm"
                      >
                        Start Upload
                      </button>
                    </div>
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: 'var(--color-plum)', marginBottom: '0.35rem' }}>
                        Unlisted YouTube Video URL or ID
                      </label>
                      <input
                        type="text"
                        value={pastedUrl}
                        onChange={(e) => setPastedUrl(e.target.value)}
                        placeholder="https://youtu.be/twrKGlYH7zY or https://www.youtube.com/watch?v=..."
                        className="input-field"
                        style={{ width: '100%', fontSize: '0.85rem' }}
                      />
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
                      <button
                        type="button"
                        onClick={() => setUploadModalOpen(false)}
                        className="btn btn-secondary btn-sm"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        disabled={!pastedUrl.trim()}
                        onClick={handleAttachPastedLink}
                        className="btn btn-primary btn-sm"
                      >
                        Attach YouTube Video
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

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
                  <span>{ytStateLabel} • {progressPercent}%</span>
                  <span>{formatFileSize(uploadedBytes)} / {selectedFile ? formatFileSize(selectedFile.size) : ''}</span>
                </div>

                <div style={{ fontSize: '0.75rem', color: 'var(--color-plum)', opacity: 0.8, textAlign: 'center' }}>
                  Direct browser-to-YouTube resumable transfer (zero Vercel video bandwidth)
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
                  Video Ready on YouTube ({ytUploadedVideoId})
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  Associated with {lessonTitle}. Click &quot;Save Masterclass&quot; when done to publish your course changes.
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
                      href="/api/admin/storage/youtube/auth"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-primary btn-sm"
                      style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}
                    >
                      <UploadCloud size={14} />
                      <span>Authorize YouTube Now</span>
                    </a>
                  ) : selectedFile ? (
                    <button
                      type="button"
                      onClick={() => startYouTubeUploadFlow(selectedFile)}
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
