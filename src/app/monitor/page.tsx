'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { 
  FaVideo, 
  FaPlay, 
  FaStop, 
  FaBrain,
  FaExclamationTriangle,
  FaCheckCircle,
  FaClock,
  FaCamera
} from 'react-icons/fa';

interface AnalysisResult {
  is_threat: boolean;
  threat_type: string;
  severity: string;
  description: string;
  confidence: number;
  details?: string;
  timestamp: string;
}

interface Camera {
  id: string;
  name: string;
  location: string;
  status: string;
}

export default function MonitorPage() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  
  const [isStreaming, setIsStreaming] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisLog, setAnalysisLog] = useState<AnalysisResult[]>([]);
  const [currentAnalysis, setCurrentAnalysis] = useState<AnalysisResult | null>(null);
  const [cameras, setCameras] = useState<Camera[]>([]);
  const [selectedCamera, setSelectedCamera] = useState<string>('');
  const [frameCount, setFrameCount] = useState(0);
  const [threatCount, setThreatCount] = useState(0);
  const [analysisInterval] = useState(4000);
  const [error, setError] = useState<string | null>(null);

  // Fetch cameras on mount
  useEffect(() => {
    fetch('/api/cameras')
      .then(res => res.json())
      .then(data => {
        const cams = data.cameras || [];
        setCameras(cams);
        if (cams.length > 0) setSelectedCamera(cams[0].id);
      })
      .catch(err => console.error('Failed to fetch cameras:', err));
  }, []);

  // Start webcam stream
  const startStream = useCallback(async () => {
    try {
      setError(null);
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: 'environment' },
        audio: false,
      });
      
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      streamRef.current = stream;
      setIsStreaming(true);
    } catch (err) {
      setError('Camera access denied. Please allow camera permissions.');
      console.error('Failed to start stream:', err);
    }
  }, []);

  // Stop webcam stream
  const stopStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsStreaming(false);
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    setIsAnalyzing(false);
  }, []);

  // Capture a frame from the video
  const captureFrame = useCallback((): string | null => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || video.readyState < 2) return null;

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    
    ctx.drawImage(video, 0, 0);
    return canvas.toDataURL('image/jpeg', 0.7).split(',')[1];
  }, []);

  // Run a single analysis
  const runAnalysis = useCallback(async () => {
    const frame = captureFrame();
    if (!frame) return;

    setFrameCount(prev => prev + 1);
    
    try {
      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          frame, 
          cameraId: selectedCamera || undefined 
        }),
      });

      const data = await res.json();
      const result: AnalysisResult = {
        ...data.analysis,
        timestamp: new Date().toISOString(),
      };

      setCurrentAnalysis(result);
      setAnalysisLog(prev => [result, ...prev].slice(0, 50));

      if (result.is_threat) {
        setThreatCount(prev => prev + 1);
      }
    } catch (err) {
      console.error('Analysis failed:', err);
    }
  }, [captureFrame, selectedCamera]);

  // Start continuous analysis
  const startAnalysis = useCallback(() => {
    if (!isStreaming) return;
    setIsAnalyzing(true);
    runAnalysis();
    intervalRef.current = setInterval(runAnalysis, analysisInterval);
  }, [isStreaming, runAnalysis, analysisInterval]);

  // Stop continuous analysis
  const stopAnalysis = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    setIsAnalyzing(false);
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, []);

  const severityColor = (s: string) => {
    const map: Record<string, string> = {
      low: 'var(--severity-low)',
      medium: 'var(--severity-medium)',
      high: 'var(--severity-high)',
      critical: 'var(--severity-critical)',
    };
    return map[s] || 'var(--accent-emerald)';
  };

  const formatTime = (ts: string) => {
    return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  };

  return (
    <div id="monitor-page">
      <div className="page-header">
        <div className="page-header-row">
          <div>
            <h1>Live Monitor</h1>
            <p>Real-time AI threat analysis on your camera feed</p>
          </div>
          <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
            {cameras.length > 0 && (
              <select 
                className="form-select" 
                value={selectedCamera} 
                onChange={e => setSelectedCamera(e.target.value)}
                id="camera-selector"
              >
                {cameras.map(c => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            )}
            {!isStreaming ? (
              <button className="btn btn-primary" onClick={startStream} id="btn-start-stream">
                <FaPlay /> Start Camera
              </button>
            ) : (
              <button className="btn btn-danger" onClick={stopStream} id="btn-stop-stream">
                <FaStop /> Stop Camera
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="monitor-container">
        {/* Video Feed */}
        <div className="video-feed">
          <div className="video-feed-header">
            <h3>
              <FaCamera style={{ color: 'var(--text-muted)' }} />
              {cameras.find(c => c.id === selectedCamera)?.name || 'Camera Feed'}
            </h3>
            {isStreaming && (
              <span className="live-indicator">LIVE</span>
            )}
          </div>
          
          <div className="video-canvas-wrapper">
            {!isStreaming ? (
              <div className="video-placeholder">
                <div className="video-placeholder-icon"><FaVideo /></div>
                <p style={{ fontSize: '14px' }}>Camera feed is offline</p>
                <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                  Click &quot;Start Camera&quot; to begin streaming
                </p>
              </div>
            ) : null}
            <video 
              ref={videoRef} 
              playsInline 
              muted
              style={{ display: isStreaming ? 'block' : 'none' }}
            />
            <canvas ref={canvasRef} style={{ display: 'none' }} />
            
            {/* Threat Overlay */}
            {currentAnalysis?.is_threat && isAnalyzing && (
              <div style={{
                position: 'absolute',
                inset: 0,
                border: `3px solid ${severityColor(currentAnalysis.severity)}`,
                borderRadius: 'var(--radius-lg)',
                pointerEvents: 'none',
                animation: 'pulse-glow 1s infinite',
              }}>
                <div style={{
                  position: 'absolute',
                  top: '12px',
                  left: '12px',
                  background: severityColor(currentAnalysis.severity),
                  color: '#fff',
                  padding: '6px 14px',
                  borderRadius: 'var(--radius-full)',
                  fontSize: '12px',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '0.5px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                }}>
                  <FaExclamationTriangle />
                  {currentAnalysis.threat_type.replace(/_/g, ' ')} — {currentAnalysis.severity}
                </div>
              </div>
            )}
          </div>
          
          <div className="video-feed-footer">
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
              <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                <FaClock style={{ marginRight: '4px' }} />
                Frames analyzed: <strong style={{ color: 'var(--text-secondary)' }}>{frameCount}</strong>
              </span>
              <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                <FaExclamationTriangle style={{ marginRight: '4px', color: 'var(--severity-high)' }} />
                Threats: <strong style={{ color: 'var(--severity-high)' }}>{threatCount}</strong>
              </span>
            </div>
            <div style={{ display: 'flex', gap: '8px' }}>
              {isStreaming && !isAnalyzing && (
                <button className="btn btn-primary btn-sm" onClick={startAnalysis} id="btn-start-analysis">
                  <FaBrain /> Start AI Analysis
                </button>
              )}
              {isAnalyzing && (
                <button className="btn btn-secondary btn-sm" onClick={stopAnalysis} id="btn-stop-analysis">
                  <FaStop /> Pause Analysis
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Analysis Panel */}
        <div className="analysis-panel">
          <div className="analysis-panel-header">
            <h3>
              <FaBrain style={{ color: 'var(--accent-violet)' }} />
              AI Analysis Log
            </h3>
            {isAnalyzing && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <div className="spinner" style={{ width: '14px', height: '14px' }}></div>
                <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Analyzing...</span>
              </div>
            )}
          </div>
          
          <div className="analysis-log">
            {analysisLog.length === 0 ? (
              <div className="empty-state" style={{ padding: '40px 20px' }}>
                <div className="empty-state-icon" style={{ fontSize: '32px' }}><FaBrain /></div>
                <h3 style={{ fontSize: '14px' }}>No Analysis Yet</h3>
                <p style={{ fontSize: '12px' }}>Start the camera and AI analysis to see results here.</p>
              </div>
            ) : (
              analysisLog.map((entry, idx) => (
                <div key={idx} className={`analysis-entry ${entry.is_threat ? 'threat' : ''}`}>
                  <div className="analysis-entry-header">
                    <span className={`badge badge-${entry.is_threat ? entry.severity : 'active'}`} style={{ fontSize: '10px', padding: '2px 8px' }}>
                      {entry.is_threat ? (
                        <><FaExclamationTriangle style={{ fontSize: '8px' }} /> {entry.threat_type.replace(/_/g, ' ')}</>
                      ) : (
                        <><FaCheckCircle style={{ fontSize: '8px' }} /> Clear</>
                      )}
                    </span>
                    <span className="analysis-entry-time">{formatTime(entry.timestamp)}</span>
                  </div>
                  <p className="analysis-entry-desc">{entry.description}</p>
                  <div className="analysis-entry-confidence">
                    <div className="confidence-bar">
                      <div 
                        className="confidence-bar-fill" 
                        style={{ 
                          width: `${entry.confidence * 100}%`,
                          background: entry.is_threat ? severityColor(entry.severity) : 'var(--status-active)',
                        }} 
                      />
                    </div>
                    <span className="confidence-value" style={{ color: entry.is_threat ? severityColor(entry.severity) : 'var(--status-active)' }}>
                      {(entry.confidence * 100).toFixed(0)}%
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {error && (
        <div className="toast-container">
          <div className="toast toast-error">
            <FaExclamationTriangle />
            {error}
          </div>
        </div>
      )}
    </div>
  );
}
