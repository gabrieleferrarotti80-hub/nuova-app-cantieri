// src/components/GestioneOperativaScreen.jsx

import React, { useMemo, useState } from 'react';
import { ArrowPathIcon, MagnifyingGlassIcon } from '@heroicons/react/24/solid';
import { doc, deleteDoc } from 'firebase/firestore';
import { useFirebaseData } from '../FirebaseContext';

// Rimuovi la prop 'onBack' dalla definizione del componente
const GestioneOperativaScreen = ({ userAziendaId, user }) => {
    // Ora prendiamo i dati con i loro nomi corretti
    const { db, reports, companies, users, cantieri, loadingData } = useFirebaseData();

    // Log iniziale per debug
    console.log("DEBUG GESTIONE: Stato di caricamento:", loadingData);
    console.log("DEBUG GESTIONE: ID Azienda utente passato:", userAziendaId);
    console.log("DEBUG GESTIONE: Dati reports da useFirebaseData:", reports);
    console.log("DEBUG GESTIONE: Dati companies da useFirebaseData:", companies);
    console.log("DEBUG GESTIONE: Dati users da useFirebaseData:", users);
    console.log("DEBUG GESTIONE: Dati cantieri da useFirebaseData:", cantieri);

    const [searchTerm, setSearchTerm] = useState('');
    const [dateFilter, setDateFilter] = useState('all'); 
    const [sortConfig, setSortConfig] = useState({ key: null, direction: 'ascending' });
    const userRole = user?.role;

    const requestSort = (key) => {
        let direction = 'ascending';
        if (sortConfig.key === key && sortConfig.direction === 'ascending') {
            direction = 'descending';
        }
        setSortConfig({ key, direction });
    };

    // Creiamo la mappa degli operatori dai dati 'users'
    const usersMap = useMemo(() => {
        return (users || []).reduce((acc, p) => ({ ...acc, [p.id]: `${p.nome} ${p.cognome}` }), {});
    }, [users]);

    // Creiamo la mappa dei cantieri dai dati 'cantieri'
    const cantieriMap = useMemo(() => {
        return (cantieri || []).reduce((acc, s) => ({ ...acc, [s.cantiereId]: s.nomeCantiere }), {});
    }, [cantieri]);

    const companyMap = useMemo(() => {
        return (companies || []).reduce((acc, c) => ({ ...acc, [c.id]: c.companyName || c.name }), {});
    }, [companies]);

    const sortedReports = useMemo(() => {
        console.log("DEBUG GESTIONE: Report prima del filtro per azienda:", reports?.length);
        const filteredByCompany = userAziendaId
            ? (reports || []).filter(report => report.companyID === userAziendaId)
            : (reports || []);
        console.log("DEBUG GESTIONE: Report dopo il filtro per azienda:", filteredByCompany.length);

        // Filtro per data
        const now = new Date();
        const filteredByDate = filteredByCompany.filter(report => {
            if (dateFilter === 'all') {
                return true;
            }
            const reportDate = report.data?.toDate();
            if (!reportDate) return false;

            const diffInDays = (now.getTime() - reportDate.getTime()) / (1000 * 60 * 60 * 24);
            if (dateFilter === 'today') {
                const isToday = now.getFullYear() === reportDate.getFullYear() &&
                                now.getMonth() === reportDate.getMonth() &&
                                now.getDate() === reportDate.getDate();
                return isToday;
            }
            if (dateFilter === 'last7days') {
                return diffInDays <= 7;
            }
            if (dateFilter === 'last30days') {
                return diffInDays <= 30;
            }
            return true;
        });

        // Applica il filtro di ricerca
        const lowerCaseSearchTerm = searchTerm ? searchTerm.toLowerCase() : '';
        let finalSortedItems = filteredByDate.filter(report => {
            const userName = usersMap[report.userId] || '';
            const cantiereName = cantieriMap[report.cantiereId] || '';
            const companyName = companyMap[report.companyID] || '';
            const reportType = report.tipologia || '';
            const isArtifact = report.isArtifact ? 'artifact' : '';

            return (
                userName.toLowerCase().includes(lowerCaseSearchTerm) ||
                cantiereName.toLowerCase().includes(lowerCaseSearchTerm) ||
                companyName.toLowerCase().includes(lowerCaseSearchTerm) ||
                reportType.toLowerCase().includes(lowerCaseSearchTerm) ||
                isArtifact.toLowerCase().includes(lowerCaseSearchTerm)
            );
        });

        // Ordinamento per data: dal più recente al meno recente (PRIORITARIO)
        finalSortedItems = [...finalSortedItems].sort((a, b) => {
            const dateA = a.data?.toDate()?.getTime() || 0;
            const dateB = b.data?.toDate()?.getTime() || 0;
            return dateB - dateA; // Ordine decrescente
        });

        // Applica l'ordinamento aggiuntivo se l'utente ha cliccato su una colonna
        if (sortConfig.key !== null) {
            finalSortedItems = [...finalSortedItems].sort((a, b) => {
                let aValue = a[sortConfig.key];
                let bValue = b[sortConfig.key];
                
                if (sortConfig.key === 'userId') {
                    aValue = usersMap[a.userId] || '';
                    bValue = usersMap[b.userId] || '';
                } else if (sortConfig.key === 'cantiereId') {
                    aValue = cantieriMap[a.cantiereId] || '';
                    bValue = cantieriMap[b.cantiereId] || '';
                } else if (sortConfig.key === 'companyID') {
                    aValue = companyMap[a.companyID] || '';
                    bValue = companyMap[b.companyID] || '';
                } else if (sortConfig.key === 'data') {
                    aValue = a.data?.toDate()?.getTime() || 0;
                    bValue = b.data?.toDate()?.getTime() || 0;
                }

                if (aValue < bValue) {
                    return sortConfig.direction === 'ascending' ? -1 : 1;
                }
                if (aValue > bValue) {
                    return sortConfig.direction === 'ascending' ? 1 : -1;
                }
                return 0;
            });
        }
        
        console.log("DEBUG GESTIONE: Report finali ordinati e filtrati:", finalSortedItems);
        return finalSortedItems;
    }, [reports, searchTerm, sortConfig, usersMap, cantieriMap, companyMap, userAziendaId, dateFilter]);

    const formatDate = (timestamp) => {
        if (!timestamp || !timestamp.toDate) {
            return 'N/A';
        }
        const date = timestamp.toDate();
        return date.toLocaleDateString('it-IT');
    };

    const formatTime = (timestamp) => {
        if (!timestamp || !timestamp.toDate) {
            return 'N/A';
        }
        const date = timestamp.toDate();
        return date.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });
    };

    const handleDeleteReport = async (report) => {
        if (window.confirm("Sei sicuro di voler eliminare questo report? L'azione non è reversibile.")) {
            try {
                const reportRef = report.isArtifact
                    ? doc(db, 'artifact', 'reports', report.id)
                    : doc(db, 'reports', report.id);

                await deleteDoc(reportRef);
                console.log("Report eliminato con successo!");
            } catch (error) {
                console.error("Errore durante l'eliminazione del report: ", error);
                alert("Si è verificato un errore durante l'eliminazione. Riprova.");
            }
        }
    };

    return (
        <div className="space-y-6 animate-fade-in">
            <div className="flex items-center justify-between mb-4">
                {/* Rimuovi il pulsante 'Torna indietro' da qui */}
                {/* Il pulsante sarà gestito dal componente genitore (TecnicoMask) */}
                <div className="flex items-center justify-between w-full">
                    <div className="relative">
                        <input
                            type="text"
                            placeholder="Cerca..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="pl-10 pr-4 py-2 rounded-lg border-gray-300 focus:ring-indigo-500 focus:border-indigo-500"
                        />
                        <MagnifyingGlassIcon className="h-5 w-5 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                    </div>
                    {/* Aggiungi il selettore del filtro data qui */}
                    <div className="relative">
                        <select
                            value={dateFilter}
                            onChange={(e) => setDateFilter(e.target.value)}
                            className="block w-full rounded-lg border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"
                        >
                            <option value="all">Tutti i report</option>
                            <option value="today">Oggi</option>
                            <option value="last7days">Ultimi 7 giorni</option>
                            <option value="last30days">Ultimi 30 giorni</option>
                        </select>
                    </div>
                </div>
            </div>

            <h1 className="text-3xl font-bold text-gray-800">Report e Analisi</h1>

            {loadingData ? (
                <div className="text-center text-gray-500">
                    <ArrowPathIcon className="animate-spin h-8 w-8 text-indigo-500 mx-auto" />
                    <p>Caricamento dati in corso...</p>
                </div>
            ) : sortedReports.length === 0 ? (
                <div className="text-center text-gray-500 p-8 bg-white rounded-2xl shadow-xl">
                    <p>Nessun dato trovato.</p>
                </div>
            ) : (
                <div className="bg-white rounded-2xl shadow-xl overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-50">
                            <tr>
                                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer" onClick={() => requestSort('data')}>
                                    Data {sortConfig.key === 'data' ? (sortConfig.direction === 'ascending' ? '▲' : '▼') : ''}
                                </th>
                                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                    Ora
                                </th>
                                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer" onClick={() => requestSort('userId')}>
                                    Operatore {sortConfig.key === 'userId' ? (sortConfig.direction === 'ascending' ? '▲' : '▼') : ''}
                                </th>
                                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer" onClick={() => requestSort('cantiereId')}>
                                    Cantiere {sortConfig.key === 'cantiereId' ? (sortConfig.direction === 'ascending' ? '▲' : '▼') : ''}
                                </th>
                                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer" onClick={() => requestSort('tipologia')}>
                                    Tipologia {sortConfig.key === 'tipologia' ? (sortConfig.direction === 'ascending' ? '▲' : '▼') : ''}
                                </th>
                                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Posizione</th>
                                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">File</th>
                                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Azioni</th>
                            </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                            {sortedReports.map((item) => {
                                const personnelName = usersMap[item.userId];
                                const siteName = cantieriMap[item.cantiereId];

                                let fileUrls = [];
                                if (Array.isArray(item.fileUrls)) {
                                    fileUrls = item.fileUrls;
                                } else if (item.fileUrls && typeof item.fileUrls === 'string') {
                                    fileUrls = [item.fileUrls];
                                } else if (item.fileUrl && typeof item.fileUrl === 'string') {
                                    fileUrls = [item.fileUrl];
                                }

                                const firstImageURL = fileUrls.find(url => /\.(jpg|jpeg|png|gif|webp|svg)$/i.test(url.split('?')[0]));
                                const fileToDisplay = firstImageURL || (fileUrls.length > 0 ? fileUrls[0] : null);
                                const isImage = fileToDisplay && /\.(jpg|jpeg|png|gif|webp|svg)$/i.test(fileToDisplay.split('?')[0]);

                                return (
                                    <tr key={item.id}>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{formatDate(item.data)}</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{formatTime(item.data)}</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{personnelName || 'N/A'}</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{siteName || 'N/A'}</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{item.tipologia || 'N/A'}</td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm">
                                            {item.location?.latitude && item.location?.longitude ? (
                                                <a
                                                    href={`http://google.com/maps/place/${item.location.latitude},${item.location.longitude}`}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="text-blue-600 hover:underline"
                                                >
                                                    Mostra su Mappa
                                                </a>
                                            ) : (
                                                "N/A"
                                            )}
                                        </td>
                                        <td className="px-6 py-4 text-sm w-24">
                                            {fileToDisplay ? (
                                                isImage ? (
                                                    <a href={fileToDisplay} target="_blank" rel="noopener noreferrer">
                                                        <img
                                                            src={fileToDisplay}
                                                            alt="Anteprima File"
                                                            className="h-16 w-16 object-cover rounded-md shadow-sm"
                                                        />
                                                    </a>
                                                ) : (
                                                    <a href={fileToDisplay} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">
                                                        Visualizza File
                                                    </a>
                                                )
                                            ) : (
                                                "Nessun file"
                                            )}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                                            <button
                                                onClick={() => handleDeleteReport(item)}
                                                className="text-red-600 hover:text-red-900"
                                            >
                                                Elimina
                                            </button>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
};

export default GestioneOperativaScreen;