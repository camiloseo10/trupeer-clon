import React, { useState, useEffect, useRef } from 'react';
import { generateOptimizedScriptFromVideo, translateScript, generateTTS, generateSubtitlesFromScript } from '../services/geminiService';
import { SubtitleCue } from '../types';
import { convertCuesToVTT } from '../utils/subtitles';
import { DownloadIcon } from './icons/DownloadIcon';
import { ShareIcon } from './icons/ShareIcon';
import { MagicWandIcon } from './icons/MagicWandIcon';

interface EditorProps {
  videoFile: File;
  onGoHome: () => void;
}

const Editor: React.FC<EditorProps> = ({ videoFile, onGoHome }) => {
  const [videoUrl, setVideoUrl] = useState<string>('');
  const [optimizedScript, setOptimizedScript] = useState('');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [loadingMessage, setLoadingMessage] = useState<string>('Analizando video...');
  const [error, setError] = useState<string | null>(null);

  const [aiVoiceConfig, setAiVoiceConfig] = useState({
    isEnabled: false,
    language: 'Español',
    audioUrl: '',
    isGenerating: false,
  });

  const [subtitleConfig, setSubtitleConfig] = useState({
    isEnabled: true,
    language: 'Español',
    subtitlesUrl: '',
    isGenerating: false,
  });

  const videoRef = useRef<HTMLVideoElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);

  useEffect(() => {
    const processVideo = async () => {
      setIsLoading(true);
      setError(null);
      const url = URL.createObjectURL(videoFile);
      setVideoUrl(url);

      try {
        setLoadingMessage('Optimizando video y guion con IA...');
        const newOptimizedScript = await generateOptimizedScriptFromVideo(videoFile);
        setOptimizedScript(newOptimizedScript);

      } catch (err: any) {
        setError(`Ocurrió un error en el procesamiento de IA: ${err.message}`);
        console.error(err);
      } finally {
        setIsLoading(false);
      }
    };

    processVideo();

    return () => {
      if (videoUrl) URL.revokeObjectURL(videoUrl);
      if (aiVoiceConfig.audioUrl) URL.revokeObjectURL(aiVoiceConfig.audioUrl);
      if (subtitleConfig.subtitlesUrl) URL.revokeObjectURL(subtitleConfig.subtitlesUrl);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [videoFile]);

  const handleGenerateVoice = async () => {
    if (!optimizedScript) return;
    setAiVoiceConfig(prev => ({ ...prev, isGenerating: true }));
    setError(null);
    try {
      let scriptToProcess = optimizedScript;
      if (aiVoiceConfig.language !== 'Español') { // Assuming original is Spanish
        scriptToProcess = await translateScript(optimizedScript, aiVoiceConfig.language);
      }
      
      const voiceName = aiVoiceConfig.language === 'English' ? 'Kore' : 'Puck';
      const audioB64 = await generateTTS(scriptToProcess, voiceName);
      
      const audioBlob = await (await fetch(`data:audio/webm;base64,${audioB64}`)).blob();
      const newAudioUrl = URL.createObjectURL(audioBlob);

      setAiVoiceConfig(prev => ({ 
        ...prev, 
        isGenerating: false, 
        audioUrl: newAudioUrl, 
        isEnabled: true,
      }));
    } catch (err: any) {
      setError(`No se pudo generar la voz de IA: ${err.message}`);
      setAiVoiceConfig(prev => ({ ...prev, isGenerating: false }));
    }
  };

  const handleGenerateSubtitles = async () => {
    if (!optimizedScript) return;
    setSubtitleConfig(prev => ({ ...prev, isGenerating: true }));
    setError(null);
    try {
      let scriptToProcess = optimizedScript;
      if (subtitleConfig.language !== 'Español') {
        scriptToProcess = await translateScript(optimizedScript, subtitleConfig.language);
      }
      
      const cues = await generateSubtitlesFromScript(scriptToProcess);
      const vttString = convertCuesToVTT(cues);
      const vttBlob = new Blob([vttString], { type: 'text/vtt' });
      const newSubtitlesUrl = URL.createObjectURL(vttBlob);

      setSubtitleConfig(prev => ({ 
        ...prev, 
        isGenerating: false, 
        subtitlesUrl: newSubtitlesUrl,
      }));
    } catch (err: any) {
      setError(`No se pudieron generar los subtítulos: ${err.message}`);
      setSubtitleConfig(prev => ({ ...prev, isGenerating: false }));
    }
  };

  useEffect(() => {
    const video = videoRef.current;
    const audio = audioRef.current;
    if (!video || !audio || !aiVoiceConfig.isEnabled || !aiVoiceConfig.audioUrl) return;

    const syncAudio = () => {
      if (Math.abs(video.currentTime - audio.currentTime) > 0.2) {
        audio.currentTime = video.currentTime;
      }
    };
    
    const handlePlay = () => { syncAudio(); audio.play(); };
    const handlePause = () => audio.pause();
    const handleSeeking = () => syncAudio();

    video.addEventListener('play', handlePlay);
    video.addEventListener('pause', handlePause);
    video.addEventListener('seeking', handleSeeking);

    return () => {
      video.removeEventListener('play', handlePlay);
      video.removeEventListener('pause', handlePause);
      video.removeEventListener('seeking', handleSeeking);
    };
  }, [aiVoiceConfig.isEnabled, aiVoiceConfig.audioUrl]);

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.muted = aiVoiceConfig.isEnabled && !!aiVoiceConfig.audioUrl;
    }
  }, [aiVoiceConfig.isEnabled, aiVoiceConfig.audioUrl]);


  return (
    <div className="w-full h-full flex flex-col gap-4 p-2 bg-gray-900">
       {isLoading && (
        <div className="absolute inset-0 bg-black/70 flex items-center justify-center z-50">
          <div className="text-white text-xl flex flex-col items-center gap-4">
             <MagicWandIcon className="w-8 h-8 animate-spin text-purple-400" />
             <span className="font-semibold">{loadingMessage}</span>
          </div>
        </div>
      )}

      {error && <div className="bg-red-500/20 text-red-300 p-3 rounded-md absolute top-20 left-1/2 -translate-x-1/2 z-50">{error}</div>}
      
      <div className="flex-shrink-0 bg-gray-800 rounded-lg p-2 flex items-center justify-between gap-4">
        <h2 className="text-xl font-bold ml-2">Editor IA</h2>
        <div className="flex items-center gap-2">
          <button className="bg-gray-700 hover:bg-gray-600 p-2 rounded-md"><ShareIcon className="w-5 h-5"/></button>
          <button className="bg-green-600 hover:bg-green-700 text-white font-bold py-2 px-4 rounded-md text-sm flex items-center gap-2">
            <DownloadIcon className="w-5 h-5"/> Exportar
          </button>
        </div>
      </div>

      <div className="flex-grow grid grid-cols-1 lg:grid-cols-12 gap-4 min-h-0">
        <div className="lg:col-span-8 bg-black rounded-lg flex items-center justify-center p-4">
          {videoUrl ? (
            <video key={subtitleConfig.subtitlesUrl} ref={videoRef} src={videoUrl} controls className="max-w-full max-h-full rounded-md" crossOrigin="anonymous">
              {subtitleConfig.isEnabled && subtitleConfig.subtitlesUrl && (
                <track 
                  kind="subtitles" 
                  src={subtitleConfig.subtitlesUrl} 
                  srcLang={subtitleConfig.language === 'English' ? 'en' : 'es'} 
                  label={subtitleConfig.language}
                  default 
                />
              )}
            </video>
          ) : (
            <p>Cargando video...</p>
          )}
          {aiVoiceConfig.audioUrl && <audio ref={audioRef} src={aiVoiceConfig.audioUrl} />}
        </div>

        <div className="lg:col-span-4 bg-gray-800 rounded-lg p-4 flex flex-col gap-6 overflow-y-auto">
          <div>
            <h3 className="text-lg font-bold mb-3">Voz con IA</h3>
            <p className="text-sm text-gray-400 mb-4">
              Reemplaza el audio original con una voz de IA clara y profesional.
            </p>
            <div className="flex items-center gap-4">
              <select 
                value={aiVoiceConfig.language}
                onChange={(e) => setAiVoiceConfig(p => ({...p, language: e.target.value}))}
                disabled={aiVoiceConfig.isGenerating}
                className="w-full bg-gray-700 border border-gray-600 rounded-md shadow-sm py-2 px-3 text-white focus:outline-none focus:ring-purple-500 focus:border-purple-500"
              >
                <option value="Español">Español (Femenina)</option>
                <option value="English">Inglés (Masculina)</option>
              </select>
              <button onClick={handleGenerateVoice} disabled={aiVoiceConfig.isGenerating || !optimizedScript} className="bg-purple-600 hover:bg-purple-700 text-white font-bold py-2 px-4 rounded-md text-sm whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed">
                {aiVoiceConfig.isGenerating ? 'Generando...' : 'Generar'}
              </button>
            </div>
             {aiVoiceConfig.audioUrl && (
                <label className="flex items-center gap-2 cursor-pointer mt-4 text-sm">
                  <input type="checkbox" className="form-checkbox bg-gray-700 border-gray-600 rounded text-purple-500 focus:ring-purple-600" checked={aiVoiceConfig.isEnabled} onChange={(e) => setAiVoiceConfig(prev => ({...prev, isEnabled: e.target.checked}))} />
                  <span>Activar Voz de IA</span>
                </label>
            )}
          </div>
          
          <div className="border-t border-gray-700 my-2"></div>

          <div>
            <h3 className="text-lg font-bold mb-3">Subtítulos Automáticos</h3>
            <p className="text-sm text-gray-400 mb-4">
              Genera y sincroniza subtítulos automáticamente para tu video.
            </p>
            <div className="flex items-center gap-4">
              <select
                value={subtitleConfig.language}
                onChange={(e) => setSubtitleConfig(p => ({...p, language: e.target.value}))}
                disabled={subtitleConfig.isGenerating}
                className="w-full bg-gray-700 border border-gray-600 rounded-md shadow-sm py-2 px-3 text-white focus:outline-none focus:ring-purple-500 focus:border-purple-500"
              >
                <option value="Español">Español</option>
                <option value="English">Inglés</option>
              </select>
               <button onClick={handleGenerateSubtitles} disabled={subtitleConfig.isGenerating || !optimizedScript} className="bg-purple-600 hover:bg-purple-700 text-white font-bold py-2 px-4 rounded-md text-sm whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed">
                {subtitleConfig.isGenerating ? 'Generando...' : 'Generar'}
              </button>
            </div>
            {subtitleConfig.subtitlesUrl && (
                <label className="flex items-center gap-2 cursor-pointer mt-4 text-sm">
                  <input type="checkbox" className="form-checkbox bg-gray-700 border-gray-600 rounded text-purple-500 focus:ring-purple-600" checked={subtitleConfig.isEnabled} onChange={(e) => setSubtitleConfig(prev => ({...prev, isEnabled: e.target.checked}))} />
                  <span>Mostrar Subtítulos</span>
                </label>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Editor;