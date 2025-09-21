// src/components/Calendar.js
import React, { useState, useEffect } from 'react';
import { collection, query, where, getDocs } from 'firebase/firestore';
import Day from './Day';

const Calendar = ({ db, user, cantieri }) => {
    const [currentMonth, setCurrentMonth] = useState(new Date());
    const [events, setEvents] = useState([]);

    useEffect(() => {
        const fetchEvents = async () => {
            // Logica per caricare gli eventi dal database
            // Esempio: Carica tutti gli eventi per il mese corrente
            const startOfMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1);
            const endOfMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 0);

            const eventsRef = collection(db, 'calendarEvents');
            const q = query(
                eventsRef,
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
        };

        fetchEvents();
    }, [db, currentMonth]);

    // Funzioni per navigare tra i mesi
    const nextMonth = () => {
        setCurrentMonth(prevMonth => new Date(prevMonth.getFullYear(), prevMonth.getMonth() + 1, 1));
    };

    const prevMonth = () => {
        setCurrentMonth(prevMonth => new Date(prevMonth.getFullYear(), prevMonth.getMonth() - 1, 1));
    };

    // Logica per generare le celle del calendario
    const renderDays = () => {
        const startDate = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1);
        const endDate = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 0);
        const dayCells = [];
        
        let day = new Date(startDate);
        while (day <= endDate) {
            dayCells.push(
                <Day 
                    key={day.toISOString()} 
                    date={day} 
                    events={events.filter(e => e.start.toDateString() === day.toDateString())}
                />
            );
            day.setDate(day.getDate() + 1);
        }
        return dayCells;
    };

    return (
        <div>
            <h2>{currentMonth.toLocaleString('default', { month: 'long', year: 'numeric' })}</h2>
            <button onClick={prevMonth}>Mese Precedente</button>
            <button onClick={nextMonth}>Mese Successivo</button>
            <div className="calendar-grid">
                {renderDays()}
            </div>
        </div>
    );
};

export default Calendar;