import React, { useState, useEffect } from 'react';
import { useFirebaseData } from '../FirebaseContext';
import { collection, addDoc, serverTimestamp, query, where, getDocs } from 'firebase/firestore';
import { getStorage, ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import DocumentModal from './DocumentModal';
import MaskLayout from './MaskLayout';
import ActionButtons from './ActionButtons';
import AssegnazioniMagazzino from './AssegnazioniMagazzino';

// Funzione di utilità per simulare l'apertura di un file picker
const openFilePicker = (accept) => {
    return new Promise((resolve, reject) => {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = accept;
        input.capture = 'user';
        input.onchange = (e) => {
            const file = e.target.files[0];
            if (file) {
                resolve(file);
            } else {
                reject(new Error("Nessun file selezionato."));
            }
        };
        input.click();
    });
};

// Il componente ora riceve le prop `cantieri` e `cantieriLoading` direttamente da `MainAppContent`
const PrepostoMask = ({ user, onLogout, cantieri, cantieriLoading, welcomeMessage, userAziendaId }) => {
    // Ottieni l'istanza di db dal contesto Firebase
    const { db } = useFirebaseData();

    // Sostituito lo stato `cantieri` con la prop
    const [selectedCantiere, setSelectedCantiere] = useState('');
    const [selectedCantiereName, setSelectedCantiereName] = useState('');
    const [isSaving, setIsSaving] = useState(false);
    const [modalOpen, setModalOpen] = useState(false);
    const [statusMessage, setStatusMessage] = useState('');
    const [documents, setDocuments] = useState([]);
    const [fileUrls, setFileUrls] = useState([]);

    // Nuovi stati per le assegnazioni
    const [assegnazioni, setAssegnazioni] = useState([]);
    const [showAssegnazioniMagazzino, setShowAssegnazioniMagazzino] = useState(false);

    // Aggiungi questo useEffect per gestire la visualizzazione del modale
    useEffect(() => {
        // Mostra il modale solo se ci sono assegnazioni caricate
        if (assegnazioni.length > 0) {
            setShowAssegnazioniMagazzino(true);
        } else {
            // Se le assegnazioni sono state svuotate, chiudi il modale
            setShowAssegnazioniMagazzino(false);
        }
    }, [assegnazioni]);

    // Rimuoviamo l'hook useCantieri e il useEffect precedente.
    // Usiamo le prop `cantieri` e `cantieriLoading`.
    useEffect(() => {
        if (!cantieriLoading && cantieri.length > 0) {
            setSelectedCantiere(cantieri[0].id);
            setSelectedCantiereName(cantieri[0].nome);
        }
    }, [cantieri, cantieriLoading]);

    const handleCantiereChange = (e) => {
        const cantiereId = e.target.value;
        setSelectedCantiere(cantiereId);
        const cantiere = cantieri.find(c => c.id === cantiereId);
        if (cantiere) {
            setSelectedCantiereName(cantiere.nome);
        }
    };

    const sampleDocuments = [
        { id: "doc1", nomeDocumento: "Planimetria cantiere.pdf", descrizione: "Mappa dettagliata del cantiere.", urlDocumento: "https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf" },
        { id: "doc2", nomeDocumento: "Permessi di costruzione.pdf", descrizione: "Documenti approvati per i lavori.", urlDocumento: "https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf" },
        { id: "doc3", nomeDocumento: "Lista materiali.docx", descrizione: "Elenco completo dei materiali da utilizzare.", urlDocumento: "https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf" },
        { id: "doc4", nomeDocumento: "Schema impianto elettrico.dwg", descrizione: null, urlDocumento: "https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf" },
    ];

    const handleOpenDocumentsModal = () => {
        setDocuments(sampleDocuments);
        setModalOpen(true);
    };

    const getGpsLocation = () => {
        return new Promise((resolve, reject) => {
            if (navigator.geolocation) {
                navigator.geolocation.getCurrentPosition(
                    (position) => {
                        resolve({
                            latitude: position.coords.latitude,
                            longitude: position.coords.longitude,
                        });
                    },
                    (error) => {
                        reject(new Error(`Errore GPS: ${error.message}`));
                    },
                    { enableHighAccuracy: true }
                );
            } else {
                reject(new Error("Geolocalizzazione non supportata dal browser."));
            }
        });
    };

    const saveReport = async (reportType, urls, location, companyId, cantiereName) => {
        if (!selectedCantiere) {
            setStatusMessage("Per favore, seleziona un cantiere prima di procedere.");
            return;
        }
        if (!user || !user.uid) {
            setStatusMessage("Utente non autenticato. Riprova il login.");
            return;
        }

        setIsSaving(true);
        setStatusMessage(`Salvataggio ${reportType}...`);

        try {
            const reportsRef = collection(db, "reports");
            // Usa direttamente l'oggetto `user` per ottenere il nome e cognome
            const prepostoName = user.nome && user.cognome ? `${user.nome} ${user.cognome}` : user.email || 'Utente Sconosciuto';
            const reportData = {
                userId: user.uid,
                companyID: companyId,
                cantiereId: selectedCantiere,
                tipologia: reportType,
                data: serverTimestamp(),
                fileUrls: urls,
                location: location,
                prepostoName: prepostoName,
                cantiereName: cantiereName,
            };

            await addDoc(reportsRef, reportData);
            setStatusMessage(`${reportType} salvato con successo!`);
            setFileUrls([]);
        } catch (error) {
            console.error("Errore nel salvataggio del report:", error);
            setStatusMessage(`Errore nel salvataggio del report: ${error.message}`);
        } finally {
            setIsSaving(false);
        }
    };

    const handlePhoto = async () => {
        try {
            const file = await openFilePicker('image/*');
            setStatusMessage(`Caricamento foto in corso...`);
            const storage = getStorage();
            const storageRef = ref(storage, `reports/${user.uid}/${selectedCantiere}/foto_${Date.now()}.jpg`);
            await uploadBytes(storageRef, file);
            const fileUrl = await getDownloadURL(storageRef);
            setFileUrls(prevUrls => [...prevUrls, fileUrl]);
            setStatusMessage(`Foto caricata. Totale foto: ${fileUrls.length + 1}.`);
        } catch (error) {
            console.error("Errore nella gestione della foto:", error);
            setStatusMessage(`Errore nella gestione della foto: ${error.message}`);
        }
    };

    const handleVideo = async () => {
        try {
            const file = await openFilePicker('video/*');
            setStatusMessage(`Caricamento video in corso...`);
            const storage = getStorage();
            const storageRef = ref(storage, `reports/${user.uid}/${selectedCantiere}/video_${Date.now()}.mp4`);
            await uploadBytes(storageRef, file);
            const fileUrl = await getDownloadURL(storageRef);
            setFileUrls(prevUrls => [...prevUrls, fileUrl]);
            setStatusMessage(`Video caricato. Totale file: ${fileUrls.length + 1}.`);
        } catch (error) {
            console.error("Errore nella gestione del video:", error);
            setStatusMessage(`Errore nella gestione del video: ${error.message}`);
        }
    };

    const handleSaveReport = async (reportType) => {
        if (fileUrls.length === 0) {
            setStatusMessage("Nessun file da salvare. Scatta almeno una foto o registra un video.");
            return;
        }

        try {
            const location = await getGpsLocation();
            await saveReport(reportType, fileUrls, location, userAziendaId, selectedCantiereName);
        } catch (error) {
            setStatusMessage(`Errore nel salvataggio del report: ${error.message}`);
        }
    };

    // Funzione per recuperare le assegnazioni dal magazzino
    const fetchAssegnazioni = async () => {
        setStatusMessage("Caricamento assegnazioni in corso...");
        setIsSaving(true);

        try {
            const q = query(
                collection(db, "assegnazioniMagazzino"),
                where('dipendente.id', '==', user.uid),
                where('companyID', '==', userAziendaId),
                where('statoAssegnazione', 'in', ['da confermare', 'in uso'])
            );
            const querySnapshot = await getDocs(q);

            const fetchedAssegnazioni = querySnapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            }));

            console.log("Assegnazioni caricate per lo stato:", fetchedAssegnazioni);

            setAssegnazioni(fetchedAssegnazioni);
            setStatusMessage("Assegnazioni caricate con successo.");
        } catch (error) {
            console.error("Errore nel recupero delle assegnazioni:", error);
            setStatusMessage(`Errore: ${error.message}`);
        } finally {
            setIsSaving(false);
        }
    };

    // Nuova funzione per gestire la conferma dello stato
    const handleAssegnazioneConfirmed = () => {
        // Nasconde il modale e ricarica i dati
        setShowAssegnazioniMagazzino(false);
        fetchAssegnazioni();
    };

    return (
        <MaskLayout
            user={user}
            onLogout={onLogout}
            selectedCantiere={selectedCantiere}
            onCantiereChange={handleCantiereChange}
            cantieri={cantieri}
            cantieriLoading={cantieriLoading}
            isSaving={isSaving}
            title={welcomeMessage} // Passiamo la prop `welcomeMessage` come titolo
            subtitle={user?.email}
        >
            {showAssegnazioniMagazzino ? (
                <AssegnazioniMagazzino
                    assegnazioni={assegnazioni}
                    onClose={() => setShowAssegnazioniMagazzino(false)}
                    onUpdateStatus={handleAssegnazioneConfirmed}
                />
            ) : (
                <>
                    <div className="flex items-center space-x-2 mb-4">
                        <button
                            onClick={fetchAssegnazioni}
                            className="w-full sm:w-auto bg-blue-500 hover:bg-blue-600 text-white font-bold py-3 px-6 rounded-lg shadow-lg transition-colors"
                            disabled={isSaving}
                        >
                            Mostra Assegnazioni
                        </button>
                    </div>
                    {fileUrls.length > 0 && (
                        <div className="mt-4 p-4 text-center text-sm font-medium text-gray-700 bg-blue-100 rounded-lg">
                            Hai {fileUrls.length} file pronti per il salvataggio.
                        </div>
                    )}
                    <ActionButtons
                        isSaving={isSaving}
                        selectedCantiere={selectedCantiere}
                        onPhoto={handlePhoto}
                        onVideo={handleVideo}
                        onOpenDocumentsModal={handleOpenDocumentsModal}
                    />

                    <div className="mt-4 flex justify-center">
                        {fileUrls.length > 0 && (
                            <button
                                onClick={() => handleSaveReport("Report Fotografico")}
                                className="bg-green-500 hover:bg-green-600 text-white font-bold py-2 px-6 rounded-lg shadow-lg transition-colors"
                                disabled={isSaving}
                            >
                                Salva Report ( {fileUrls.length} file )
                            </button>
                        )}
                    </div>
                </>
            )}

            {statusMessage && (
                <div className="mt-4 p-4 text-center text-sm font-medium text-gray-700 bg-gray-200 rounded-lg">
                    {statusMessage}
                </div>
            )}
            <DocumentModal
                isOpen={modalOpen}
                onClose={() => setModalOpen(false)}
                documents={documents}
                cantiereName={selectedCantiereName}
            />
        </MaskLayout>
    );
};

export default PrepostoMask;
