import React from 'react';
import { CameraLayout } from '../types';
import { LayoutCircleIcon } from './icons/LayoutCircleIcon';
import { LayoutVerticalRectIcon } from './icons/LayoutVerticalRectIcon';
import { LayoutHorizontalRectIcon } from './icons/LayoutHorizontalRectIcon';
import { LayoutFullHeightVerticalIcon } from './icons/LayoutFullHeightVerticalIcon';
import { LayoutNoCameraIcon } from './icons/LayoutNoCameraIcon';

interface CameraOptionsProps {
  selectedLayout: CameraLayout;
  onLayoutChange: (layout: CameraLayout) => void;
  disabled?: boolean;
}

const options = [
  {
    layout: CameraLayout.None,
    Icon: LayoutNoCameraIcon,
    label: 'Sin Cámara',
  },
  {
    layout: CameraLayout.Circle,
    Icon: LayoutCircleIcon,
    label: 'Círculo',
  },
  {
    layout: CameraLayout.VerticalRect,
    Icon: LayoutVerticalRectIcon,
    label: 'Rectángulo Vertical',
  },
  {
    layout: CameraLayout.HorizontalRect,
    Icon: LayoutHorizontalRectIcon,
    label: 'Rectángulo Horizontal',
  },
  {
    layout: CameraLayout.FullHeightVertical,
    Icon: LayoutFullHeightVerticalIcon,
    label: 'Barra Vertical',
  },
];

const CameraOptions: React.FC<CameraOptionsProps> = ({ selectedLayout, onLayoutChange, disabled }) => {
  return (
    <div className="max-w-md mx-auto mt-8">
        <label className="block text-sm font-medium text-gray-400 mb-2 text-center">Diseño de la Cámara</label>
        <div className={`grid grid-cols-5 gap-3 p-2 rounded-lg bg-gray-800/50 border border-gray-700 ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}>
        {options.map(({ layout, Icon, label }) => (
            <button
            key={layout}
            onClick={() => onLayoutChange(layout)}
            disabled={disabled}
            className={`flex flex-col items-center justify-center p-2 rounded-md transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-900 focus:ring-purple-500 ${
                selectedLayout === layout
                ? 'bg-purple-600/30 ring-2 ring-purple-500 text-white'
                : 'bg-gray-700/50 hover:bg-gray-700 text-gray-300'
            }`}
            aria-label={label}
            title={label}
            >
            <Icon className="w-10 h-10 mb-1" />
            <span className="text-xs font-medium sr-only">{label}</span>
            </button>
        ))}
        </div>
    </div>
  );
};

export default CameraOptions;