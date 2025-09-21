import React, { useState, useEffect } from 'react';
import { collection, onSnapshot, addDoc, serverTimestamp, getDocs, query, where, doc, getDoc } from 'firebase/firestore';
import { useFirebaseData } from '../FirebaseContext';

const FormRenderer = ({ user, companyID, selectedCantiereId, selectedPrepostoId }) => {
    const [templates, setTemplates] = useState([]);
    const [selectedTemplate, setSelectedTemplate] = useState(null);
    const [formData, setFormData] = useState({});
    const [isLoadingTemplates, setIsLoadingTemplates] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [message, setMessage] = useState('');

    const { db } = useFirebaseData();

    useEffect(() => {
        if (!db) return;
        const templatesRef = collection(db, 'forms');
        const unsubscribe = onSnapshot(templatesRef, (snapshot) => {
            const loadedTemplates = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            setTemplates(loadedTemplates);
            setIsLoadingTemplates(false);
        }, (error) => {
            console.error("Errore nel recupero dei modelli:", error);
            setMessage("Errore nel caricamento dei modelli.");
            setIsLoadingTemplates(false);
        });
        return () => unsubscribe();
    }, [db]);

    useEffect(() => {
        if (!selectedTemplate || !db || !selectedPrepostoId) {
            setFormData({});
            return;
        }

        const fetchInitialData = async () => {
            console.log("DEBUG: Avvio fetchInitialData per il template:", selectedTemplate.id);
            const initialData = {};
            const fields = Object.values(selectedTemplate.formStructure || {});

            for (const field of fields) {
                if (field.type === 'chained-query') {
                    const path = field.path;
                    let lastValue = selectedPrepostoId;
                    try {
                        for (let i = 0; i < path.length; i++) {
                            const step = path[i];
                            const sourceCollection = step.collection;
                            const sourceField = step.field;
                            const targetField = step.targetField;
                            
                            const q = query(collection(db, sourceCollection), where(sourceField, '==', lastValue));
                            const querySnapshot = await getDocs(q);

                            if (!querySnapshot.empty) {
                                const docSnap = querySnapshot.docs[0];
                                const nextValue = docSnap.data()[targetField];

                                if (i === path.length - 1) {
                                    initialData[field.label] = nextValue;
                                } else {
                                    lastValue = nextValue;
                                }
                            } else {
                                initialData[field.label] = '';
                                break;
                            }
                        }
                    } catch (error) {
                        console.error("Errore nella chained-query:", error);
                        initialData[field.label] = '';
                    }
                } else if (field.type === 'date') {
                    const today = new Date().toISOString().split('T')[0];
                    initialData[field.label] = today;
                } else {
                    if (field.label) {
                       initialData[field.label] = '';
                    }
                }
            }
            console.log("DEBUG: Dati iniziali pre-popolati:", initialData);
            setFormData(initialData);
        };

        fetchInitialData();
    }, [selectedTemplate, db, selectedPrepostoId]);

    const handleSelectTemplate = (template) => {
        setSelectedTemplate(template);
    };

    const handleInputChange = (question, value) => {
        setFormData(prevData => ({
            ...prevData,
            [question]: value
        }));
    };

    const handleSaveForm = async () => {
        setIsSaving(true);
        setMessage('');
        try {
            const reportData = {
                cantiereId: selectedCantiereId,
                companyID: companyID,
                tecnicoUid: user.uid,
                tecnicoEmail: user.email,
                templateId: selectedTemplate?.id,
                templateName: selectedTemplate?.formStructure['static-text-1758098364513']?.content || 'Senza Titolo',
                timestamp: serverTimestamp(),
                formData: formData,
            };
            
            const docRef = await addDoc(collection(db, 'reportsTecnico'), reportData);

            setMessage('Rapportino salvato con successo!');
            setFormData({});
            setSelectedTemplate(null);
        } catch (error) {
            console.error("Errore nel salvataggio del rapportino:", error);
            setMessage("Errore nel salvataggio del rapportino.");
        } finally {
            setIsSaving(false);
        }
    };
    
    if (isLoadingTemplates) {
        return <p>Caricamento modelli...</p>;
    }
    
    const fields = Object.values(selectedTemplate?.formStructure || {});

    // NUOVO APPROCCIO
    // 1. Identifica i campi che non devono essere visualizzati (come i static-text di etichetta)
    const ignoredLabels = new Set([
        'data odierna', 
        'nome', 
        'indirizzo', 
        'numero di telefono'
    ]);

    // 2. Filtra i campi da renderizzare
    const filteredFields = fields.filter(field => {
        if (field.type === 'static-text' && ignoredLabels.has(field.content.toLowerCase())) {
            return false;
        }
        return true;
    });

    const formTitleField = fields.find(f => f.type === 'static-text' && f.content === 'SOPRALLUOGO');
    const dataClienteField = fields.find(f => f.type === 'static-text' && f.content === 'Dati Cliente');

    const renderField = (field) => {
        const formDataKey = field.label;
        const isReadOnly = field.type === 'chained-query' || field.type === 'date';

        switch (field.type) {
            case 'static-text':
                if (field.content === 'SOPRALLUOGO' || field.content === 'Dati Cliente') {
                    return null;
                }
                return (
                    <div key={field.id} className="w-full mt-4">
                        <p className="font-bold text-gray-800 text-lg">{field.content}</p>
                    </div>
                );
            case 'options':
                return (
                    <div key={field.id} className="flex items-center gap-2 mb-4">
                        <label className="text-sm font-medium text-gray-700 flex-none w-1/3">
                            {field.label}
                        </label>
                        <div className="w-2/3 flex gap-4">
                            {field.options.map(option => (
                                <label key={option} className="flex items-center space-x-2">
                                    <input
                                        type="radio"
                                        name={formDataKey}
                                        value={option}
                                        checked={formData[formDataKey] === option}
                                        onChange={(e) => handleInputChange(formDataKey, e.target.value)}
                                        className="form-radio text-blue-600"
                                    />
                                    <span className="text-sm text-gray-700">{option.toUpperCase()}</span>
                                </label>
                            ))}
                        </div>
                    </div>
                );
            case 'text':
            case 'number':
            case 'chained-query':
            case 'date':
                return (
                    <div key={field.id} className="flex items-center gap-2 mb-4">
                        <label className="text-sm font-medium text-gray-700 flex-none w-1/3">
                            {field.label}
                        </label>
                        <input
                            type={field.type === 'number' ? 'number' : 'text'}
                            readOnly={isReadOnly}
                            value={formData[formDataKey] || ''}
                            onChange={(e) => handleInputChange(formDataKey, e.target.value)}
                            className={`w-2/3 border border-gray-300 rounded-md shadow-sm text-sm p-2 ${isReadOnly ? 'bg-gray-100' : ''}`}
                        />
                    </div>
                );
            default:
                return null;
        }
    };
    
    return (
        <div className="p-6">
            {!selectedTemplate ? (
                <div>
                    <h3 className="text-xl font-bold mb-4">Seleziona un modello di rapporto</h3>
                    <ul className="space-y-4">
                        {templates.map(template => (
                            <li
                                key={template.id}
                                className="p-4 border border-gray-200 rounded-lg cursor-pointer hover:bg-gray-100 transition-colors"
                                onClick={() => handleSelectTemplate(template)}
                            >
                                <h4 className="text-lg font-semibold">{template.formStructure?.['static-text-1758098364513']?.content || 'Modello senza nome'}</h4>
                            </li>
                        ))}
                    </ul>
                </div>
            ) : (
                <div className="relative p-4 border border-gray-300 rounded-lg shadow-inner bg-white">
                    <h3 className="text-xl font-bold mb-4 text-center">{formTitleField?.content || 'Senza Titolo'}</h3>
                    <h4 className="text-lg font-bold text-gray-800 mb-4">{dataClienteField?.content}</h4>
                    
                    {filteredFields.sort((a, b) => a.y - b.y || a.x - b.x).map(field => renderField(field))}

                    <div className="mt-6 flex justify-center">
                        <button
                            onClick={handleSaveForm}
                            disabled={isSaving || !selectedTemplate}
                            className="w-full max-w-sm py-3 px-6 rounded-lg text-white font-semibold transition-colors duration-200 flex justify-center items-center gap-2 bg-blue-600 hover:bg-blue-700"
                        >
                            {isSaving ? 'Salvataggio in corso...' : 'Salva Rapportino'}
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
};

export default FormRenderer;