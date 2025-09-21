// src/components/AssegnazioniMagazzinoScreen.js

import React, { useState } from 'react';
import { ArrowPathIcon, ClipboardDocumentCheckIcon } from '@heroicons/react/24/solid';
import { format } from 'date-fns';
import { it } from 'date-fns/locale';

// Componente Modal Semplificato
const Modal = ({ isOpen, onClose, onConfirm, title, message, actionText, isDanger }) => {
    if (!isOpen) return null;

    const actionClass = isDanger ? 'bg-red-500 hover:bg-red-600' : 'bg-green-500 hover:bg-green-600';

    return (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full flex justify-center items-center z-50">
            <div className="bg-white p-6 rounded-lg shadow-xl w-full max-w-sm mx-4">
                <h3 className="text-xl font-bold text-gray-900 mb-4">{title}</h3>
                <p className="text-gray-600 mb-6">{message}</p>
                <div className="flex justify-end space-x-4">
                    <button
                        onClick={onClose}
                        className="py-2 px-4 border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50 focus:outline-none"
                    >
                        Annulla
                    </button>
                    <button
                        onClick={onConfirm}
                        className={`py-2 px-4 rounded-md text-white text-sm font-medium ${actionClass} focus:outline-none`}
                    >
                        {actionText}
                    </button>
                </div>
            </div>
        </div>
    );
};

