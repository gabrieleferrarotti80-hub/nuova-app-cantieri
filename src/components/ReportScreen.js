// src/components/ReportScreen.js
import React, { useState, useEffect } from 'react';
import FormRenderer from './FormRenderer';
import { collection, query, where, getDocs, doc, getDoc } from 'firebase/firestore';

const ReportScreen = ({ db, userAziendaId, cantieri, user }) => {
    const [selectedCantiereId, setSelectedCantiereId] = useState('');
    const [prepostiList, setPrepostiList] = useState([]);
    const [loadingPreposti, setLoadingPreposti] = useState(true);

    // Imposta il cantiere iniziale appena i dati arrivano
    useEffect(() => {
        if (cantieri.length > 0) {
            setSelectedCantiereId(cantieri[0].id);
        } else {
            setSelectedCantiereId('');
        }
    }, [cantieri]);

    // Recupera il preposto quando il cantiere cambia
    useEffect(() => {
        if (!db || !selectedCantiereId) {
            setLoadingPreposti(false);
            setPrepostiList([]);
            return;
        }

        const fetchPreposto = async () => {
            setLoadingPreposti(true);
            try {
                const assegnazioneRef = collection(db, 'assegnazioneCantieri');
                const q = query(assegnazioneRef, where('cantiereId', '==', selectedCantiereId));
                const querySnapshot = await getDocs(q);

                if (querySnapshot.empty) {
                    setPrepostiList([]);
                    setLoadingPreposti(false);
                    return;
                }

                const assegnazioneDoc = querySnapshot.docs[0];
                const prepostoId = assegnazioneDoc.data().prepostoId;
                
                const prepostoDocRef = doc(db, 'users', prepostoId);
                const prepostoDoc = await getDoc(prepostoDocRef);

                if (prepostoDoc.exists()) {
                    const prepostoData = { id: prepostoDoc.id, ...prepostoDoc.data() };
                    setPrepostiList([prepostoData]);
                } else {
                    setPrepostiList([]);
                }
            } catch (error) {
                console.error("Errore nel recupero del preposto:", error);
                setPrepostiList([]);
            } finally {
                setLoadingPreposti(false);
            }
        };

        fetchPreposto();
    }, [db, selectedCantiereId]);
    
    const selectedCantiere = cantieri.find(c => c.id === selectedCantiereId) || null;
    const selectedPreposto = prepostiList[0] || null;

    return (
        <div className="flex flex-col h-full">
            {/* Selettori del Cantiere e Preposto in alto */}
            <div className="mb-6 flex flex-col md:flex-row items-center justify-between gap-4">
                {/* Selettore Cantiere */}
                <div className="w-full">
                    <label className="block text-sm font-medium text-gray-700">Seleziona Cantiere:</label>
                    <select
                        value={selectedCantiereId}
                        onChange={(e) => setSelectedCantiereId(e.target.value)}
                        className="w-full p-2 border border-gray-300 rounded-lg"
                    >
                        {cantieri.map(cantiere => (
                            <option key={cantiere.id} value={cantiere.id}>{cantiere.nome}</option>
                        ))}
                    </select>
                </div>
                {/* Selettore Preposto */}
                <div className="w-full">
                    <label className="block text-sm font-medium text-gray-700">Preposto Assegnato:</label>
                    {loadingPreposti ? (
                        <p className="text-gray-500">Caricamento...</p>
                    ) : (
                        <select
                            value={selectedPreposto ? selectedPreposto.id : ''}
                            onChange={() => {}}
                            className="w-full p-2 border border-gray-300 rounded-lg"
                            disabled
                        >
                            {selectedPreposto ? (
                                <option value={selectedPreposto.id}>{selectedPreposto.nome}</option>
                            ) : (
                                <option value="">Nessun preposto assegnato</option>
                            )}
                        </select>
                    )}
                </div>
            </div>

            {/* Qui il componente per la visualizzazione della form */}
            {selectedCantiereId && selectedPreposto && (
                <div className="flex-grow overflow-y-auto">
                    <FormRenderer
                        user={user}
                        companyID={userAziendaId}
                        selectedCantiereId={selectedCantiereId}
                        selectedPrepostoId={selectedPreposto.id}
                    />
                </div>
            )}
        </div>
    );
};

export default ReportScreen;