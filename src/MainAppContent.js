// File: src/MainAppContent.js

import React from 'react';
import { useAuthentication } from './useAuthentication';
import { useFirebaseData } from './FirebaseContext';
import { useCantieri } from './hooks/useCantieri';
import PrepostoMask from './components/PrepostoMask';
import TecnicoMask from './components/TecnicoMask';

const MainAppContent = () => {
    const { currentUser, userRole, loadingAuth, userAziendaId, handleLogout } = useAuthentication();
    const { db } = useFirebaseData();

    // La chiamata all'hook rimane la stessa, perché l'hook stesso gestisce la logica del ruolo
    const { cantieri, loading: cantieriLoading } = useCantieri(db, currentUser, userRole, userAziendaId);

    // Gestione degli stati di caricamento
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

    if (userRole === 'preposto') {
        return (
            <PrepostoMask
                user={currentUser}
                onLogout={handleLogout}
                cantieri={cantieri}
                cantieriLoading={cantieriLoading}
                welcomeMessage={welcomeMessage}
                userAziendaId={userAziendaId}
                db={db} // <-- Aggiungi questa riga
            />
        );
    } else if (userRole === 'tecnico') {
        return (
            <TecnicoMask
            user={currentUser}
            userData={{ companyID: userAziendaId, ruolo: userRole, ...currentUser }} // Modificato
            onLogout={handleLogout}
            cantieri={cantieri}
            cantieriLoading={cantieriLoading}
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