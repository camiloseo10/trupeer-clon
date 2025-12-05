import React from 'react';
import { MagicWandIcon } from './icons/MagicWandIcon';

interface HeaderProps {
  onGoHome: () => void;
}

const Header: React.FC<HeaderProps> = ({ onGoHome }) => {
  return (
    <header className="w-full bg-gray-900/80 backdrop-blur-sm border-b border-gray-700 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <div 
            className="flex items-center space-x-3 cursor-pointer"
            onClick={onGoHome}
          >
            <MagicWandIcon className="h-8 w-8 text-purple-400" />
            <span className="text-2xl font-bold tracking-tight text-white">
              Trupeer Clon
            </span>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;
