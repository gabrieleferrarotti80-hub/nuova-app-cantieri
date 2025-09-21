// src/components/TecnicoMask.js

import React, { useState, useEffect } from 'react';
import MaskLayout from './MaskLayout';
import ReportScreen from './ReportScreen';
import GestioneOperativaScreen from './GestioneOperativaScreen';
import AssegnazioniMagazzinoScreen from './AssegnazioniMagazzinoScreen.js';
import ReportTecnicoScreen from './ReportTecnicoScreen.js';
import Agenda from './Agenda.js';
import { useFirebaseData } from '../FirebaseContext';
import { collection, query, where, getDocs, doc, getDoc, updateDoc, deleteDoc } from 'firebase/firestore';

const TecnicoMask = ({ user, userData, onLogout, cantieri, cantieriLoading }) => {
    const { db } = useFirebaseData();
    const [view, setView] = useState('main');
    const [assignedItems, setAssignedItems] = useState([]);
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [message, setMessage] = useState('');
    const [upcomingEvents, setUpcomingEvents] = useState([]); // Nuovo stato per gli eventi imminenti

    const cantieriAssegnati = cantieri;

    // Nuovo useEffect per recuperare gli appuntamenti dei prossimi 7 giorni
    useEffect(() => {
        const fetchUpcomingEvents = async () => {
            if (!user?.uid) return;
            const today = new Date();
            const nextSevenDays = new Date();
            nextSevenDays.setDate(today.getDate() + 7);

            try {
                const eventsRef = collection(db, 'calendarEvents');
                const q = query(
                    eventsRef,
                    where('tecnicoId', '==', user.uid),
                    where('start', '>=', today),
                    where('start', '<=', nextSevenDays)
                );

                const querySnapshot = await getDocs(q);
                const loadedEvents = querySnapshot.docs.map(doc => ({
                    id: doc.id,
                    ...doc.data(),
                    start: doc.data().start.toDate(),
                }));
                setUpcomingEvents(loadedEvents.sort((a, b) => a.start - b.start));
            } catch (error) {
                console.error("Errore nel caricamento degli appuntamenti imminenti:", error);
            }
        };

        if (view === 'main') {
            fetchUpcomingEvents();
        }
    }, [db, user, view]);

    useEffect(() => {
        const fetchAssegnazioniAndUsers = async () => {
            if (!userData?.companyID) return;
            setLoading(true);
            try {
                // Recupero gli utenti per la tua azienda
                const usersRef = collection(db, 'users');
                const usersQuery = query(usersRef, where('companyID', '==', userData.companyID));
                const usersSnapshot = await getDocs(usersQuery);
                const usersList = usersSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
                setUsers(usersList);

                // Recupero le assegnazioni per la tua azienda
                const assignedItemsRef = collection(db, 'assegnazioniMagazzino');
                const assignedItemsQuery = query(assignedItemsRef, where('companyID', '==', userData.companyID));
                const assignedItemsSnapshot = await getDocs(assignedItemsQuery);

                const assignedItemsList = assignedItemsSnapshot.docs.map((assignedDoc) => {
                    const data = assignedDoc.data();
                    const dipendenteIdCorretto = data.dipendente?.id;
                    return {
                        id: assignedDoc.id,
                        ...data,
                        articolo: data.articolo,
                        dipendenteId: dipendenteIdCorretto
                    };
                });
                
                setAssignedItems(assignedItemsList.filter(item => item.dipendenteId !== undefined));

            } catch (error) {
                console.error("Errore nel recupero dati:", error);
                setMessage("Errore nel caricamento dei dati.");
            } finally {
                setLoading(false);
            }
        };

        if (view === 'warehouseAssignments') {
            fetchAssegnazioniAndUsers();
        }
    }, [db, userData, view]);
    
    const handleUpdateAssegnazioneStatus = async (itemId, newStatus) => {
        setLoading(true);
        try {
            const itemRef = doc(db, 'assegnazioniMagazzino', itemId);
            await updateDoc(itemRef, { statoAssegnazione: newStatus });
            const updatedItems = assignedItems.map(item =>
                item.id === itemId ? { ...item, statoAssegnazione: newStatus } : item
            );
            setAssignedItems(updatedItems);
            setMessage(`Stato dell'assegnazione aggiornato a '${newStatus}' con successo.`);
        } catch (error) {
            console.error("Errore nell'aggiornamento dello stato:", error);
            setMessage("Errore nell'aggiornamento dello stato. Riprova.");
        } finally {
            setLoading(false);
        }
    };

    const handleRestituzione = async (item) => {
        setLoading(true);
        try {
            const itemRef = doc(db, 'assegnazioniMagazzino', item.id);
            await updateDoc(itemRef, { statoAssegnazione: 'restituito' });

            const articoloRef = doc(db, 'magazzino', item.articolo.id);
            await updateDoc(articoloRef, { quantita: item.articolo.quantita + item.quantita });

            const updatedItems = assignedItems.map(assignedItem =>
                assignedItem.id === item.id ? { ...assignedItem, statoAssegnazione: 'restituito' } : assignedItem
            );
            setAssignedItems(updatedItems);

            setMessage(`Articolo "${item.articolo.modello}" restituito con successo.`);
        } catch (error) {
            console.error("Errore nella restituzione:", error);
            setMessage("Errore durante la restituzione. Riprova.");
        } finally {
            setLoading(false);
        }
    };

    const handleEliminazione = async (itemId) => {
        setLoading(true);
        try {
            const itemRef = doc(db, 'assegnazioniMagazzino', itemId);
            await deleteDoc(itemRef);
            const updatedItems = assignedItems.filter(item => item.id !== itemId);
            setAssignedItems(updatedItems);
            setMessage("Assegnazione eliminata con successo.");
        } catch (error) {
            console.error("Errore nell'eliminazione dell'assegnazione:", error);
            setMessage("Errore durante l'eliminazione. Riprova.");
        } finally {
            setLoading(false);
        }
    };

    const handleNavigateToReports = () => setView('reports');
    const handleNavigateToGestioneOperativa = () => setView('gestioneOperativa');
    const handleNavigateToWarehouseAssignments = () => setView('warehouseAssignments');
    const handleNavigateToNewReport = () => setView('newReport');
    const handleNavigateToAgenda = () => setView('agenda');
    const handleNavigateToMain = () => {
        setView('main');
        setMessage('');
    };

    if (cantieriLoading || !userData) {
        return (
            <div className="flex items-center justify-center min-h-screen bg-gray-100">
                <div className="animate-spin rounded-full h-12 w-12 border-4 border-t-4 border-gray-900"></div>
                <h2 className="ml-4 text-gray-700 text-xl font-semibold">Caricamento delle assegnazioni...</h2>
            </div>
        );
    }
    
return (
    <MaskLayout
        user={user}
        userData={userData}
        onLogout={onLogout}
        title="Area Tecnici"
        subtitle={user.email}
    >
        {view === 'main' && (
            <>
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 mb-8 max-w-xl mx-auto">
                    {/* Pulsante "Nuovo Rapporto" con icona */}
                    <div className="flex flex-col items-center">
                        <button
                            onClick={handleNavigateToNewReport}
                            className="w-20 h-20 flex items-center justify-center bg-purple-500 hover:bg-purple-600 text-white rounded-lg shadow-lg transition-all duration-300 transform hover:scale-105"
                            title="Nuovo Rapporto Fotografico"
                        >
                            <svg className="w-10 h-10" fill="currentColor" viewBox="0 0 20 20" xmlns="http://www.w3.org/2000/svg">
                                <path d="M4 3a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V5a2 2 0 00-2-2H4zm12 12H4l4-8 3 6 2-4 3 6z" />
                            </svg>
                        </button>
                        <span className="mt-2 text-sm text-gray-700 font-medium text-center">Nuovo Rapporto</span>
                    </div>

                    {/* Pulsante "Rapporti" (Vecchio Rapporto) con icona */}
                    <div className="flex flex-col items-center">
                        <button
                            onClick={handleNavigateToReports}
                            className="w-20 h-20 flex items-center justify-center bg-green-500 hover:bg-green-600 text-white rounded-lg shadow-lg transition-all duration-300 transform hover:scale-105"
                            title="Rapporti"
                        >
                            <svg className="w-10 h-10" fill="currentColor" viewBox="0 0 20 20" xmlns="http://www.w3.org/2000/svg">
                                <path d="M9 2a1 1 0 000 2h2a1 1 0 100-2H9z" />
                                <path fillRule="evenodd" d="M4 5a2 2 0 012-2h4.586A2 2 0 0113 3.414l6 6A2 2 0 0119.586 13H17v2h2v2h-2v2h-2v-2h-2v-2h2v-2h-2V9.414l-6-6V7a1 1 0 00-1 1v4H6a1 1 0 00-1 1v4a1 1 0 001 1h2v2H6a3 3 0 01-3-3V6a3 3 0 013-3h2V5H6z" clipRule="evenodd" />
                            </svg>
                        </button>
                        <span className="mt-2 text-sm text-gray-700 font-medium text-center">Rapporti</span>
                    </div>
                    
                    {/* Pulsante "Gestione Operativa" con icona */}
                    <div className="flex flex-col items-center">
                        <button
                            onClick={handleNavigateToGestioneOperativa}
                            className="w-20 h-20 flex items-center justify-center bg-blue-500 hover:bg-blue-600 text-white rounded-lg shadow-lg transition-all duration-300 transform hover:scale-105"
                            title="Gestione Operativa"
                        >
                            <svg className="w-10 h-10" fill="currentColor" viewBox="0 0 20 20" xmlns="http://www.w3.org/2000/svg">
                                <path fillRule="evenodd" d="M10 2a8 8 0 100 16 8 8 0 000-16zM5 8a1 1 0 011-1h8a1 1 0 110 2H6a1 1 0 01-1-1zm0 4a1 1 0 011-1h8a1 1 0 110 2H6a1 1 0 01-1-1z" clipRule="evenodd" />
                            </svg>
                        </button>
                        <span className="mt-2 text-sm text-gray-700 font-medium text-center">Gestione Operativa</span>
                    </div>
                    
                    {/* Pulsante "Assegnazioni Magazzino" con icona */}
                    <div className="flex flex-col items-center">
                        <button
                            onClick={handleNavigateToWarehouseAssignments}
                            className="w-20 h-20 flex items-center justify-center bg-yellow-500 hover:bg-yellow-600 text-white rounded-lg shadow-lg transition-all duration-300 transform hover:scale-105"
                            title="Assegnazioni Magazzino"
                        >
                            <svg className="w-10 h-10" fill="currentColor" viewBox="0 0 20 20" xmlns="http://www.w3.org/2000/svg">
                                <path d="M5 3a2 2 0 00-2 2v2a2 2 0 002 2h2a2 2 0 002-2V5a2 2 0 00-2-2H5zM5 11a2 2 0 00-2 2v2a2 2 0 002 2h2a2 2 0 002-2v-2a2 2 0 00-2-2H5zM11 5a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V5zM11 13a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
                            </svg>
                        </button>
                        <span className="mt-2 text-sm text-gray-700 font-medium text-center">Assegnazioni Magazzino</span>
                    </div>

                    {/* Pulsante "Agenda" con icona */}
                    <div className="flex flex-col items-center">
                        <button
                            onClick={handleNavigateToAgenda}
                            className="w-20 h-20 flex items-center justify-center bg-orange-500 hover:bg-orange-600 text-white rounded-lg shadow-lg transition-all duration-300 transform hover:scale-105"
                            title="Agenda"
                        >
                            <svg className="w-10 h-10" fill="currentColor" viewBox="0 0 20 20" xmlns="http://www.w3.org/2000/svg">
                                <path fillRule="evenodd" d="M6 2a1 1 0 00-1 1v1H4a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V6a2 2 0 00-2-2h-1V3a1 1 0 10-2 0v1H7V3a1 1 0 00-1-1zm0 5a1 1 0 000 2h8a1 1 0 100-2H6z" clipRule="evenodd" />
                            </svg>
                        </button>
                        <span className="mt-2 text-sm text-gray-700 font-medium text-center">Agenda</span>
                    </div>

                    {/* Pulsante "Google Maps" con icona */}
                    <div className="flex flex-col items-center">
                        <button
                            onClick={() => window.open('https://www.google.it/maps', '_blank')}
                            className="w-20 h-20 flex items-center justify-center bg-gray-500 hover:bg-gray-600 text-white rounded-lg shadow-lg transition-all duration-300 transform hover:scale-105"
                            title="Apri Google Maps"
                        >
                            <svg className="w-10 h-10" fill="currentColor" viewBox="0 0 20 20" xmlns="http://www.w3.org/2000/svg">
                                <path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
                            </svg>
                        </button>
                        <span className="mt-2 text-sm text-gray-700 font-medium text-center">Google Maps</span>
                    </div>
                </div>

                {/* Sezione Appuntamenti Imminenti */}
                <div className="bg-white p-6 rounded-lg shadow-md mt-8">
                    <h3 className="text-xl font-bold text-gray-800 mb-4 border-b pb-2">Appuntamenti dei prossimi 7 giorni</h3>
                    {upcomingEvents.length > 0 ? (
                        <ul className="space-y-4">
                            {upcomingEvents.map(event => (
                                <li key={event.id} className="p-4 bg-gray-100 rounded-lg border border-gray-200">
                                    <div className="flex items-center space-x-4">
                                        <span className="text-sm font-semibold text-gray-600">
                                            {event.start.toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' })}
                                        </span>
                                        <span className="text-sm font-semibold text-gray-600">
                                            {event.start.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })}
                                        </span>
                                    </div>
                                    <div className="mt-2">
                                        <h4 className="text-lg font-bold text-gray-800">{event.title}</h4>
                                        {event.description && (
                                            <p className="text-sm text-gray-600">{event.description}</p>
                                        )}
                                    </div>
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <p className="text-gray-500 italic">Nessun appuntamento imminente.</p>
                    )}
                </div>
            </>
        )}

        {view === 'reports' && (
            <>
                <ReportScreen
                    db={db}
                    userAziendaId={userData.companyID}
                    cantieri={cantieriAssegnati}
                    user={user}
                />
                <div className="mt-6">
                    <button
                        onClick={handleNavigateToMain}
                        className="bg-gray-500 hover:bg-gray-600 text-white font-bold py-2 px-4 rounded-full transition-colors duration-300"
                    >
                        Torna Indietro
                    </button>
                </div>
            </>
        )}

        {view === 'gestioneOperativa' && (
            <>
                <GestioneOperativaScreen
                    user={user}
                    userAziendaId={userData.companyID}
                />
                <div className="mt-6">
                    <button
                        onClick={handleNavigateToMain}
                        className="bg-gray-500 hover:bg-gray-600 text-white font-bold py-2 px-4 rounded-full transition-colors duration-300"
                    >
                        Torna Indietro
                    </button>
                </div>
            </>
        )}

        {view === 'warehouseAssignments' && (
            <>
                <AssegnazioniMagazzinoScreen
                    assignedItems={assignedItems}
                    users={users}
                    loading={loading}
                    handleRestituzione={handleRestituzione}
                    handleUpdateAssegnazioneStatus={handleUpdateAssegnazioneStatus}
                    handleEliminazione={handleEliminazione}
                    onBack={handleNavigateToMain}
                />
            </>
        )}

        {view === 'newReport' && (
            <>
                <ReportTecnicoScreen
                    db={db}
                    user={user}
                    userAziendaId={userData.companyID}
                    cantieri={cantieriAssegnati}
                    onBack={handleNavigateToMain}
                />
            </>
        )}

        {view === 'agenda' && (
            <>
                <Agenda
                    db={db}
                    user={user}
                    userAziendaId={userData.companyID}
                />
                <div className="mt-6">
                    <button
                        onClick={handleNavigateToMain}
                        className="bg-gray-500 hover:bg-gray-600 text-white font-bold py-2 px-4 rounded-full transition-colors duration-300"
                    >
                        Torna Indietro
                    </button>
                </div>
            </>
        )}
    </MaskLayout>
);
};

export default TecnicoMask;