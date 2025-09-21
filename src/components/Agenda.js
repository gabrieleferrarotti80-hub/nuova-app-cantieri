import React, { useState, useEffect } from 'react';
import { collection, query, where, getDocs } from 'firebase/firestore';
import EventModal from './EventModal'; // Importiamo il nuovo componente

const Agenda = ({ db, user, cantieri }) => {
    const [currentMonth, setCurrentMonth] = useState(new Date());
    const [events, setEvents] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [showModal, setShowModal] = useState(false); // Nuovo stato per il modal
    const [selectedDate, setSelectedDate] = useState(null); // Nuovo stato per la data selezionata

    const fetchEvents = async () => {
        setLoading(true);
        setError(null);
        
        try {
            const startOfMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1);
            const endOfMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 0, 23, 59, 59);

            const eventsRef = collection(db, 'calendarEvents');
            const q = query(
                eventsRef,
                where('tecnicoId', '==', user.uid),
                where('start', '>=', startOfMonth),
                where('start', '<=', endOfMonth)
            );

            const querySnapshot = await getDocs(q);
            const loadedEvents = querySnapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data(),
                start: doc.data().start.toDate(),
                end: doc.data().end.toDate(),
            }));
            setEvents(loadedEvents);
        } catch (err) {
            console.error("Errore nel caricamento degli eventi:", err);
            setError("Impossibile caricare gli eventi. Riprova più tardi.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchEvents();
    }, [db, user.uid, currentMonth]);

    const nextMonth = () => {
        setCurrentMonth(prevMonth => new Date(prevMonth.getFullYear(), prevMonth.getMonth() + 1, 1));
    };

    const prevMonth = () => {
        setCurrentMonth(prevMonth => new Date(prevMonth.getFullYear(), prevMonth.getMonth() - 1, 1));
    };

    // Funzione per aprire il modal
    const handleDayClick = (day) => {
        setSelectedDate(day);
        setShowModal(true);
    };

    // Funzione per chiudere il modal e aggiornare gli eventi
    const handleModalClose = () => {
        setShowModal(false);
        setSelectedDate(null);
        fetchEvents(); // Ricarica gli eventi per mostrare il nuovo evento
    };

    const getDaysInMonth = (date) => {
        const year = date.getFullYear();
        const month = date.getMonth();
        const daysInMonth = new Date(year, month + 1, 0).getDate();
        const firstDay = new Date(year, month, 1).getDay(); // 0 = Domenica, 1 = Lunedì, ecc.
        const days = [];
        
        // Aggiungi celle vuote per i giorni del mese precedente
        for (let i = 0; i < (firstDay === 0 ? 6 : firstDay - 1); i++) {
            days.push(null);
        }

        // Aggiungi i giorni del mese
        for (let i = 1; i <= daysInMonth; i++) {
            const dayDate = new Date(year, month, i);
            days.push(dayDate);
        }
        return days;
    };

    const days = getDaysInMonth(currentMonth);

    return (
    <div className="p-4 sm:p-6 bg-gray-50 rounded-lg shadow-md">
        <h2 className="text-2xl sm:text-3xl font-bold text-gray-800 mb-4 text-center">La tua Agenda</h2>
        <div className="flex justify-between items-center mb-6 px-2">
            <button
                onClick={prevMonth}
                className="bg-gray-200 hover:bg-gray-300 text-gray-800 font-bold py-2 px-4 rounded-full transition-all duration-300 shadow-sm"
            >
                &lt;
            </button>
            <h3 className="text-xl sm:text-2xl font-semibold text-gray-700">
                {currentMonth.toLocaleString('it-IT', { month: 'long', year: 'numeric' })}
            </h3>
            <button
                onClick={nextMonth}
                className="bg-gray-200 hover:bg-gray-300 text-gray-800 font-bold py-2 px-4 rounded-full transition-all duration-300 shadow-sm"
            >
                &gt;
            </button>
        </div>

            {loading ? (
                <div className="text-center text-gray-500">Caricamento eventi...</div>
            ) : error ? (
                <div className="text-center text-red-500">{error}</div>
            ) : (
               <div className="grid grid-cols-7 gap-1 text-center font-medium text-sm">
    {['Lunedì', 'Martedì', 'Mercoledì', 'Giovedì', 'Venerdì', 'Sabato', 'Domenica'].map(day => (
        <div key={day} className="text-gray-600 font-semibold py-2 bg-gray-100 rounded-t-md">
            {day}
        </div>
    ))}
    {days.map((day, index) => (
        <div 
            key={index}
            onClick={() => day && handleDayClick(day)}
            className={`border border-gray-200 p-2 h-28 flex flex-col justify-start items-center cursor-pointer transition-colors duration-200 
                ${day ? 'bg-white hover:bg-indigo-50' : 'bg-gray-50'}`}
        >
            {day ? (
                <>
                    <div className="font-bold text-lg text-gray-800 mb-2">{day.getDate()}</div>
                    <div className="space-y-1 w-full overflow-y-auto">
                        {events
                            .filter(event => event.start.toDateString() === day.toDateString())
                            .map(event => (
                                <div key={event.id} className="bg-blue-500 text-white text-xs font-medium px-2 py-1 rounded-full truncate">
                                    {event.title}
                                </div>
                            ))}
                    </div>
                </>
            ) : null}
        </div>
    ))}
</div>
            )}
            
            {showModal && (
                <EventModal 
                    db={db}
                    user={user}
                    onClose={handleModalClose}
                    onSave={handleModalClose}
                    cantieri={cantieri}
                />
            )}
        </div>
    );
};

export default Agenda;