/* eslint-disable no-undef */

import { useState, useEffect } from 'react';
import { getAuth, onAuthStateChanged, signOut } from 'firebase/auth';
import { getFirestore, doc, onSnapshot, updateDoc, getDoc } from 'firebase/firestore';
import { getMessaging, getToken } from 'firebase/messaging';
import { auth, db } from './firebaseConfig';

const messaging = getMessaging();

/**
 * Custom hook per gestire lo stato di autenticazione e i dati utente.
 * Si occupa solo dell'autenticazione e del recupero dei dati utente.
 *
 * @returns {{currentUser: object, userRole: string, loadingAuth: boolean, userAziendaId: (string|null), handleLogout: function, requestPushNotificationPermission: function}}
 */
export const useAuthentication = () => {
    // Variabili per lo stato di autenticazione e dati utente
    const [currentUser, setCurrentUser] = useState(null);
    const [userRole, setUserRole] = useState('guest');
    const [loadingAuth, setLoadingAuth] = useState(true);
    const [userAziendaId, setUserAziendaId] = useState(null);

    // Funzione per chiedere il permesso e ottenere il token FCM
    const requestPushNotificationPermission = async () => {
        console.log('DEBUG PUSH: Tentativo di richiesta del permesso per le notifiche.');
        if (!currentUser) {
            console.error('DEBUG PUSH: Errore: Utente non loggato. Impossibile chiedere il permesso per le notifiche.');
            return;
        }

        try {
            const userDocRef = doc(db, 'users', currentUser.uid);
            const userDocSnap = await getDoc(userDocRef);
            const userData = userDocSnap.data();

            if (userDocSnap.exists() && userData.fcmToken) {
                console.log('DEBUG PUSH: Token FCM già presente su Firestore:', userData.fcmToken);
                return;
            }

            const permission = await Notification.requestPermission();

            if (permission === 'granted') {
                console.log('DEBUG PUSH: Permesso per le notifiche concesso.');
                const registration = await navigator.serviceWorker.getRegistration();
                if (registration) {
                    console.log('DEBUG PUSH: Service Worker Registration trovato.');
                } else {
                    console.error('DEBUG PUSH: Nessun Service Worker Registration trovato. Le notifiche push non funzioneranno.');
                    return;
                }

                const fcmToken = await getToken(messaging, {
                    serviceWorkerRegistration: registration,
                });

                if (fcmToken) {
                    console.log('DEBUG PUSH: FCM Token ottenuto:', fcmToken);
                    await updateDoc(userDocRef, { fcmToken: fcmToken });
                    console.log('DEBUG PUSH: FCM Token salvato su Firestore per l\'utente:', currentUser.uid);
                } else {
                    console.log('DEBUG PUSH: Nessun token FCM disponibile.');
                }
            } else {
                console.log('DEBUG PUSH: Permesso per le notifiche negato.');
            }
        } catch (error) {
            console.error('DEBUG PUSH: Errore nella configurazione delle notifiche push:', error);
        }
    };

    useEffect(() => {
        const unsubscribeAuth = onAuthStateChanged(auth, async (user) => {
            if (user) {
                console.log("DEBUG: UID dell'utente autenticato:", user.uid);
                
                // Rimuoviamo la chiamata automatica alla richiesta di permessi per le notifiche.
                // Ora il permesso deve essere richiesto tramite un'azione dell'utente.
                
                const userId = user.uid;
                const userDocRef = doc(db, 'users', userId);

                const unsubscribeUserDoc = onSnapshot(userDocRef, (docSnap) => {
                    if (docSnap.exists()) {
                        const userData = docSnap.data();
                        
                        const userWithData = { 
                            ...user, 
                            ...userData,
                            nome: userData.nome || '',
                            cognome: userData.cognome || ''
                        };
                        
                        setCurrentUser(userWithData);
                        setUserRole(userData.ruolo);
                        setUserAziendaId(userData.companyID || null);

                        // ⭐ Aggiungi questo log per verificare il companyID
                console.log("DEBUG AUTH: userAziendaId impostato a:", userData.companyID); 

                    } else {
                        setCurrentUser(user);
                        setUserRole('guest');
                        setUserAziendaId(null);
                    }
                    setLoadingAuth(false);
                }, (error) => {
                    console.error("Errore nel listener del documento utente:", error);
                    setLoadingAuth(false);
                });

                return () => unsubscribeUserDoc();
            } else {
                setCurrentUser(null);
                setUserRole('guest');
                setUserAziendaId(null);
                setLoadingAuth(false);
            }
        });
        
        return () => unsubscribeAuth();
    }, []);

    const handleLogout = async () => {
        try {
            await signOut(auth);
        } catch (error) {
            console.error("Errore durante il logout:", error);
        }
    };

    return {
        currentUser,
        userRole,
        loadingAuth,
        userAziendaId,
        handleLogout,
        requestPushNotificationPermission,
    };
};
