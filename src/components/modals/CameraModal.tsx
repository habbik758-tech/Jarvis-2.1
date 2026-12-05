import React, { useRef, useState, useEffect } from 'react';
import { Camera, X, RefreshCw, Sparkles, AlertCircle, Upload, Check } from 'lucide-react';
import { useAssistant } from '../../context/AssistantContext';

interface CameraModalProps {
  onClose: () => void;
  initialMode?: 'photo' | 'selfie' | 'video' | 'open';
}

export const CameraModal: React.FC<CameraModalProps> = ({ onClose, initialMode = 'photo' }) => {
  const { speakText, settings } = useAssistant();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [facingMode, setFacingMode] = useState<'user' | 'environment'>(
    initialMode === 'selfie' ? 'user' : 'environment'
  );
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [analysisResult, setAnalysisResult] = useState<string | null>(null);
  const [promptText, setPromptText] = useState<string>('Is tasveer mein kya dikh raha hai? Vistaar se batao.');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [countdown, setCountdown] = useState<number | null>(null);

  // Start Camera
  const startCamera = async (mode: 'user' | 'environment') => {
    try {
      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
      }
      setErrorMsg(null);
      const newStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: mode, width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      setStream(newStream);
      if (videoRef.current) {
        videoRef.current.srcObject = newStream;
      }
    } catch (err: any) {
      console.warn('Camera access error:', err);
      setErrorMsg('Camera access denied or unavailable. You can also upload a photo below.');
    }
  };

  useEffect(() => {
    startCamera(facingMode);
    return () => {
      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
      }
    };
  }, [facingMode]);

  const toggleFacingMode = () => {
    setFacingMode((prev) => (prev === 'user' ? 'environment' : 'user'));
  };

  const takePhotoWithCountdown = (seconds = 0) => {
    if (seconds > 0) {
      setCountdown(seconds);
      const timer = setInterval(() => {
        setCountdown((prev) => {
          if (prev && prev > 1) return prev - 1;
          clearInterval(timer);
          captureFrame();
          return null;
        });
      }, 1000);
    } else {
      captureFrame();
    }
  };

  const captureFrame = () => {
    if (!videoRef.current || !canvasRef.current) return;
    const video = videoRef.current;
    const canvas = canvasRef.current;
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
    setCapturedImage(dataUrl);

    // Automatically analyze with Gemini
    analyzeImage(dataUrl);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (uploadEvent) => {
        const result = uploadEvent.target?.result as string;
        setCapturedImage(result);
        analyzeImage(result);
      };
      reader.readAsDataURL(file);
    }
  };

  const analyzeImage = async (base64Img: string) => {
    setIsAnalyzing(true);
    setAnalysisResult(null);
    try {
      const res = await fetch('/api/vision', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: base64Img,
          prompt: promptText,
          nickname: settings.nickname,
        }),
      });

      const data = await res.json();
      if (data.description) {
        setAnalysisResult(data.description);
        speakText(data.description);
      } else {
        setAnalysisResult('Photo analyze nahi ho saki.');
      }
    } catch (e: any) {
      setAnalysisResult('Vision server error. Kripya dobara koshish karein.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const resetCamera = () => {
    setCapturedImage(null);
    setAnalysisResult(null);
    startCamera(facingMode);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-lg w-full overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Camera className="w-5 h-5 text-pink-600 dark:text-pink-400" />
            <h3 className="font-serif font-semibold text-lg text-slate-800 dark:text-slate-100">
              CameraX & Scene Vision
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Viewfinder / Preview */}
        <div className="relative bg-black flex-1 min-h-[280px] max-h-[380px] flex items-center justify-center overflow-hidden">
          {capturedImage ? (
            <img src={capturedImage} alt="Captured" className="w-full h-full object-contain" />
          ) : (
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className={`w-full h-full object-cover ${facingMode === 'user' ? 'scale-x-[-1]' : ''}`}
            />
          )}

          <canvas ref={canvasRef} className="hidden" />

          {/* Countdown indicator */}
          {countdown !== null && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/40">
              <span className="text-8xl font-bold text-white drop-shadow-lg animate-ping">
                {countdown}
              </span>
            </div>
          )}

          {/* Controls overlay when live */}
          {!capturedImage && !errorMsg && (
            <div className="absolute top-3 right-3 flex flex-col gap-2">
              <button
                onClick={toggleFacingMode}
                className="p-2.5 rounded-full bg-black/50 text-white backdrop-blur-md hover:bg-black/70 transition"
                title="Switch Camera (Front/Rear)"
              >
                <RefreshCw className="w-5 h-5" />
              </button>
            </div>
          )}

          {/* Fallback error if camera blocked */}
          {errorMsg && !capturedImage && (
            <div className="p-6 text-center text-white space-y-3">
              <AlertCircle className="w-10 h-10 text-amber-400 mx-auto" />
              <p className="text-sm text-slate-300">{errorMsg}</p>
              <label className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 rounded-xl text-white text-xs font-medium cursor-pointer hover:bg-indigo-700 transition">
                <Upload className="w-4 h-4" />
                Upload Photo from Device
                <input type="file" accept="image/*" onChange={handleFileUpload} className="hidden" />
              </label>
            </div>
          )}
        </div>

        {/* Shutter & Quick Prompt Bar */}
        <div className="p-4 bg-slate-50 dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 space-y-3">
          {/* Preset Prompts */}
          <div className="flex gap-2 overflow-x-auto pb-1 text-xs">
            <button
              onClick={() => setPromptText('Is tasveer mein kya dikh raha hai?')}
              className={`px-3 py-1 rounded-full whitespace-nowrap border transition ${
                promptText.includes('kya dikh raha')
                  ? 'bg-indigo-100 text-indigo-700 border-indigo-300 dark:bg-indigo-950 dark:text-indigo-300'
                  : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700'
              }`}
            >
              🔍 Scene Analysis
            </button>
            <button
              onClick={() => setPromptText('Is document / paper par kya likha hai? Text padh kar explain karo.')}
              className={`px-3 py-1 rounded-full whitespace-nowrap border transition ${
                promptText.includes('document')
                  ? 'bg-indigo-100 text-indigo-700 border-indigo-300 dark:bg-indigo-950 dark:text-indigo-300'
                  : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700'
              }`}
            >
              📄 Read Document
            </button>
            <button
              onClick={() => setPromptText('Mere room ya aas-paas ka vatavaran kaisa hai?')}
              className={`px-3 py-1 rounded-full whitespace-nowrap border transition ${
                promptText.includes('room')
                  ? 'bg-indigo-100 text-indigo-700 border-indigo-300 dark:bg-indigo-950 dark:text-indigo-300'
                  : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700'
              }`}
            >
              🏠 Room / Object
            </button>
          </div>

          {/* Shutter actions */}
          {!capturedImage ? (
            <div className="flex items-center justify-around pt-1">
              <label className="p-3 rounded-full bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 cursor-pointer hover:bg-slate-300 transition" title="Upload image">
                <Upload className="w-5 h-5" />
                <input type="file" accept="image/*" onChange={handleFileUpload} className="hidden" />
              </label>

              {/* Main Shutter button */}
              <button
                onClick={() => takePhotoWithCountdown(0)}
                className="w-16 h-16 rounded-full border-4 border-indigo-600 dark:border-indigo-400 bg-white dark:bg-slate-800 flex items-center justify-center p-1 shadow-lg active:scale-95 transition"
                title="Click Photo"
              >
                <div className="w-full h-full rounded-full bg-indigo-600 dark:bg-indigo-500 hover:bg-indigo-700 transition" />
              </button>

              {/* 3-Second Timer Shutter */}
              <button
                onClick={() => takePhotoWithCountdown(3)}
                className="px-3.5 py-2 rounded-2xl bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-semibold hover:bg-slate-300 transition flex items-center gap-1"
                title="3-second timer selfie"
              >
                ⏱️ 3s
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-3">
              <button
                onClick={resetCamera}
                className="flex-1 py-2.5 rounded-2xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-medium text-xs hover:bg-slate-100 dark:hover:bg-slate-800 transition"
              >
                Retake Photo
              </button>
              <button
                onClick={() => analyzeImage(capturedImage)}
                disabled={isAnalyzing}
                className="flex-1 py-2.5 rounded-2xl bg-indigo-600 text-white font-medium text-xs hover:bg-indigo-700 transition flex items-center justify-center gap-1.5 shadow-md disabled:opacity-50"
              >
                <Sparkles className="w-4 h-4" />
                {isAnalyzing ? 'Analyzing...' : 'Re-Analyze'}
              </button>
            </div>
          )}

          {/* Analysis Output Result Box */}
          {isAnalyzing && (
            <div className="p-3.5 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 flex items-center gap-3">
              <Sparkles className="w-5 h-5 text-indigo-600 dark:text-indigo-400 animate-spin" />
              <p className="text-xs text-indigo-800 dark:text-indigo-300 font-medium">
                J.A.R.V.I.S Gemini Vision ke saath photo analyze kar rahi hai...
              </p>
            </div>
          )}

          {analysisResult && (
            <div className="p-4 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 max-h-40 overflow-y-auto space-y-1.5 shadow-inner">
              <div className="flex items-center gap-2 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                <Check className="w-4 h-4" /> J.A.R.V.I.S Vision Result:
              </div>
              <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-200 font-sans">
                {analysisResult}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
