import React, { useState, useCallback } from 'react';
import { ScheduleEvent } from './types';
import { analyzeScheduleImage } from './services/geminiService';
import { generateIcsContent } from './utils/icsGenerator';
import FileUpload from './components/FileUpload';
import ScheduleView from './components/ScheduleView';
import Spinner from './components/Spinner';

const App: React.FC = () => {
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [scheduleEvents, setScheduleEvents] = useState<ScheduleEvent[] | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const resetState = () => {
    setImageFile(null);
    setImageUrl(null);
    setScheduleEvents(null);
    setIsLoading(false);
    setError(null);
  };

  const handleFileSelect = (file: File) => {
    resetState();
    setImageFile(file);
    setImageUrl(URL.createObjectURL(file));
  };

  const handleAnalyzeClick = useCallback(async () => {
    if (!imageFile) {
      setError('Please select an image first.');
      return;
    }

    setIsLoading(true);
    setError(null);
    setScheduleEvents(null);

    try {
      const base64Image = await fileToBase64(imageFile);
      const mimeType = imageFile.type;
      const events = await analyzeScheduleImage(base64Image, mimeType);
      
      if(events.length === 0){
        setError("Could not find any schedule events in the image. Please try another one.");
      } else {
        setScheduleEvents(events);
      }

    } catch (e) {
      console.error(e);
      setError('Failed to analyze the schedule. The image might be unclear or the format is not supported. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }, [imageFile]);

  const handleDownloadClick = () => {
    if (!scheduleEvents) return;

    // Filter out "Выходной" (Day Off) events before processing.
    const eventsToProcess = scheduleEvents.filter(
      event => event.summary.toLowerCase().trim() !== 'выходной'
    );

    const processedEvents: ScheduleEvent[] = [];
    eventsToProcess.forEach(event => {
        const startDate = new Date(event.dtstart);
        const endDate = new Date(event.dtend);
        const durationMs = endDate.getTime() - startDate.getTime();
        const oneHourMs = 60 * 60 * 1000;

        if (durationMs <= oneHourMs) {
            processedEvents.push({
                ...event,
                summary: 'KodLand',
            });
        } else {
            let currentStartTime = new Date(startDate.getTime());
            while (currentStartTime < endDate) {
                const nextHourTime = new Date(currentStartTime.getTime() + oneHourMs);
                
                const chunkEndDate = nextHourTime > endDate ? endDate : nextHourTime;

                processedEvents.push({
                    ...event,
                    summary: 'KodLand',
                    dtstart: currentStartTime.toISOString(),
                    dtend: chunkEndDate.toISOString(),
                });
                currentStartTime = nextHourTime;
            }
        }
    });

    const icsContent = generateIcsContent(processedEvents);
    const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'schedule.ics';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => {
        const result = reader.result as string;
        // remove the "data:mimeType;base64," part
        resolve(result.split(',')[1]);
      };
      reader.onerror = (error) => reject(error);
    });
  };

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col items-center p-4 sm:p-6 lg:p-8">
      <div className="w-full max-w-5xl mx-auto">
        <header className="text-center mb-8">
          <h1 className="text-4xl sm:text-5xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-cyan-400">
            Schedule Extractor
          </h1>
          <p className="mt-2 text-lg text-slate-400">Upload a schedule screenshot to create a calendar file.</p>
        </header>

        <main className="bg-slate-800/50 rounded-2xl shadow-2xl shadow-slate-950/50 p-6 md:p-8 backdrop-blur-sm border border-slate-700">
          {!imageUrl && <FileUpload onFileSelect={handleFileSelect} />}

          {imageUrl && (
            <div className="grid md:grid-cols-2 gap-8">
              <div className="flex flex-col items-center">
                <h2 className="text-2xl font-semibold text-slate-200 mb-4">Your Screenshot</h2>
                <div className="w-full aspect-video rounded-lg overflow-hidden border-2 border-slate-600 shadow-lg">
                    <img src={imageUrl} alt="Schedule screenshot preview" className="w-full h-full object-contain" />
                </div>
                <div className="mt-6 flex flex-col sm:flex-row gap-4 w-full">
                   <button
                    onClick={handleAnalyzeClick}
                    disabled={isLoading}
                    className="flex-1 w-full justify-center inline-flex items-center px-6 py-3 border border-transparent text-base font-medium rounded-md shadow-sm text-white bg-purple-600 hover:bg-purple-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-purple-500 focus:ring-offset-slate-900 disabled:bg-purple-900 disabled:text-slate-400 disabled:cursor-not-allowed transition-colors"
                    >
                    {isLoading ? <Spinner /> : '✨ Analyze Schedule'}
                    </button>
                    <button
                        onClick={resetState}
                        className="flex-1 w-full justify-center inline-flex items-center px-6 py-3 border border-slate-600 text-base font-medium rounded-md shadow-sm text-slate-300 bg-slate-700 hover:bg-slate-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-slate-500 focus:ring-offset-slate-900 transition-colors"
                        >
                        Upload Another
                    </button>
                </div>
              </div>

              <div className="flex flex-col">
                <h2 className="text-2xl font-semibold text-slate-200 mb-4">Extracted Events</h2>
                <div className="bg-slate-900/70 p-4 rounded-lg flex-grow min-h-[200px] border border-slate-700 flex items-center justify-center">
                  {isLoading && (
                    <div className="text-center">
                      <Spinner size="lg" />
                      <p className="mt-4 text-slate-400">AI is reading your schedule...</p>
                    </div>
                  )}
                  {error && (
                    <div className="text-center text-red-400">
                        <p className="font-semibold">Analysis Failed</p>
                        <p className="text-sm mt-1">{error}</p>
                    </div>
                  )}
                  {scheduleEvents && <ScheduleView events={scheduleEvents} />}
                  {!isLoading && !error && !scheduleEvents && (
                    <p className="text-slate-500">Events will appear here after analysis.</p>
                  )}
                </div>
                {scheduleEvents && scheduleEvents.length > 0 && (
                    <button
                    onClick={handleDownloadClick}
                    className="w-full mt-6 inline-flex items-center justify-center px-6 py-3 border border-transparent text-base font-medium rounded-md shadow-sm text-slate-900 bg-cyan-400 hover:bg-cyan-300 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-cyan-500 focus:ring-offset-slate-900 transition-colors"
                    >
                    Download .ics File
                    </button>
                )}
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default App;