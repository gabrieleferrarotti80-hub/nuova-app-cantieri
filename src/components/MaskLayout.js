import React from 'react';

const MaskLayout = ({
    children,
    user,
    onLogout,
    title,
    subtitle
}) => {
    return (
        <div className="min-h-screen w-full flex flex-col items-center justify-center p-4 sm:p-6 lg:p-8 bg-gray-100">
            <div className="w-full h-full bg-white rounded-3xl shadow-2xl p-6 sm:p-8 lg:p-10">
                {/* Parte Alta: Area Tecnici + Utente e Logout */}
                <header className="flex justify-between items-center mb-6 border-b-2 border-gray-200 pb-4">
                    <div className="flex flex-col">
                        <h1 className="text-3xl font-bold text-gray-800">{title}</h1>
                        {subtitle && <p className="text-sm text-gray-500 mt-1">{subtitle}</p>}
                    </div>
                    {user && (
                        <div className="flex items-center">
                            <span className="text-sm font-medium text-gray-700 hidden sm:inline-block mr-2">
                                {user.displayName || user.email}
                            </span>
                            <button
                                onClick={onLogout}
                                className="bg-red-500 hover:bg-red-600 text-white font-bold py-2 px-4 rounded-full transition-colors duration-300"
                            >
                                Logout
                            </button>
                        </div>
                    )}
                </header>

                <main>
                    {children}
                </main>
            </div>
        </div>
    );
};

export default MaskLayout;