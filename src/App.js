/* eslint-disable no-undef */

import React from 'react';
import { useAuthentication } from './useAuthentication';
import './index.css';
import MainAppContent from './MainAppContent';
import LoginScreen from './components/LoginScreen';

function App() {
    const {
        currentUser,
        loadingAuth,
        handleLogout,
    } = useAuthentication();

    if (loadingAuth) {
        return (
            <div className="min-h-screen bg-gray-100 flex items-center justify-center">
                <div className="animate-spin rounded-full h-32 w-32 border-t-2 border-b-2 border-indigo-500"></div>
            </div>
        );
    }
    
    return (
        <div className="min-h-screen bg-gray-100 flex flex-col">
            {currentUser ? (
                <MainAppContent
                    currentUser={currentUser}
                    handleLogout={handleLogout}
                />
            ) : (
                <LoginScreen 
                    // Modifica la prop da `onLogin` a `onLoginSuccess`
                    onLoginSuccess={() => { /* la logica di login è gestita da firebase/auth */ }} 
                />
            )}
        </div>
    );
}

export default App;