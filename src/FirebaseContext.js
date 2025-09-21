// src/FirebaseContext.js
import React, { createContext, useContext, useState, useEffect } from 'react';
import { collection, onSnapshot } from 'firebase/firestore';
import { auth, db } from './firebaseConfig';

const FirebaseContext = createContext(null);

export const useFirebaseData = () => useContext(FirebaseContext);

export const FirebaseProvider = ({ children }) => {
    const [reports, setReports] = useState([]);
    const [companies, setCompanies] = useState([]);
    const [users, setUsers] = useState([]); // Usa 'users' come nome dello stato
    const [cantieri, setCantieri] = useState([]); // Usa 'cantieri' come nome dello stato
    const [loadingData, setLoadingData] = useState(true);

    useEffect(() => {
        const setupListeners = () => {
            const unsubscribers = [];
            let loadedFlags = { reports: false, companies: false, users: false, cantieri: false };
            const totalCollections = 4;

            const updateLoadingState = () => {
                const allLoaded = Object.values(loadedFlags).every(flag => flag === true);
                if (allLoaded) {
                    setTimeout(() => {
                        setLoadingData(false);
                        console.log("DEBUG FIREBASECONTEXT: Caricamento dati completo.");
                    }, 500);
                }
            };
            
            const unsubscribeReports = onSnapshot(collection(db, 'reports'), (snapshot) => {
                const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
                setReports(data);
                loadedFlags.reports = true;
                console.log(`DEBUG FIREBASECONTEXT: Trovati ${data.length} reports.`);
                updateLoadingState();
            });
            unsubscribers.push(unsubscribeReports);

            const unsubscribeCompanies = onSnapshot(collection(db, 'companies'), (snapshot) => {
                const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
                setCompanies(data);
                loadedFlags.companies = true;
                console.log(`DEBUG FIREBASECONTEXT: Trovate ${data.length} companies.`);
                updateLoadingState();
            });
            unsubscribers.push(unsubscribeCompanies);

            const unsubscribeUsers = onSnapshot(collection(db, 'users'), (snapshot) => {
                const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
                setUsers(data); // Imposta i dati nella variabile 'users'
                loadedFlags.users = true;
                console.log(`DEBUG FIREBASECONTEXT: Trovati ${data.length} membri in users.`);
                updateLoadingState();
            });
            unsubscribers.push(unsubscribeUsers);

            const unsubscribeCantieri = onSnapshot(collection(db, 'cantieri'), (snapshot) => {
                const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
                setCantieri(data); // Imposta i dati nella variabile 'cantieri'
                loadedFlags.cantieri = true;
                console.log(`DEBUG FIREBASECONTEXT: Trovati ${data.length} cantieri.`);
                updateLoadingState();
            });
            unsubscribers.push(unsubscribeCantieri);

            return () => {
                unsubscribers.forEach(unsubscribe => unsubscribe());
            };
        };
        
        setupListeners();
    }, []);

    const value = {
        auth,
        db,
        reports,
        companies,
        users, // Ora fornisce i dati con il nome 'users'
        cantieri, // E i dati con il nome 'cantieri'
        loadingData,
    };

    return (
        <FirebaseContext.Provider value={value}>
            {children}
        </FirebaseContext.Provider>
    );
};