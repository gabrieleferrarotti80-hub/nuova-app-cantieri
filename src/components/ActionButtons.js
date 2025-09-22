// File: src/components/ActionButtons.js

import React from 'react';
import { CameraIcon, VideoCameraIcon, FolderIcon } from '@heroicons/react/24/solid';

const ActionButtons = ({ 
    isSaving, 
    selectedCantiere, 
    onInizioLavoro, 
    onLavoro, 
    onFineLavoro, 
    onVideo, 
    onOpenDocumentsModal 
}) => {
    
    const buttonClasses = `
        flex flex-col items-center justify-center p-6
        rounded-2xl shadow-sm border-2 border-gray-800
        text-gray-700 font-semibold text-center
        transition-all duration-300
        hover:bg-gray-100 hover:shadow-md
        active:scale-[0.98]
        disabled:opacity-50 disabled:cursor-not-allowed
    `;

    return (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            
            {/* Pulsante "Inizio Lavoro" */}
            <button
                onClick={onInizioLavoro}
                disabled={isSaving || !selectedCantiere}
                className={buttonClasses}
            >
                <CameraIcon className="h-12 w-12 text-blue-500 mb-2" />
                <span className="text-sm font-semibold">Inizio Lavoro</span>
            </button>

            {/* Pulsante "Lavoro" */}
            <button
                onClick={onLavoro}
                disabled={isSaving || !selectedCantiere}
                className={buttonClasses}
            >
                <CameraIcon className="h-12 w-12 text-green-500 mb-2" />
                <span className="text-sm font-semibold">Lavoro</span>
            </button>

            {/* Pulsante "Fine Lavoro" */}
            <button
                onClick={onFineLavoro}
                disabled={isSaving || !selectedCantiere}
                className={buttonClasses}
            >
                <CameraIcon className="h-12 w-12 text-red-500 mb-2" />
                <span className="text-sm font-semibold">Fine Lavoro</span>
            </button>

            {/* Pulsante "Registra Video" */}
            <button
                onClick={onVideo}
                disabled={isSaving || !selectedCantiere}
                className={buttonClasses}
            >
                <VideoCameraIcon className="h-12 w-12 text-indigo-500 mb-2" />
                <span className="text-sm font-semibold">Registra Video</span>
            </button>

            {/* Pulsante "Documenti" */}
            <button
                onClick={onOpenDocumentsModal}
                disabled={isSaving || !selectedCantiere}
                className={buttonClasses}
            >
                <FolderIcon className="h-12 w-12 text-gray-500 mb-2" />
                <span className="text-sm font-semibold">Documenti</span>
            </button>
        </div>
    );
};

export default ActionButtons;