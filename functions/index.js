const { onDocumentCreated } = require("firebase-functions/v2/firestore");
const admin = require("firebase-admin");
const PDFDocument = require("pdfkit");
const { Storage } = require("@google-cloud/storage");

admin.initializeApp();

const storage = new Storage();
const bucket = storage.bucket("gestione-cantieri-cloud.firebasestorage.app"); // !!! RICORDA DI SOSTITUIRE QUI CON IL TUO ID BUCKET !!!

// Funzione esistente per le notifiche push
exports.onNewAssegnazioneCreated = onDocumentCreated(
  "assegnazioniMagazzino/{assegnazioneId}",
  async (event) => {
    const nuovaAssegnazione = event.data.data();
    const dipendenteId = nuovaAssegnazione.dipendenteId;

    if (!dipendenteId) {
      console.log("Nessun dipendenteId trovato, notifica non inviata.");
      return;
    }

    try {
      const userDoc = await admin.firestore().collection("users").doc(dipendenteId).get();
      const fcmToken = userDoc.data()?.fcmToken;

      if (!fcmToken) {
        console.log("Nessun token FCM trovato per l'utente:", dipendenteId);
        return;
      }

      const message = {
        notification: {
          title: "Nuova assegnazione di attrezzatura!",
          body: `Ti è stato assegnato un nuovo articolo: ${nuovaAssegnazione.articoloMarca} - ${nuovaAssegnazione.articoloModello}.`,
        },
        token: fcmToken,
      };

      await admin.messaging().send(message);
      console.log("Notifica inviata con successo.");
    } catch (error) {
      console.error("Errore durante l'invio della notifica:", error);
    }
  }
);

exports.generatePdfOnReportCreateV2 = onDocumentCreated(
    "reportsTecnico/{reportId}",
    async (event) => {
        const reportData = event.data.data();
        const reportId = event.params.reportId;

        // Recupera i dati per il nome del file dalla mappa formData
        // !!! MODIFICA QUI !!!
        const tecnicoUid = reportData.tecnicoUid;
        const companyID = reportData.companyID;
        const clientName = reportData.formData?.nome || 'Cliente';
        const date = reportData.timestamp.toDate().toISOString().split('T')[0];

        // Crea un nome di file descrittivo e completo
        const fileName = `rapportini/${companyID}_${tecnicoUid}_${clientName.replace(/\s+/g, '_')}_${date}_${reportId}.pdf`;

        // Creazione del PDF
        const doc = new PDFDocument();
        const buffers = [];
        doc.on("data", buffers.push.bind(buffers));
        doc.on("end", async () => {
            const pdfBuffer = Buffer.concat(buffers);
            
            const file = bucket.file(fileName);

            try {
                // Salvataggio del PDF su Firebase Storage
                await file.save(pdfBuffer, {
                    metadata: {
                        contentType: "application/pdf",
                    },
                });

                // Ottieni l'URL pubblico per visualizzare il PDF
                const [url] = await file.getSignedUrl({
                    action: "read",
                    expires: "03-09-2491",
                });
                
                // Aggiornamento del documento su Firestore con l'URL e il nome del PDF
                await event.data.ref.update({ pdfUrl: url, fileName: fileName });

                console.log(`PDF generato e salvato per il rapportino ${reportId}`);

            } catch (error) {
                console.error("Errore nel salvataggio del PDF:", error);
            }
        });

        // Aggiunta dei dati al PDF
        doc.fontSize(25).text(reportData.templateName || "Rapportino", { align: 'center' });
        doc.moveDown(1);
        doc.fontSize(12).text(`Data: ${reportData.timestamp.toDate().toLocaleDateString()}`);
        doc.text(`Tecnico: ${reportData.tecnicoEmail}`);
        doc.moveDown(2);

        doc.fontSize(15).text('Dati Cliente', { underline: true });
        
        // !!! MODIFICA QUI !!!
        // Itera sulla mappa formData per stampare tutti i campi
        Object.entries(reportData.formData).forEach(([label, value]) => {
            doc.text(`${label}: ${value}`);
        });

        doc.end();
    }
);