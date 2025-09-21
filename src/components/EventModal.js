import React, { useState } from 'react';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';

const EventModal = ({ db, user, onClose, onSave, cantieri }) => {
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [startDate, setStartDate] = useState('');
    const [startTime, setStartTime] = useState('');
    const [tecnico, setTecnico] = useState(user.uid);
    const [cantiere, setCantiere] = useState('');

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!title || !startDate) {
            alert('Titolo e data sono obbligatori!');
            return;
        }

        const startDateTime = new Date(`${startDate}T${startTime || '00:00'}`);
        const endDateTime = new Date(startDateTime.getTime() + 60 * 60 * 1000); // Durata di un'ora di default

        try {
            const newEvent = {
                title,
                description,
                start: startDateTime,
                end: endDateTime,
                tecnicoId: tecnico,
                cantiereId: cantiere,
                creatorId: user.uid,
                createdAt: serverTimestamp(),
            };
            
            await addDoc(collection(db, 'calendarEvents'), newEvent);
            onSave();
        } catch (error) {
            console.error("Errore nell'aggiunta dell'evento:", error);
            alert("Errore nel salvataggio dell'evento. Riprova.");
        }
    };

    return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full flex justify-center items-center p-4 z-50">
        <div className="relative bg-white p-6 sm:p-8 rounded-lg shadow-xl w-full max-w-sm sm:max-w-md animate-fade-in">
            <button onClick={onClose} className="absolute top-2 right-2 text-gray-400 hover:text-gray-600 text-3xl font-light">
                &times;
            </button>
            <h3 className="text-xl sm:text-2xl font-bold text-gray-800 mb-6">Crea un Nuovo Evento</h3>
            <form onSubmit={handleSubmit}>
                <div className="mb-4">
                    <label className="block text-gray-700 text-sm font-semibold mb-2">Titolo</label>
                    <input
                        type="text"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors"
                    />
                </div>
                <div className="grid grid-cols-2 gap-4 mb-4">
                    <div>
                        <label className="block text-gray-700 text-sm font-semibold mb-2">Data</label>
                        <input
                            type="date"
                            value={startDate}
                            onChange={(e) => setStartDate(e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors"
                        />
                    </div>
                    <div>
                        <label className="block text-gray-700 text-sm font-semibold mb-2">Ora</label>
                        <input
                            type="time"
                            value={startTime}
                            onChange={(e) => setStartTime(e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors"
                        />
                    </div>
                </div>
                <div className="mb-6">
                    <label className="block text-gray-700 text-sm font-semibold mb-2">Descrizione</label>
                    <textarea
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors"
                        rows="3"
                    />
                </div>
                <div className="flex justify-end space-x-4">
                    <button
                        type="button"
                        onClick={onClose}
                        className="bg-gray-300 hover:bg-gray-400 text-gray-800 font-bold py-2 px-4 rounded-md transition-colors"
                    >
                        Annulla
                    </button>
                    <button
                        type="submit"
                        className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded-md transition-colors"
                    >
                        Salva Evento
                    </button>
                </div>
            </form>
        </div>
    </div>
);
};

export default EventModal;