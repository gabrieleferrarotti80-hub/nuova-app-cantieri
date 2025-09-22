// File: src/hooks/useAssegnazioniCantiere.js

import { useState, useEffect } from 'react';
import { collection, query, where, getDocs, FieldPath, documentId } from 'firebase/firestore';

export const useAssegnazioniCantiere = (db, currentUser) => {
    const [cantieri, setCantieri] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchAssegnazioni = async () => {
            if (!db || !currentUser || !currentUser.uid) {
                setLoading(false);
                return;
            }

            setLoading(true);
            console.log("UID dell'utente loggato:", currentUser.uid);

            try {
                // PRIMA FASE: Trova i cantiereId assegnati all'utente
                const assegnazioniQuery = query(
                    collection(db, "assegnazioneCantieri"),
                    where("userID", "==", currentUser.uid)
                );
                
                const assegnazioniSnapshot = await getDocs(assegnazioniQuery);
                console.log("Documenti trovati (assegnazioni):", assegnazioniSnapshot.docs.length);

                if (assegnazioniSnapshot.empty) {
                    setCantieri([]);
                    setLoading(false);
                    return;
                }

                const cantiereIds = assegnazioniSnapshot.docs.map(doc => doc.data().cantiereId);
                const uniqueCantiereIds = [...new Set(cantiereIds)];

                // SECONDA FASE: Recupera i dettagli completi dei cantieri
                // CORREZIONE: Utilizza il metodo documentId() importato per referenziare l'ID del documento
                const cantieriQuery = query(
                    collection(db, "cantieri"),
                    where(documentId(), "in", uniqueCantiereIds)
                );
                
                const cantieriSnapshot = await getDocs(cantieriQuery);
                console.log("Documenti trovati (cantieri):", cantieriSnapshot.docs.length);

                const cantieriCompleti = cantieriSnapshot.docs.map(doc => ({
                    id: doc.id,
                    nome: doc.data().nome
                }));

                setCantieri(cantieriCompleti);
                console.log("Cantieri caricati:", cantieriCompleti);

            } catch (error) {
                console.error("Errore nel recupero delle assegnazioni e dei cantieri:", error);
                setCantieri([]);
            } finally {
                setLoading(false);
            }
        };

        fetchAssegnazioni();
    }, [db, currentUser]);

    return { cantieri, loading };
};