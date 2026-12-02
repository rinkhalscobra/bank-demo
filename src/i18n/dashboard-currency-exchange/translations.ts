import { registerTranslations } from '../../contexts/LanguageContext';
import { lt } from './lt';
import { pl } from './pl';

registerTranslations({
  lt,
  pl,
  en: {
    'dashboardCurrencyExchange.title': 'Currency Exchange',
    'dashboardCurrencyExchange.subtitle': "Exchange account currencies at live rates",
    'dashboardCurrencyExchange.updated': 'Updated',

    'dashboardCurrencyExchange.actions.refresh': 'Refresh',
    'dashboardCurrencyExchange.actions.processing': 'Processing...',
    'dashboardCurrencyExchange.actions.exchange': 'Exchange',
    'dashboardCurrencyExchange.actions.swap': 'Swap',
    'dashboardCurrencyExchange.actions.max': 'MAX',

    'dashboardCurrencyExchange.fields.from': 'From',
    'dashboardCurrencyExchange.fields.to': 'To',
    'dashboardCurrencyExchange.fields.amount': 'Amount',

    'dashboardCurrencyExchange.placeholders.selectCurrency': 'Select currency',
    'dashboardCurrencyExchange.placeholders.selectToken': 'Select token',
    'dashboardCurrencyExchange.placeholders.amount': '0.00',
    'dashboardCurrencyExchange.placeholders.searchCurrencies': 'Search currencies...',
    'dashboardCurrencyExchange.placeholders.searchTokens': 'Search tokens...',
    'dashboardCurrencyExchange.placeholders.noOptions': 'No options found',

    'dashboardCurrencyExchange.balance': 'Balance',
    'dashboardCurrencyExchange.insufficient': 'Insufficient',

    'dashboardCurrencyExchange.summary.youSend': 'You Send',
    'dashboardCurrencyExchange.summary.youReceive': 'You Receive',
    'dashboardCurrencyExchange.summary.rate': 'Rate',
    'dashboardCurrencyExchange.summary.price': 'Price',
    'dashboardCurrencyExchange.summary.value': 'Value',

    'dashboardCurrencyExchange.messages.exchanged': 'Exchanged',
    'dashboardCurrencyExchange.messages.swapped': 'Swapped',
    'dashboardCurrencyExchange.messages.to': 'to',
    'dashboardCurrencyExchange.messages.genericError': 'The exchange could not be completed. Please try again.',
    'dashboardCurrencyExchange.messages.quoteError': 'Unable to load a current market quote. Please try again.',
    'dashboardCurrencyExchange.messages.rateUnavailable': 'A live rate is not available for this pair.',
    'dashboardCurrencyExchange.messages.quotesUnavailable': 'Live quotes are unavailable for {assets}. Those balances remain visible in the account but are excluded from exchange controls.',
    'dashboardCurrencyExchange.messages.restrictedTitle': 'Pending and frozen balances',
    'dashboardCurrencyExchange.messages.restrictedDescription': 'Visible for reference and excluded from actions until marked available.',
    'dashboardCurrencyExchange.messages.selectCustomer': "Select a customer to exchange account currencies.",
    'dashboardCurrencyExchange.messages.ratesError': 'Live market data could not be loaded. Refresh to try again.',

    'dashboardCurrencyExchange.fiat.title': 'Fiat Exchange',
    'dashboardCurrencyExchange.fiat.liveRatesSource': 'Live rates via Frankfurter API',
    'dashboardCurrencyExchange.fiat.liveRates': 'Live Rates',

    'dashboardCurrencyExchange.currencies.usd': 'US Dollar',
    'dashboardCurrencyExchange.currencies.eur': 'Euro',
    'dashboardCurrencyExchange.currencies.cad': 'Canadian Dollar',
    'dashboardCurrencyExchange.currencies.chf': 'Swiss Franc',

    'dashboardCurrencyExchange.time.secondsAgo': 's ago',
    'dashboardCurrencyExchange.time.minutesAgo': 'm ago',
  },

  fr: {
    'dashboardCurrencyExchange.title': 'Change de devises',
    'dashboardCurrencyExchange.subtitle': "Échangez les devises de vos comptes aux taux en direct",
    'dashboardCurrencyExchange.updated': 'Mis à jour',

    'dashboardCurrencyExchange.actions.refresh': 'Actualiser',
    'dashboardCurrencyExchange.actions.processing': 'Traitement...',
    'dashboardCurrencyExchange.actions.exchange': 'Échanger',
    'dashboardCurrencyExchange.actions.swap': 'Convertir',
    'dashboardCurrencyExchange.actions.max': 'MAX',

    'dashboardCurrencyExchange.fields.from': 'De',
    'dashboardCurrencyExchange.fields.to': 'Vers',
    'dashboardCurrencyExchange.fields.amount': 'Montant',

    'dashboardCurrencyExchange.placeholders.selectCurrency': 'Sélectionner une devise',
    'dashboardCurrencyExchange.placeholders.selectToken': 'Sélectionner un token',
    'dashboardCurrencyExchange.placeholders.amount': '0.00',

    'dashboardCurrencyExchange.balance': 'Solde',
    'dashboardCurrencyExchange.insufficient': 'Insuffisant',

    'dashboardCurrencyExchange.summary.youSend': 'Vous envoyez',
    'dashboardCurrencyExchange.summary.youReceive': 'Vous recevez',
    'dashboardCurrencyExchange.summary.rate': 'Taux',
    'dashboardCurrencyExchange.summary.price': 'Prix',
    'dashboardCurrencyExchange.summary.value': 'Valeur',

    'dashboardCurrencyExchange.messages.exchanged': 'Échangé',
    'dashboardCurrencyExchange.messages.swapped': 'Converti',
    'dashboardCurrencyExchange.messages.to': 'en',

    'dashboardCurrencyExchange.fiat.title': 'Change fiat',
    'dashboardCurrencyExchange.fiat.liveRatesSource': 'Taux en direct via Frankfurter API',
    'dashboardCurrencyExchange.fiat.liveRates': 'Taux en direct',

    'dashboardCurrencyExchange.currencies.usd': 'Dollar américain',
    'dashboardCurrencyExchange.currencies.eur': 'Euro',
    'dashboardCurrencyExchange.currencies.cad': 'Dollar canadien',
    'dashboardCurrencyExchange.currencies.chf': 'Franc suisse',

    'dashboardCurrencyExchange.time.secondsAgo': 's',
    'dashboardCurrencyExchange.time.minutesAgo': ' min',
  },

  de: {
    'dashboardCurrencyExchange.title': 'Währungsumtausch',
    'dashboardCurrencyExchange.subtitle': "Kontowährungen zu aktuellen Kursen wechseln",
    'dashboardCurrencyExchange.updated': 'Aktualisiert',

    'dashboardCurrencyExchange.actions.refresh': 'Aktualisieren',
    'dashboardCurrencyExchange.actions.processing': 'Verarbeitung...',
    'dashboardCurrencyExchange.actions.exchange': 'Umtauschen',
    'dashboardCurrencyExchange.actions.swap': 'Tauschen',
    'dashboardCurrencyExchange.actions.max': 'MAX',

    'dashboardCurrencyExchange.fields.from': 'Von',
    'dashboardCurrencyExchange.fields.to': 'Nach',
    'dashboardCurrencyExchange.fields.amount': 'Betrag',

    'dashboardCurrencyExchange.placeholders.selectCurrency': 'Währung auswählen',
    'dashboardCurrencyExchange.placeholders.selectToken': 'Token auswählen',
    'dashboardCurrencyExchange.placeholders.amount': '0.00',

    'dashboardCurrencyExchange.balance': 'Kontostand',
    'dashboardCurrencyExchange.insufficient': 'Unzureichend',

    'dashboardCurrencyExchange.summary.youSend': 'Sie senden',
    'dashboardCurrencyExchange.summary.youReceive': 'Sie erhalten',
    'dashboardCurrencyExchange.summary.rate': 'Kurs',
    'dashboardCurrencyExchange.summary.price': 'Preis',
    'dashboardCurrencyExchange.summary.value': 'Wert',

    'dashboardCurrencyExchange.messages.exchanged': 'Getauscht',
    'dashboardCurrencyExchange.messages.swapped': 'Getauscht',
    'dashboardCurrencyExchange.messages.to': 'in',

    'dashboardCurrencyExchange.fiat.title': 'Fiat-Umtausch',
    'dashboardCurrencyExchange.fiat.liveRatesSource': 'Live-Kurse über Frankfurter API',
    'dashboardCurrencyExchange.fiat.liveRates': 'Live-Kurse',

    'dashboardCurrencyExchange.currencies.usd': 'US-Dollar',
    'dashboardCurrencyExchange.currencies.eur': 'Euro',
    'dashboardCurrencyExchange.currencies.cad': 'Kanadischer Dollar',
    'dashboardCurrencyExchange.currencies.chf': 'Schweizer Franken',

    'dashboardCurrencyExchange.time.secondsAgo': 's zuvor',
    'dashboardCurrencyExchange.time.minutesAgo': ' Min. zuvor',
  },

  es: {
    'dashboardCurrencyExchange.title': 'Cambio de divisas',
    'dashboardCurrencyExchange.subtitle': "Cambia las divisas de tus cuentas a tipos en tiempo real",
    'dashboardCurrencyExchange.updated': 'Actualizado',

    'dashboardCurrencyExchange.actions.refresh': 'Actualizar',
    'dashboardCurrencyExchange.actions.processing': 'Procesando...',
    'dashboardCurrencyExchange.actions.exchange': 'Cambiar',
    'dashboardCurrencyExchange.actions.swap': 'Intercambiar',
    'dashboardCurrencyExchange.actions.max': 'MAX',

    'dashboardCurrencyExchange.fields.from': 'Desde',
    'dashboardCurrencyExchange.fields.to': 'Hacia',
    'dashboardCurrencyExchange.fields.amount': 'Monto',

    'dashboardCurrencyExchange.placeholders.selectCurrency': 'Selecciona moneda',
    'dashboardCurrencyExchange.placeholders.selectToken': 'Selecciona token',
    'dashboardCurrencyExchange.placeholders.amount': '0.00',

    'dashboardCurrencyExchange.balance': 'Saldo',
    'dashboardCurrencyExchange.insufficient': 'Insuficiente',

    'dashboardCurrencyExchange.summary.youSend': 'Envías',
    'dashboardCurrencyExchange.summary.youReceive': 'Recibes',
    'dashboardCurrencyExchange.summary.rate': 'Tasa',
    'dashboardCurrencyExchange.summary.price': 'Precio',
    'dashboardCurrencyExchange.summary.value': 'Valor',

    'dashboardCurrencyExchange.messages.exchanged': 'Cambiado',
    'dashboardCurrencyExchange.messages.swapped': 'Intercambiado',
    'dashboardCurrencyExchange.messages.to': 'a',

    'dashboardCurrencyExchange.fiat.title': 'Cambio fiat',
    'dashboardCurrencyExchange.fiat.liveRatesSource': 'Tasas en vivo vía Frankfurter API',
    'dashboardCurrencyExchange.fiat.liveRates': 'Tasas en vivo',

    'dashboardCurrencyExchange.currencies.usd': 'Dólar estadounidense',
    'dashboardCurrencyExchange.currencies.eur': 'Euro',
    'dashboardCurrencyExchange.currencies.cad': 'Dólar canadiense',
    'dashboardCurrencyExchange.currencies.chf': 'Franco suizo',

    'dashboardCurrencyExchange.time.secondsAgo': 's atrás',
    'dashboardCurrencyExchange.time.minutesAgo': 'm atrás',
  },

  it: {
    'dashboardCurrencyExchange.title': 'Cambio valuta',
    'dashboardCurrencyExchange.subtitle': "Cambia le valute dei conti ai tassi in tempo reale",
    'dashboardCurrencyExchange.updated': 'Aggiornato',

    'dashboardCurrencyExchange.actions.refresh': 'Aggiorna',
    'dashboardCurrencyExchange.actions.processing': 'Elaborazione...',
    'dashboardCurrencyExchange.actions.exchange': 'Cambia',
    'dashboardCurrencyExchange.actions.swap': 'Scambia',
    'dashboardCurrencyExchange.actions.max': 'MAX',

    'dashboardCurrencyExchange.fields.from': 'Da',
    'dashboardCurrencyExchange.fields.to': 'A',
    'dashboardCurrencyExchange.fields.amount': 'Importo',

    'dashboardCurrencyExchange.placeholders.selectCurrency': 'Seleziona valuta',
    'dashboardCurrencyExchange.placeholders.selectToken': 'Seleziona token',
    'dashboardCurrencyExchange.placeholders.amount': '0.00',

    'dashboardCurrencyExchange.balance': 'Saldo',
    'dashboardCurrencyExchange.insufficient': 'Insufficiente',

    'dashboardCurrencyExchange.summary.youSend': 'Invii',
    'dashboardCurrencyExchange.summary.youReceive': 'Ricevi',
    'dashboardCurrencyExchange.summary.rate': 'Tasso',
    'dashboardCurrencyExchange.summary.price': 'Prezzo',
    'dashboardCurrencyExchange.summary.value': 'Valore',

    'dashboardCurrencyExchange.messages.exchanged': 'Convertito',
    'dashboardCurrencyExchange.messages.swapped': 'Scambiato',
    'dashboardCurrencyExchange.messages.to': 'in',

    'dashboardCurrencyExchange.fiat.title': 'Cambio fiat',
    'dashboardCurrencyExchange.fiat.liveRatesSource': 'Tassi live tramite Frankfurter API',
    'dashboardCurrencyExchange.fiat.liveRates': 'Tassi live',

    'dashboardCurrencyExchange.currencies.usd': 'Dollaro USA',
    'dashboardCurrencyExchange.currencies.eur': 'Euro',
    'dashboardCurrencyExchange.currencies.cad': 'Dollaro canadese',
    'dashboardCurrencyExchange.currencies.chf': 'Franco svizzero',

    'dashboardCurrencyExchange.time.secondsAgo': 's fa',
    'dashboardCurrencyExchange.time.minutesAgo': 'm fa',
  },

  el: {
    'dashboardCurrencyExchange.title': 'Ανταλλαγή νομισμάτων',
    'dashboardCurrencyExchange.subtitle': "Ανταλλαγή νομισμάτων λογαριασμών με τρέχουσες ισοτιμίες",
    'dashboardCurrencyExchange.updated': 'Ενημερώθηκε',

    'dashboardCurrencyExchange.actions.refresh': 'Ανανέωση',
    'dashboardCurrencyExchange.actions.processing': 'Επεξεργασία...',
    'dashboardCurrencyExchange.actions.exchange': 'Ανταλλαγή',
    'dashboardCurrencyExchange.actions.swap': 'Swap',
    'dashboardCurrencyExchange.actions.max': 'MAX',

    'dashboardCurrencyExchange.fields.from': 'Από',
    'dashboardCurrencyExchange.fields.to': 'Προς',
    'dashboardCurrencyExchange.fields.amount': 'Ποσό',

    'dashboardCurrencyExchange.placeholders.selectCurrency': 'Επιλέξτε νόμισμα',
    'dashboardCurrencyExchange.placeholders.selectToken': 'Επιλέξτε token',
    'dashboardCurrencyExchange.placeholders.amount': '0.00',

    'dashboardCurrencyExchange.balance': 'Υπόλοιπο',
    'dashboardCurrencyExchange.insufficient': 'Ανεπαρκές',

    'dashboardCurrencyExchange.summary.youSend': 'Στέλνετε',
    'dashboardCurrencyExchange.summary.youReceive': 'Λαμβάνετε',
    'dashboardCurrencyExchange.summary.rate': 'Ισοτιμία',
    'dashboardCurrencyExchange.summary.price': 'Τιμή',
    'dashboardCurrencyExchange.summary.value': 'Αξία',

    'dashboardCurrencyExchange.messages.exchanged': 'Ανταλλάχθηκαν',
    'dashboardCurrencyExchange.messages.swapped': 'Έγινε swap',
    'dashboardCurrencyExchange.messages.to': 'σε',

    'dashboardCurrencyExchange.fiat.title': 'Ανταλλαγή fiat',
    'dashboardCurrencyExchange.fiat.liveRatesSource': 'Ζωντανές ισοτιμίες μέσω Frankfurter API',
    'dashboardCurrencyExchange.fiat.liveRates': 'Ζωντανές ισοτιμίες',

    'dashboardCurrencyExchange.currencies.usd': 'Δολάριο ΗΠΑ',
    'dashboardCurrencyExchange.currencies.eur': 'Ευρώ',
    'dashboardCurrencyExchange.currencies.cad': 'Δολάριο Καναδά',
    'dashboardCurrencyExchange.currencies.chf': 'Ελβετικό φράγκο',

    'dashboardCurrencyExchange.time.secondsAgo': 'δ πριν',
    'dashboardCurrencyExchange.time.minutesAgo': 'λ πριν',
  },
});
