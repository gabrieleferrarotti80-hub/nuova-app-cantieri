// File: src/MainAppContent.js

import React, { useEffect, useState } from 'react';
import { useAuthentication } from './useAuthentication';
import { useFirebaseData } from './FirebaseContext';
import { useCantieriAziendali } from './hooks/useCantieriAziendali';
import { useAssegnazioniCantiere } from './hooks/useAssegnazioniCantiere';

import PrepostoMask from './components/PrepostoMask';
import TecnicoMask from './components/TecnicoMask';

const MainAppContent = () => {
    const { currentUser, userRole, loadingAuth, userAziendaId, handleLogout } = useAuthentication();
    const { db } = useFirebaseData();

    // Carica entrambi i set di dati in parallelo, indipendentemente dal ruolo.
    const { cantieri: cantieriAssegnati, loading: assegnazioniLoading } = useAssegnazioniCantiere(db, currentUser);
    const { cantieri: cantieriAziendali, loading: aziendaliLoading } = useCantieriAziendali(db, userAziendaId);

    // Unisci i cantieri in un unico array per i ruoli di preposto/titolare
    const [combinedCantieri, setCombinedCantieri] = useState([]);

    useEffect(() => {
        if (userRole === 'preposto' || userRole === 'titolare azienda') {
            if (!assegnazioniLoading && cantieriAssegnati.length > 0) {
                setCombinedCantieri(cantieriAssegnati);
            }
        }
        // Qui potresti unire anche i cantieri aziendali se necessario
    }, [cantieriAssegnati, assegnazioniLoading, userRole]);

    // Gestione degli stati di caricamento generali
    const cantieriLoading = assegnazioniLoading || aziendaliLoading || !userAziendaId;

    // LOG DI DEBUG
    console.log("DEBUG MAIN APP: Stato corrente dei dati");
    console.log("cantieriAssegnati:", cantieriAssegnati);
    console.log("assegnazioniLoading:", assegnazioniLoading);
    console.log("combinedCantieri:", combinedCantieri);
    console.log("cantieriLoading:", cantieriLoading);

    if (loadingAuth || cantieriLoading) {
        return (
            <div className="flex items-center justify-center min-h-screen bg-gray-100">
                <div className="loader ease-linear rounded-full border-4 border-t-4 border-gray-200 h-12 w-12 mb-4 animate-spin"></div>
                <h2 className="text-center text-gray-700 text-xl font-semibold">Caricamento...</h2>
            </div>
        );
    }
    
    if (!currentUser) {
        return (
            <div className="flex flex-col items-center justify-center min-h-screen bg-gray-100 p-4">
                <div className="bg-white p-8 rounded-3xl shadow-2xl text-center">
                    <h1 className="text-3xl font-bold text-gray-800 mb-4">Accesso richiesto</h1>
                    <p className="text-gray-600">
                        Per favore, accedi con la tua email e password.
                    </p>
                </div>
            </div>
        );
    }

    const welcomeMessage = `Benvenuto, ${currentUser.nome || 'Utente'}!`;

    // Scegli quale maschera visualizzare e quale prop 'cantieri' passare
    if (userRole === 'preposto' || userRole === 'titolare azienda') {
        return (
            <PrepostoMask
                user={currentUser}
                onLogout={handleLogout}
                // Passa i cantieri specifici dell'utente
                cantieri={combinedCantieri}
                cantieriLoading={assegnazioniLoading}
                welcomeMessage={welcomeMessage}
                userAziendaId={userAziendaId}
                db={db}
            />
        );
    } else if (userRole === 'tecnico') {
        return (
            <TecnicoMask
                user={currentUser}
                userData={{ companyID: userAziendaId, ruolo: userRole, ...currentUser }}
                onLogout={handleLogout}
                // Passa i cantieri dell'intera azienda
                cantieri={cantieriAziendali}
                cantieriLoading={aziendaliLoading}
            />
        );
    } else {
        return (
            <div className="flex flex-col items-center justify-center min-h-screen bg-gray-100 p-4">
                <div className="bg-white p-8 rounded-3xl shadow-2xl text-center">
                    <h1 className="text-3xl font-bold text-gray-800 mb-4">Accesso negato</h1>
                    <p className="text-gray-600">
                        Il tuo ruolo non è riconosciuto. Contatta l'amministratore.
                    </p>
                </div>
            </div>
        );
    }
};

export default MainAppContent;