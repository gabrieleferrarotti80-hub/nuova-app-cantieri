import React, { useState } from 'react';
import { db } from '../firebaseConfig';
import { doc, updateDoc, serverTimestamp } from 'firebase/firestore';

const AssegnazioniMagazzino = ({ assegnazioni, onClose, onUpdateStatus }) => {
    const [showNotesForm, setShowNotesForm] = useState(false);
    const [currentAssegnazioneId, setCurrentAssegnazioneId] = useState(null);
    const [newStatus, setNewStatus] = useState('');
    const [note, setNote] = useState('');

    // FUNZIONE PER LA GESTIONE DELLA RESTITUZIONE
    const handleRestituzione = async (assegnazioneId) => {
        try {
            const assegnazioneRef = doc(db, "assegnazioniMagazzino", assegnazioneId);
            
            const updateData = {
                statoAssegnazione: 'in riconsegna',
                dataRichiestaRestituzione: serverTimestamp() // Aggiunge il timestamp
            };

            await updateDoc(assegnazioneRef, updateData);
            onUpdateStatus(); // Chiamata per aggiornare lo stato nel componente padre
            console.log(`Richiesta di restituzione per l'assegnazione ${assegnazioneId} inviata con successo. Stato: 'in riconsegna'.`);
        } catch (error) {
            console.error("Errore durante la richiesta di restituzione:", error);
        }
    };

    const handleUpdateStatus = async (assegnazioneId, status, note) => {
        try {
            const assegnazioneRef = doc(db, "assegnazioniMagazzino", assegnazioneId);
            
            const updateData = {
                statoAssegnazione: status
            };

            // Aggiunge le note e il timestamp solo se lo stato è "guasto" o "rubato"
            if (status === 'guasto' || status === 'rubato') {
                updateData.noteGuasto = note;
                updateData.dataGuasto = serverTimestamp();
            }

            await updateDoc(assegnazioneRef, updateData);
            onUpdateStatus();
            console.log(`Stato assegnazione aggiornato a '${status}' con successo! Note: ${note}`);
            
            // Resetta lo stato del form dopo l'aggiornamento
            setShowNotesForm(false);
            setCurrentAssegnazioneId(null);
            setNote('');
        } catch (error) {
            console.error("Errore nell'aggiornamento dello stato:", error);
        }
    };
    
    // Gestisce l'apertura del form per le note
    const handleOpenNotesForm = (assegnazioneId, status) => {
        setCurrentAssegnazioneId(assegnazioneId);
        setNewStatus(status);
        setShowNotesForm(true);
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-75 z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-lg shadow-xl p-6 relative w-full max-w-4xl max-h-full overflow-y-auto">
                <h3 className="text-xl font-bold mb-4 text-center">Assegnazioni Magazzino</h3>
                
                {assegnazioni.length > 0 ? (
                    <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-50">
                            <tr>
                                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                    Categoria
                                </th>
                                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                    Materiale
                                </th>
                                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                    Quantità
                                </th>
                                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                    Data Assegnazione
                                </th>
                                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                    Stato
                                </th>
                                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                    Azione
                                </th>
                            </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                            {assegnazioni.map((assegnazione, index) => (
                                <tr key={index}>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                                        {assegnazione.articolo?.Categoria || 'N/D'}
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                        {assegnazione.articolo?.Marca && assegnazione.articolo?.Modello ? `${assegnazione.articolo.Marca} - ${assegnazione.articolo.Modello}` : 'N/D'}
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                        {assegnazione.quantita || 'N/D'}
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                        {assegnazione.dataAssegnazione ? assegnazione.dataAssegnazione.toDate().toLocaleDateString('it-IT') : 'N/D'}
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                        {assegnazione.statoAssegnazione || 'N/D'}
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                                        {assegnazione.statoAssegnazione === 'da confermare' && (
                                            <button
                                                onClick={() => handleUpdateStatus(assegnazione.id, "in uso")}
                                                className="text-blue-600 hover:text-blue-900"
                                            >
                                                Conferma
                                            </button>
                                        )}
                                        {assegnazione.statoAssegnazione === 'in uso' && (
                                            <>
                                                <button
                                                    onClick={() => handleRestituzione(assegnazione.id)} 
                                                    className="text-green-600 hover:text-green-900 mr-2"
                                                >
                                                    Restituisci
                                                </button>
                                                <button
                                                    onClick={() => handleOpenNotesForm(assegnazione.id, "guasto")}
                                                    className="text-yellow-600 hover:text-yellow-900 mr-2"
                                                >
                                                    Guasto
                                                </button>
                                                <button
                                                    onClick={() => handleOpenNotesForm(assegnazione.id, "rubato")}
                                                    className="text-red-600 hover:text-red-900"
                                                >
                                                    Furto
                                                </button>
                                            </>
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                ) : (
                    <p className="text-center text-gray-500">Nessuna assegnazione trovata.</p>
                )}
                
                <div className="mt-6 text-center">
                    <button
                        onClick={onClose}
                        className="px-6 py-2 text-white bg-blue-500 rounded-lg hover:bg-blue-600 transition-colors"
                    >
                        Chiudi
                    </button>
                </div>
            </div>

            {/* Form per le note (Modale) */}
            {showNotesForm && (
                <div className="fixed inset-0 bg-black bg-opacity-75 z-50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-sm">
                        <h4 className="text-lg font-bold mb-4 text-center">Aggiungi note</h4>
                        <textarea
                            className="w-full p-2 border rounded-md"
                            rows="4"
                            placeholder="Descrivi cosa è successo o cosa non funziona..."
                            value={note}
                            onChange={(e) => setNote(e.target.value)}
                        ></textarea>
                        <div className="mt-4 flex justify-between">
                            <button
                                onClick={() => {
                                    handleUpdateStatus(currentAssegnazioneId, newStatus, note);
                                }}
                                className="bg-green-500 hover:bg-green-600 text-white font-bold py-2 px-4 rounded-lg"
                            >
                                Salva
                            </button>
                            <button
                                onClick={() => {
                                    setShowNotesForm(false);
                                    setNote('');
                                }}
                                className="bg-gray-400 hover:bg-gray-500 text-white font-bold py-2 px-4 rounded-lg"
                            >
                                Annulla
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default AssegnazioniMagazzino;