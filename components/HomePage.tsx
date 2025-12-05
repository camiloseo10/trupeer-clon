import React, { useRef, useState, useEffect } from 'react';
import { ScreenIcon } from './icons/ScreenIcon';
import { UploadIcon } from './icons/UploadIcon';
import CameraOptions from './CameraOptions';
import { CameraLayout } from '../types';

interface HomePageProps {
  onStartProcessing: (file: File) => void;
}

const HomePage: React.FC<HomePageProps> = ({ onStartProcessing }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isRecording, setIsRecording] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const [error, setError] = useState<string | null>(null);

  const [audioDevices, setAudioDevices] = useState<MediaDeviceInfo[]>([]);
  const [videoDevices, setVideoDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedAudioDeviceId, setSelectedAudioDeviceId] = useState('');
  const [selectedVideoDeviceId, setSelectedVideoDeviceId] = useState('');
  const [cameraLayout, setCameraLayout] = useState<CameraLayout>(CameraLayout.Circle);

  const animationFrameRef = useRef(0);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const screenVideoRef = useRef<HTMLVideoElement>(null);
  const cameraVideoRef = useRef<HTMLVideoElement>(null);
  const streamsRef = useRef<{ user?: MediaStream; display?: MediaStream }>({});

  useEffect(() => {
    const getDevices = async () => {
      try {
        // This won't trigger a permission prompt if called before getUserMedia.
        // Labels will be empty if permissions are not granted, which is acceptable for now.
        const devices = await navigator.mediaDevices.enumerateDevices();
        const audio = devices.filter(device => device.kind === 'audioinput');
        const video = devices.filter(device => device.kind === 'videoinput');
        
        setAudioDevices(audio);
        if (audio.length > 0 && !selectedAudioDeviceId) {
          setSelectedAudioDeviceId(audio[0].deviceId);
        }
        
        setVideoDevices(video);
        if (video.length > 0 && !selectedVideoDeviceId) {
          setSelectedVideoDeviceId(video[0].deviceId);
        }
      } catch (err) {
        console.error("Error getting media devices:", err);
        setError("No se pudieron obtener los dispositivos de medios.");
      }
    };
    
    getDevices();
    // Add event listener to update devices on change
    navigator.mediaDevices.addEventListener('devicechange', getDevices);

    // Cleanup listener on component unmount
    return () => {
      navigator.mediaDevices.removeEventListener('devicechange', getDevices);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      onStartProcessing(file);
    }
  };
  
  const startRecording = async () => {
    setError(null);
    setIsRecording(true);
    recordedChunksRef.current = [];

    try {
      const displayStream = await navigator.mediaDevices.getDisplayMedia({
        video: { cursor: "always" } as any,
        audio: false, 
      });

      let userStream: MediaStream | null = null;
      if (cameraLayout !== CameraLayout.None) {
          userStream = await navigator.mediaDevices.getUserMedia({
              audio: {
                  deviceId: selectedAudioDeviceId ? { exact: selectedAudioDeviceId } : undefined,
                  echoCancellation: true,
                  noiseSuppression: true,
              },
              video: {
                  deviceId: selectedVideoDeviceId ? { exact: selectedVideoDeviceId } : undefined,
                  width: 1280,
                  height: 720,
                  frameRate: 15,
              },
          });
      } else {
          userStream = await navigator.mediaDevices.getUserMedia({
              audio: {
                  deviceId: selectedAudioDeviceId ? { exact: selectedAudioDeviceId } : undefined,
                  echoCancellation: true,
                  noiseSuppression: true,
              },
              video: false,
          });
      }
      
      // After permissions are granted, re-enumerate devices to get full labels
      const devices = await navigator.mediaDevices.enumerateDevices();
      setAudioDevices(devices.filter(d => d.kind === 'audioinput'));
      setVideoDevices(devices.filter(d => d.kind === 'videoinput'));

      streamsRef.current = { display: displayStream, user: userStream };

      displayStream.getVideoTracks()[0].onended = () => stopRecording();

      const canvas = canvasRef.current!;
      const ctx = canvas.getContext('2d')!;
      const screenVideo = screenVideoRef.current!;
      const cameraVideo = cameraVideoRef.current!;

      screenVideo.srcObject = displayStream;
      
      const screenVideoPromise = new Promise(resolve => { screenVideo.onloadedmetadata = resolve; });
      const videoPromises = [screenVideoPromise];
      
      if (cameraLayout !== CameraLayout.None && userStream) {
          cameraVideo.srcObject = userStream;
          videoPromises.push(new Promise(resolve => { cameraVideo.onloadedmetadata = resolve; }));
      }

      await Promise.all(videoPromises);

      screenVideo.play();
      if (cameraLayout !== CameraLayout.None) {
        cameraVideo.play();
      }

      canvas.width = screenVideo.videoWidth;
      canvas.height = screenVideo.videoHeight;
      
      const drawLoop = () => {
        ctx.drawImage(screenVideo, 0, 0, canvas.width, canvas.height);
        
        if (cameraLayout !== CameraLayout.None && cameraVideo.srcObject) {
            const margin = canvas.width * 0.015;
            const cameraAspectRatio = cameraVideo.videoWidth / cameraVideo.videoHeight || 16 / 9;

            ctx.save();
            switch (cameraLayout) {
              case CameraLayout.Circle: {
                const radius = canvas.width / 12;
                const cameraX = canvas.width - radius - margin;
                const cameraY = canvas.height - radius - margin;
                ctx.beginPath();
                ctx.arc(cameraX, cameraY, radius, 0, Math.PI * 2, true);
                ctx.clip();
                const sx = (cameraVideo.videoWidth - cameraVideo.videoHeight) / 2; // crop to square
                ctx.drawImage(cameraVideo, sx, 0, cameraVideo.videoHeight, cameraVideo.videoHeight, cameraX - radius, cameraY - radius, radius * 2, radius * 2);
                break;
              }
              case CameraLayout.VerticalRect: {
                const cameraHeight = canvas.height / 3.5;
                const cameraWidth = cameraHeight / cameraAspectRatio;
                ctx.drawImage(cameraVideo, canvas.width - cameraWidth - margin, canvas.height - cameraHeight - margin, cameraWidth, cameraHeight);
                break;
              }
              case CameraLayout.HorizontalRect: {
                const cameraWidth = canvas.width / 4;
                const cameraHeight = cameraWidth / cameraAspectRatio;
                ctx.drawImage(cameraVideo, canvas.width - cameraWidth - margin, canvas.height - cameraHeight - margin, cameraWidth, cameraHeight);
                break;
              }
              case CameraLayout.FullHeightVertical: {
                const cameraWidth = canvas.width / 5;
                const cameraHeight = canvas.height;
                ctx.drawImage(cameraVideo, canvas.width - cameraWidth, 0, cameraWidth, cameraHeight);
                break;
              }
            }
            ctx.restore();
        }

        animationFrameRef.current = requestAnimationFrame(drawLoop);
      };
      drawLoop();

      const canvasStream = canvas.captureStream(30);
      const audioTracks = userStream.getAudioTracks();
      const finalStream = new MediaStream([...canvasStream.getVideoTracks(), ...audioTracks]);

      const mimeType = 'video/webm; codecs=vp8,opus';
      mediaRecorderRef.current = new MediaRecorder(finalStream, { mimeType });

      mediaRecorderRef.current.ondataavailable = (event) => {
        if (event.data.size > 0) {
          recordedChunksRef.current.push(event.data);
        }
      };

      mediaRecorderRef.current.onstop = () => {
        const blob = new Blob(recordedChunksRef.current, { type: 'video/webm' });
        const file = new File([blob], 'recording.webm', { type: 'video/webm' });
        onStartProcessing(file);
      };
      
      mediaRecorderRef.current.start();

    } catch (err) {
      console.error("Error starting screen recording:", err);
      if (err instanceof DOMException && err.name === 'NotAllowedError') {
        setError("Permiso denegado. Para grabar, por favor concede acceso a tu pantalla y dispositivos. Es posible que debas cambiar los permisos en la configuración de tu navegador para este sitio.");
      } else {
        setError("No se pudo iniciar la grabación de pantalla. Asegúrate de tener los permisos necesarios y que ningún otro programa esté usando tu cámara o micrófono.");
      }
      stopRecording();
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.stop();
    }
    
    cancelAnimationFrame(animationFrameRef.current);

    streamsRef.current.user?.getTracks().forEach(track => track.stop());
    streamsRef.current.display?.getTracks().forEach(track => track.stop());

    if (screenVideoRef.current) screenVideoRef.current.srcObject = null;
    if (cameraVideoRef.current) cameraVideoRef.current.srcObject = null;
    
    streamsRef.current = {};
    setIsRecording(false);
  };

  const handleRecordClick = () => {
    if (isRecording) {
      stopRecording();
    } else {
      startRecording();
    }
  };

  return (
    <div className="w-full max-w-4xl text-center">
      <h1 className="text-4xl md:text-5xl font-extrabold text-white mb-4">
        Crea Videos y Guías en Segundos con IA
      </h1>
      <p className="text-lg md:text-xl text-gray-400 mb-8 max-w-2xl mx-auto">
        Graba tu pantalla o sube un video, y nuestra IA lo transformará en un tutorial pulido con una guía paso a paso, automáticamente.
      </p>

      <div className="flex flex-col md:flex-row items-center justify-center gap-4 mb-6 max-w-2xl mx-auto">
        <div className="w-full">
            <label htmlFor="mic-select" className="block text-sm font-medium text-gray-400 mb-1 text-left">Micrófono</label>
            <select 
              id="mic-select" 
              value={selectedAudioDeviceId} 
              onChange={e => setSelectedAudioDeviceId(e.target.value)} 
              disabled={isRecording} 
              className="w-full bg-gray-700 border border-gray-600 rounded-md shadow-sm py-2 px-3 text-white focus:outline-none focus:ring-purple-500 focus:border-purple-500"
            >
                {audioDevices.map(device => (
                    <option key={device.deviceId} value={device.deviceId}>{device.label || `Micrófono ${device.deviceId.substring(0, 8)}`}</option>
                ))}
            </select>
        </div>
        <div className="w-full">
            <label htmlFor="cam-select" className="block text-sm font-medium text-gray-400 mb-1 text-left">Cámara</label>
            <select 
              id="cam-select" 
              value={selectedVideoDeviceId} 
              onChange={e => setSelectedVideoDeviceId(e.target.value)} 
              disabled={isRecording || cameraLayout === CameraLayout.None} 
              className="w-full bg-gray-700 border border-gray-600 rounded-md shadow-sm py-2 px-3 text-white focus:outline-none focus:ring-purple-500 focus:border-purple-500 disabled:opacity-50 disabled:cursor-not-allowed"
            >
                {videoDevices.map(device => (
                    <option key={device.deviceId} value={device.deviceId}>{device.label || `Cámara ${device.deviceId.substring(0, 8)}`}</option>
                ))}
            </select>
        </div>
      </div>

      <CameraOptions selectedLayout={cameraLayout} onLayoutChange={setCameraLayout} disabled={isRecording} />
      
      <div className="flex flex-col md:flex-row items-center justify-center gap-6 mt-8">
        <button
          onClick={handleRecordClick}
          className={`w-full md:w-64 flex items-center justify-center gap-3 font-semibold py-4 px-6 rounded-lg shadow-lg transform hover:scale-105 transition-all duration-300 ${isRecording ? 'bg-red-600 hover:bg-red-700' : 'bg-purple-600 hover:bg-purple-700'} text-white`}
        >
          <ScreenIcon className="w-6 h-6" />
          <span>{isRecording ? 'Detener Grabación' : 'Grabar Pantalla'}</span>
        </button>
        <div className="text-gray-500 font-medium">O</div>
        <button
          onClick={handleUploadClick}
          className="w-full md:w-64 flex items-center justify-center gap-3 bg-gray-700 hover:bg-gray-600 text-white font-semibold py-4 px-6 rounded-lg shadow-lg transform hover:scale-105 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
          disabled={isRecording}
        >
          <UploadIcon className="w-6 h-6" />
          <span>Subir Video</span>
        </button>
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileChange}
          className="hidden"
          accept="video/mp4,video/mov,video/webm"
        />
      </div>
      {error && (
        <div className="mt-6 p-3 bg-red-900/40 border border-red-500/50 text-red-300 rounded-lg max-w-md mx-auto">
          {error}
        </div>
      )}
      <div style={{ display: 'none' }}>
        <canvas ref={canvasRef}></canvas>
        <video ref={screenVideoRef} muted playsInline></video>
        <video ref={cameraVideoRef} muted playsInline></video>
      </div>
    </div>
  );
};

export default HomePage;