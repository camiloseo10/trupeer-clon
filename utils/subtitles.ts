import { SubtitleCue } from '../types';

const formatTime = (timeInSeconds: number): string => {
  const hours = Math.floor(timeInSeconds / 3600);
  const minutes = Math.floor((timeInSeconds % 3600) / 60);
  const seconds = Math.floor(timeInSeconds % 60);
  const milliseconds = Math.round((timeInSeconds - Math.floor(timeInSeconds)) * 1000);

  const hh = hours.toString().padStart(2, '0');
  const mm = minutes.toString().padStart(2, '0');
  const ss = seconds.toString().padStart(2, '0');
  const ms = milliseconds.toString().padStart(3, '0');

  return `${hh}:${mm}:${ss}.${ms}`;
};

export const convertCuesToVTT = (cues: SubtitleCue[]): string => {
  if (!cues || cues.length === 0) {
    return 'WEBVTT\n\n';
  }

  let vtt = 'WEBVTT\n\n';
  cues.forEach((cue, index) => {
    vtt += `${index + 1}\n`;
    vtt += `${formatTime(cue.startTime)} --> ${formatTime(cue.endTime)}\n`;
    vtt += `${cue.text}\n\n`;
  });
  return vtt;
};
