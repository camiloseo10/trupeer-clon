export enum View {
  Home = 'home',
  Processing = 'processing',
  Editor = 'editor',
}

export interface AppState {
  view: View;
  videoFile: File | null;
}

export interface GuideStep {
  title: string;
  description: string;
}

export interface SubtitleCue {
  startTime: number;
  endTime: number;
  text: string;
}

export enum CameraLayout {
  None = 'none',
  Circle = 'circle',
  VerticalRect = 'vertical-rect',
  HorizontalRect = 'horizontal-rect',
  FullHeightVertical = 'full-height-vertical',
}