import { useState, useEffect } from 'react';
import { collection, query, where, onSnapshot, doc } from 'firebase/firestore';
import { getAuth } from 'firebase/auth'; // Importazione corretta

/**
 * @file useCantieri.js
 * @description Hook per recuperare in tempo reale i cantieri assegnati a un utente tecnico.
 */

export const useCantieriAziendali = (db) => {
    const [cantieri, setCantieri] = useState([]);
    const [loading, setLoading] = useState(true);
    const [companyID, setCompanyID] = useState(null);
    const auth = getAuth();
    const user = auth.currentUser;

    useEffect(() => {
        if (!user || !db) {
            setLoading(false);
            return;
        }

        const userRef = doc(db, 'users', user.uid);
        const unsubscribeUser = onSnapshot(userRef, (userDoc) => {
            if (userDoc.exists()) {
                const userData = userDoc.data();
                const userCompanyID = userData.companyID;
                const userRole = userData.ruolo;

                setCompanyID(userCompanyID);
                
                if (userRole === 'tecnico' && userCompanyID) {
                    // Questa è la query corretta per la collezione 'cantieri'
                   const cantieriQuery = query(collection(db, 'cantieri'), where('companyID', '==', userCompanyID));

                    const unsubscribeCantieri = onSnapshot(cantieriQuery, (querySnapshot) => {
                        const cantieriList = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
                        
                        console.log(`DEBUG: Trovati ${cantieriList.length} cantieri in tempo reale per il tecnico.`);
                        
                        setCantieri(cantieriList);
                        setLoading(false);
                    }, (error) => {
                        console.error("Errore nel listener dei cantieri:", error);
                        setLoading(false);
                    });
                    return () => unsubscribeCantieri();
                } else {
                    setCantieri([]);
                    setLoading(false);
                }
            } else {
                setCantieri([]);
                setCompanyID(null);
                setLoading(false);
            }
        }, (error) => {
            console.error("Errore nel listener dell'utente:", error);
            setLoading(false);
        });

        return () => unsubscribeUser();
    }, [user, db]);

    return { cantieri, loading, companyID };
};