const AssegnazioniMagazzinoScreen = ({
    assignedItems,
    users,
    loading,
    handleRestituzione,
    handleUpdateAssegnazioneStatus,
    handleEliminazione,
    onBack
}) => {
    const [selectedItem, setSelectedItem] = useState(null);
    const [showModal, setShowModal] = useState(false);
    const [modalAction, setModalAction] = useState(null);

    const usersMap = users?.reduce((acc, user) => ({ ...acc, [user.id]: user }), {}) || {};

    const openModal = (action, item) => {
        setModalAction(action);
        setSelectedItem(item);
        setShowModal(true);
    };

    const closeModal = () => {
        setShowModal(false);
        setSelectedItem(null);
        setModalAction(null);
    };

    const handleConfirmAction = () => {
        if (!selectedItem || !modalAction) return;

        switch (modalAction) {
            case 'restituisci':
                handleRestituzione(selectedItem);
                break;
            case 'in-uso':
                handleUpdateAssegnazioneStatus(selectedItem.id, 'in uso');
                break;
            case 'guasto':
                handleUpdateAssegnazioneStatus(selectedItem.id, 'guasto');
                break;
            case 'perso':
                handleUpdateAssegnazioneStatus(selectedItem.id, 'furto');
                break;
            case 'elimina':
                handleEliminazione(selectedItem.id);
                break;
            default:
                break;
        }
        closeModal();
    };

    const getStatusColorClass = (status) => {
        switch (status) {
            case 'da confermare':
                return 'bg-yellow-100 text-yellow-800';
            case 'confermato':
                return 'bg-green-100 text-green-800';
            case 'in uso':
                return 'bg-blue-100 text-blue-800';
            case 'restituito':
                return 'bg-gray-100 text-gray-800';
            case 'guasto':
                return 'bg-red-100 text-red-800';
            case 'furto':
                return 'bg-purple-100 text-purple-800';
            default:
                return 'bg-gray-100 text-gray-800';
        }
    };

    const modalContent = () => {
        if (!selectedItem) return {};
        switch (modalAction) {
            case 'restituisci':
                return {
                    title: "Conferma Restituzione",
                    message: `Sei sicuro di voler registrare la restituzione di "${selectedItem.articolo?.Marca} ${selectedItem.articolo?.Modello}" (Codice: ${selectedItem.articolo?.Codice}) da parte di ${usersMap[selectedItem.dipendenteId]?.nome}?`,
                    actionText: "Conferma Restituzione"
                };
            case 'in-uso':
                return {
                    title: "Segnala in Uso",
                    message: `Sei sicuro di voler aggiornare lo stato di questo articolo a "in uso"?`,
                    actionText: "Aggiorna"
                };
            case 'guasto':
                return {
                    title: "Segnala Guasto",
                    message: `Sei sicuro di voler segnalare "${selectedItem.articolo?.Marca} ${selectedItem.articolo?.Modello}" (Codice: ${selectedItem.articolo?.Codice}) come guasto?`,
                    actionText: "Segnala Guasto"
                };
            case 'perso':
                return {
                    title: "Segnala Furto/Perso",
                    message: `Sei sicuro di voler segnalare "${selectedItem.articolo?.Marca} ${selectedItem.articolo?.Modello}" (Codice: ${selectedItem.articolo?.Codice}) come perso o rubato?`,
                    actionText: "Segnala"
                };
            case 'elimina':
                return {
                    title: "Elimina Assegnazione",
                    message: `Sei sicuro di voler eliminare questa assegnazione? Questa azione è irreversibile.`,
                    actionText: "Elimina"
                };
            default:
                return {};
        }
    };

    const filteredAssignedItems = (assignedItems || []).filter(item =>
        item.statoAssegnazione !== 'restituito' &&
        item.statoAssegnazione !== 'archiviato' &&
        item.statoAssegnazione !== 'guasto' &&
        item.statoAssegnazione !== 'furto'
    );

    if (loading) {
        return (
            <div className="text-center text-gray-500 p-8">
                <ArrowPathIcon className="animate-spin h-8 w-8 text-indigo-500 mx-auto" />
                <p>Caricamento assegnazioni in corso...</p>
            </div>
        );
    }

    if (filteredAssignedItems.length === 0) {
        return (
            <div className="text-center p-8 space-y-4">
                <ClipboardDocumentCheckIcon className="h-20 w-20 text-gray-400 mx-auto" />
                <h3 className="text-2xl font-semibold text-gray-700">Nessuna attrezzatura assegnata.</h3>
                <p className="text-gray-500">Non ci sono assegnazioni attive da gestire.</p>
            </div>
        );
    }

    return (
        <div className="space-y-6 animate-fade-in">
            <button onClick={onBack} className="flex items-center gap-2 text-gray-600 mb-4 hover:underline">
                <ArrowPathIcon className="h-4 w-4" />
                Torna Indietro
            </button>
            <h2 className="text-3xl font-bold text-gray-800">Gestione Assegnazioni Magazzino</h2>
            <p className="text-gray-600">Visualizza e gestisci le attrezzature assegnate ai dipendenti.</p>

            <div className="overflow-x-auto bg-white rounded-lg shadow-xl">
                <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                        <tr>
                            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                Assegnato a
                            </th>
                            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                Codice
                            </th>
                            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                Articolo
                            </th>
                            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                Data Assegnazione
                            </th>
                            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                Stato
                            </th>
                            <th scope="col" className="relative px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                                Azioni
                            </th>
                        </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                        {filteredAssignedItems.map((item) => (
                            <tr key={item.id} className="hover:bg-gray-50">
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                    {usersMap[item.dipendenteId]?.nome} {usersMap[item.dipendenteId]?.cognome}
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                    {item.articolo?.Codice}
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                                    {item.articolo?.Marca} {item.articolo?.Modello}
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                    {item.dataAssegnazione?.toDate().toLocaleDateString('it-IT')}
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm">
                                    <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${getStatusColorClass(item.statoAssegnazione)}`}>
                                        {item.statoAssegnazione}
                                    </span>
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                    <div className="flex justify-end space-x-2">
                                        {item.statoAssegnazione === 'confermato' && (
                                            <button onClick={() => openModal('in-uso', item)} className="py-1 px-3 rounded-md text-white bg-blue-500 hover:bg-blue-600 transition-colors duration-200" title="Aggiorna stato a 'In Uso'">
                                                In Uso
                                            </button>
                                        )}
                                        {item.statoAssegnazione === 'in uso' && (
                                            <button onClick={() => openModal('restituisci', item)} className="py-1 px-3 rounded-md text-white bg-gray-500 hover:bg-gray-600 transition-colors duration-200" title="Restituzione">
                                                Restituisci
                                            </button>
                                        )}
                                        <button onClick={() => openModal('guasto', item)} className="text-red-600 hover:text-red-900 transition-colors" title="Segnala come Guasto">
                                            Guasto
                                        </button>
                                        <button onClick={() => openModal('perso', item)} className="text-red-600 hover:text-red-900 transition-colors" title="Segnala come Perso">
                                            Perso
                                        </button>
                                        <button onClick={() => openModal('elimina', item)} className="text-red-600 hover:text-red-900 transition-colors" title="Elimina Assegnazione">
                                            Elimina
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            <Modal
                isOpen={showModal}
                onClose={closeModal}
                title={modalContent().title}
                message={modalContent().message}
                actionText={modalContent().actionText}
                onConfirm={handleConfirmAction}
                isDanger={modalAction === 'perso' || modalAction === 'elimina'}
            />
        </div>
    );
};

export default AssegnazioniMagazzinoScreen;