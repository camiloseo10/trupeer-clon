import React, { useState, useCallback } from 'react';
import { AppState, View } from './types';
import Header from './components/Header';
import HomePage from './components/HomePage';
import ProcessingView from './components/ProcessingView';
import Editor from './components/Editor';

const App: React.FC = () => {
  const [appState, setAppState] = useState<AppState>({ view: View.Home, videoFile: null });

  const handleStartProcessing = useCallback((file: File) => {
    setAppState({ view: View.Processing, videoFile: file });
  }, []);

  const handleProcessingComplete = useCallback((file: File) => {
    setAppState({ view: View.Editor, videoFile: file });
  }, []);

  const handleGoHome = useCallback(() => {
    setAppState({ view: View.Home, videoFile: null });
  }, []);

  const renderContent = () => {
    switch (appState.view) {
      case View.Home:
        return <HomePage onStartProcessing={handleStartProcessing} />;
      case View.Processing:
        return <ProcessingView onProcessingComplete={() => handleProcessingComplete(appState.videoFile!)} />;
      case View.Editor:
        return <Editor videoFile={appState.videoFile!} onGoHome={handleGoHome} />;
      default:
        return <HomePage onStartProcessing={handleStartProcessing} />;
    }
  };

  return (
    <div className="min-h-screen bg-gray-900 text-gray-100 flex flex-col">
      <Header onGoHome={handleGoHome} />
      <main className="flex-grow flex flex-col items-center justify-center p-4 md:p-8">
        {renderContent()}
      </main>
    </div>
  );
};

export default App;
