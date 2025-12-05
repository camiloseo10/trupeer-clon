import React, { useState, useEffect } from 'react';

interface ProcessingViewProps {
  onProcessingComplete: () => void;
}

const processingSteps = [
  "Analizando contenido del video...",
  "Creando un guion optimizado con IA...",
  "Sincronizando audio y video para un resultado perfecto...",
  "Finalizando y preparando el editor...",
];

const ProcessingView: React.FC<ProcessingViewProps> = ({ onProcessingComplete }) => {
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const stepInterval = setInterval(() => {
      setCurrentStepIndex(prevIndex => {
        if (prevIndex < processingSteps.length - 1) {
          return prevIndex + 1;
        }
        clearInterval(stepInterval);
        return prevIndex;
      });
    }, 1200);

    const progressInterval = setInterval(() => {
      setProgress(prev => {
        if (prev >= 100) {
          clearInterval(progressInterval);
          setTimeout(onProcessingComplete, 500);
          return 100;
        }
        return prev + 2;
      });
    }, 120);

    return () => {
      clearInterval(stepInterval);
      clearInterval(progressInterval);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [onProcessingComplete]);

  return (
    <div className="w-full max-w-2xl text-center flex flex-col items-center">
      <h2 className="text-3xl font-bold text-white mb-6">La Magia está Sucediendo...</h2>
      <div className="w-full bg-gray-700 rounded-full h-4 mb-4 overflow-hidden">
        <div 
          className="bg-purple-600 h-4 rounded-full transition-all duration-300 ease-linear" 
          style={{ width: `${progress}%` }}
        ></div>
      </div>
      <p className="text-gray-300 text-lg font-medium h-8">
        {processingSteps[currentStepIndex]}
      </p>
      <p className="text-sm text-gray-500 mt-8">
        Nuestro motor de IA está ahorrándote horas de edición manual. ¡Gracias por tu paciencia!
      </p>
    </div>
  );
};

export default ProcessingView;