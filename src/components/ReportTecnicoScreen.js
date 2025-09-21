// src/components/ReportTecnicoScreen.js
 
 import React, { useState, useEffect } from 'react';
 import { collection, addDoc, serverTimestamp, doc, updateDoc } from 'firebase/firestore';
 import { getStorage, ref, uploadBytes, getDownloadURL } from 'firebase/storage';
 import { CameraIcon, MapPinIcon } from '@heroicons/react/24/solid';
 
 // Componente per il Modal della Nota
 const NoteModal = ({ isOpen, onClose, onSave, isSaving }) => {
     const [note, setNote] = useState('');
 
     if (!isOpen) return null;
 
     return (
         <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full flex justify-center items-center z-50">
             <div className="bg-white p-6 rounded-lg shadow-xl w-full max-w-md mx-4">
                 <h3 className="text-xl font-bold text-gray-900 mb-4">Aggiungi una nota</h3>
                 <textarea
                     className="w-full h-32 p-3 text-sm text-gray-700 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
                     placeholder="Scrivi qui la tua nota..."
                     value={note}
                     onChange={(e) => setNote(e.target.value)}
                 ></textarea>
                 <div className="flex justify-end space-x-4 mt-4">
                     <button
                         onClick={onClose}
                         className="py-2 px-4 border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50 focus:outline-none"
                         disabled={isSaving}
                     >
                         Annulla
                     </button>
                     <button
                         onClick={() => onSave(note)}
                         className={`py-2 px-4 rounded-md text-white text-sm font-medium transition-colors ${isSaving || !note.trim() ? 'bg-gray-400 cursor-not-allowed' : 'bg-green-500 hover:bg-green-600'}`}
                         disabled={isSaving || !note.trim()}
                     >
                         {isSaving ? 'Salvataggio...' : 'Salva Nota'}
                     </button>
                 </div>
             </div>
         </div>
     );
 };
 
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
 
 const ReportTecnicoScreen = ({ db, user, userAziendaId, cantieri, onBack }) => {
     const [selectedCantiere, setSelectedCantiere] = useState('');
     const [selectedCantiereName, setSelectedCantiereName] = useState('');
     const [isPreparing, setIsPreparing] = useState(false);
     const [isSaving, setIsSaving] = useState(false);
     const [statusMessage, setStatusMessage] = useState('');
     const [isNoteModalOpen, setIsNoteModalOpen] = useState(false);
     const [savedReportId, setSavedReportId] = useState(null);
 
     useEffect(() => {
         if (cantieri && cantieri.length > 0) {
             setSelectedCantiere(cantieri[0].id);
             setSelectedCantiereName(cantieri[0].nome);
         }
     }, [cantieri]);
 
     const handleCantiereChange = (e) => {
         const cantiereId = e.target.value;
         setSelectedCantiere(cantiereId);
         const cantiere = cantieri.find(c => c.id === cantiereId);
         if (cantiere) {
             setSelectedCantiereName(cantiere.nome);
         }
     };
 
     const handlePhotoAndSave = async () => {
         if (!selectedCantiere) {
             setStatusMessage("Per favore, seleziona un cantiere prima di procedere.");
             return;
         }
         if (!user || !user.uid) {
             setStatusMessage("Utente non autenticato. Riprova il login.");
             return;
         }
 
         setIsPreparing(true);
         setStatusMessage("Preparazione report...");
 
         try {
             // Step 1: Acquisisci posizione GPS
             const location = await getGpsLocation();
             setStatusMessage("Posizione GPS acquisita. Apri la fotocamera.");
 
             // Step 2: Acquisisci foto
             const file = await openFilePicker('image/*');
             setStatusMessage("Foto acquisita. Salvataggio in corso...");
 
             // Step 3: Caricamento foto su Storage
             const storage = getStorage();
             const storageRef = ref(storage, `reportsTecnico/${user.uid}/${selectedCantiere}/foto_${Date.now()}.jpg`);
             await uploadBytes(storageRef, file);
             const photoUrl = await getDownloadURL(storageRef);
 
             // Step 4: Salvataggio report su Firestore (SENZA NOTA INIZIALE)
             const reportsRef = collection(db, "reportsTecnico");
             const tecnicoName = user.userData?.nome && user.userData?.cognome
                 ? `${user.userData.nome} ${user.userData.cognome}`
                 : user.email || 'Utente Sconosciuto';
 
             const reportData = {
                 userId: user.uid,
                 companyID: userAziendaId,
                 cantiereId: selectedCantiere,
                 cantiereName: selectedCantiereName,
                 tecnicoName: tecnicoName,
                 data: serverTimestamp(),
                 photoUrl: photoUrl,
                 location: location,
                 note: '', // Nota inizialmente vuota
             };
 
             const docRef = await addDoc(reportsRef, reportData);
             setSavedReportId(docRef.id);
             setStatusMessage("Report fotografico salvato con successo! Puoi aggiungere una nota.");
 
             // Step 5: Apri il modal per la nota (opzionale)
             setIsNoteModalOpen(true);
 
         } catch (error) {
             console.error("Errore nella preparazione o nel salvataggio del report:", error);
             setStatusMessage(`Errore: ${error.message}`);
         } finally {
             setIsPreparing(false);
         }
     };
 
     const saveNoteToReport = async (note) => {
         if (!savedReportId) {
             setStatusMessage("ID del report non trovato. Impossibile salvare la nota.");
             return;
         }
         setIsSaving(true);
         setStatusMessage("Salvataggio della nota...");
         try {
             const reportRef = doc(db, 'reportsTecnico', savedReportId);
             await updateDoc(reportRef, { note: note });
             setStatusMessage("Nota salvata con successo!");
         } catch (error) {
             console.error("Errore nel salvataggio della nota:", error);
             setStatusMessage(`Errore nel salvataggio della nota: ${error.message}`);
         } finally {
             setIsSaving(false);
             setIsNoteModalOpen(false);
             setSavedReportId(null);
         }
     };
 
     return (
         <div className="p-6">
             <button
                 onClick={onBack}
                 className="mb-4 bg-gray-500 hover:bg-gray-600 text-white font-bold py-2 px-4 rounded-full"
             >
                 Torna Indietro
             </button>
             <h2 className="text-2xl font-bold mb-4">Nuovo Rapporto Tecnico</h2>
             <p className="text-gray-600 mb-6">Scatta una foto e aggiungi una nota (opzionale).</p>
 
             <div className="mb-4">
                 <label htmlFor="cantiere-select" className="block text-sm font-medium text-gray-700">
                     Seleziona Cantiere:
                 </label>
                 <select
                     id="cantiere-select"
                     className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm rounded-md"
                     value={selectedCantiere}
                     onChange={handleCantiereChange}
                     disabled={isPreparing || isSaving}
                 >
                     {cantieri.map(cantiere => (
                         <option key={cantiere.id} value={cantiere.id}>{cantiere.nome}</option>
                     ))}
                 </select>
             </div>
             
             <div className="flex justify-center my-8">
                 <button
                     onClick={handlePhotoAndSave}
                     className="flex items-center space-x-2 bg-purple-600 hover:bg-purple-700 text-white font-bold py-4 px-8 rounded-full shadow-lg transition-transform transform hover:scale-105"
                     disabled={isPreparing || isSaving}
                 >
                     <CameraIcon className="h-6 w-6" />
                     <span>
                         {isPreparing ? 'Preparazione...' : 'Scatta Foto & Salva Report'}
                     </span>
                 </button>
             </div>
             
             {statusMessage && (
                 <div className="mt-4 p-4 text-center text-sm font-medium text-gray-700 bg-gray-100 rounded-lg">
                     {statusMessage}
                 </div>
             )}
             
             <NoteModal
                 isOpen={isNoteModalOpen}
                 onClose={() => {
                     setIsNoteModalOpen(false);
                     setSavedReportId(null);
                     setIsSaving(false);
                     setStatusMessage('');
                 }}
                 onSave={saveNoteToReport}
                 isSaving={isSaving}
             />
         </div>
     );
 };
 
 export default ReportTecnicoScreen;