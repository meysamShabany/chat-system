import React from 'react';
import { Loader2 } from 'lucide-react';

interface LoadingModalProps {
  isOpen: boolean;
  message?: string;
}

const LoadingModal: React.FC<LoadingModalProps> = ({ isOpen, message = 'در حال پردازش...' }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-dark-950/80 backdrop-blur-sm">
      <div className="bg-dark-900 border border-dark-800 rounded-lg p-8 shadow-2xl max-w-sm w-full mx-4 animate-fade-in">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="w-12 h-12 text-primary-500 animate-spin" />
          <p className="text-lg font-medium text-white">{message}</p>
        </div>
      </div>
    </div>
  );
};

export default LoadingModal;

