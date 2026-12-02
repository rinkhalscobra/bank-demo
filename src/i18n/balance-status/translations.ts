import { registerTranslations } from '../../contexts/LanguageContext';
import { lt } from './lt';

registerTranslations({
  lt,
  en: {
    'balanceStatus.badge.available': 'Available',
    'balanceStatus.badge.pending': 'Pending',
    'balanceStatus.badge.frozen': 'Frozen',

    'balanceStatus.hidden.available.label': 'Available',
    'balanceStatus.hidden.available.description': 'This balance is available for transfers and exchanges.',
    'balanceStatus.hidden.pending.label': 'Pending balance',
    'balanceStatus.hidden.pending.description': 'This balance remains visible but cannot be used while the review is in progress.',
    'balanceStatus.hidden.frozen.label': 'Frozen balance',
    'balanceStatus.hidden.frozen.description': 'This balance remains visible but cannot be used until access is restored.',

    'balanceStatus.card.pending.eyebrow': 'Pending',
    'balanceStatus.card.pending.title': 'Pending balance',
    'balanceStatus.card.frozen.eyebrow': 'Frozen',
    'balanceStatus.card.frozen.title': 'Frozen balance',

    'balanceStatus.restrictions.overview.one': '{count} restricted balance hidden from charts and totals until marked available.',
    'balanceStatus.restrictions.overview.many': '{count} restricted balances hidden from charts and totals until marked available.',
    'balanceStatus.restrictions.analytics.one': '{count} restricted balance hidden from analytics until marked available.',
    'balanceStatus.restrictions.analytics.many': '{count} restricted balances hidden from analytics until marked available.',
    'balanceStatus.restrictions.needTwoFiat': 'You need at least two available fiat balances to exchange funds.',
    'balanceStatus.reference.title': 'Pending and frozen balances',
    'balanceStatus.reference.description': 'Visible for reference and excluded from actions until marked available.',
  },

  fr: {
    'balanceStatus.badge.available': 'Disponible',
    'balanceStatus.badge.pending': 'En attente',
    'balanceStatus.badge.frozen': 'Bloque',

    'balanceStatus.hidden.available.label': 'Disponible',
    'balanceStatus.hidden.available.description': 'Ce solde est disponible pour les virements et les echanges.',
    'balanceStatus.hidden.pending.label': 'Solde en attente',
    'balanceStatus.hidden.pending.description': 'Ce solde reste visible mais ne peut pas etre utilise pendant la verification.',
    'balanceStatus.hidden.frozen.label': 'Solde bloque',
    'balanceStatus.hidden.frozen.description': "Ce solde reste visible mais ne peut pas etre utilise avant le retablissement de l'acces.",

    'balanceStatus.card.pending.eyebrow': 'En attente',
    'balanceStatus.card.pending.title': 'Solde en attente',
    'balanceStatus.card.frozen.eyebrow': 'Bloque',
    'balanceStatus.card.frozen.title': 'Solde bloque',

    'balanceStatus.restrictions.overview.one': '{count} solde restreint est masque des graphiques et totaux jusqu a sa mise a disposition.',
    'balanceStatus.restrictions.overview.many': '{count} soldes restreints sont masques des graphiques et totaux jusqu a leur mise a disposition.',
    'balanceStatus.restrictions.analytics.one': '{count} solde restreint est masque des analyses jusqu a sa mise a disposition.',
    'balanceStatus.restrictions.analytics.many': '{count} soldes restreints sont masques des analyses jusqu a leur mise a disposition.',
    'balanceStatus.restrictions.needTwoFiat': 'Vous avez besoin de deux soldes fiat disponibles au minimum pour effectuer un change.',
  },

  de: {
    'balanceStatus.badge.available': 'Verfugbar',
    'balanceStatus.badge.pending': 'Ausstehend',
    'balanceStatus.badge.frozen': 'Gesperrt',

    'balanceStatus.hidden.available.label': 'Verfugbar',
    'balanceStatus.hidden.available.description': 'Dieses Guthaben kann fur Uberweisungen und Wechsel genutzt werden.',
    'balanceStatus.hidden.pending.label': 'Ausstehendes Guthaben',
    'balanceStatus.hidden.pending.description': 'Dieses Guthaben bleibt sichtbar, kann aber wahrend der Prufung nicht verwendet werden.',
    'balanceStatus.hidden.frozen.label': 'Gesperrtes Guthaben',
    'balanceStatus.hidden.frozen.description': 'Dieses Guthaben bleibt sichtbar, kann aber erst nach Wiederherstellung des Zugriffs verwendet werden.',

    'balanceStatus.card.pending.eyebrow': 'Ausstehend',
    'balanceStatus.card.pending.title': 'Ausstehendes Guthaben',
    'balanceStatus.card.frozen.eyebrow': 'Gesperrt',
    'balanceStatus.card.frozen.title': 'Gesperrtes Guthaben',

    'balanceStatus.restrictions.overview.one': '{count} eingeschranktes Guthaben wird in Diagrammen und Summen ausgeblendet, bis es verfugbar ist.',
    'balanceStatus.restrictions.overview.many': '{count} eingeschrankte Guthaben werden in Diagrammen und Summen ausgeblendet, bis sie verfugbar sind.',
    'balanceStatus.restrictions.analytics.one': '{count} eingeschranktes Guthaben wird in den Analysen ausgeblendet, bis es verfugbar ist.',
    'balanceStatus.restrictions.analytics.many': '{count} eingeschrankte Guthaben werden in den Analysen ausgeblendet, bis sie verfugbar sind.',
    'balanceStatus.restrictions.needTwoFiat': 'Sie benotigen mindestens zwei verfugbare Fiat-Guthaben, um Geld zu wechseln.',
  },

  es: {
    'balanceStatus.badge.available': 'Disponible',
    'balanceStatus.badge.pending': 'Pendiente',
    'balanceStatus.badge.frozen': 'Bloqueado',

    'balanceStatus.hidden.available.label': 'Disponible',
    'balanceStatus.hidden.available.description': 'Este saldo esta disponible para transferencias e intercambios.',
    'balanceStatus.hidden.pending.label': 'Saldo pendiente',
    'balanceStatus.hidden.pending.description': 'Este saldo permanece visible, pero no puede utilizarse durante la revision.',
    'balanceStatus.hidden.frozen.label': 'Saldo bloqueado',
    'balanceStatus.hidden.frozen.description': 'Este saldo permanece visible, pero no puede utilizarse hasta que se restablezca el acceso.',

    'balanceStatus.card.pending.eyebrow': 'Pendiente',
    'balanceStatus.card.pending.title': 'Saldo pendiente',
    'balanceStatus.card.frozen.eyebrow': 'Bloqueado',
    'balanceStatus.card.frozen.title': 'Saldo bloqueado',

    'balanceStatus.restrictions.overview.one': '{count} saldo restringido esta oculto de los graficos y totales hasta que quede disponible.',
    'balanceStatus.restrictions.overview.many': '{count} saldos restringidos estan ocultos de los graficos y totales hasta que queden disponibles.',
    'balanceStatus.restrictions.analytics.one': '{count} saldo restringido esta oculto del panel analitico hasta que quede disponible.',
    'balanceStatus.restrictions.analytics.many': '{count} saldos restringidos estan ocultos del panel analitico hasta que queden disponibles.',
    'balanceStatus.restrictions.needTwoFiat': 'Necesitas al menos dos saldos fiat disponibles para cambiar fondos.',
  },

  it: {
    'balanceStatus.badge.available': 'Disponibile',
    'balanceStatus.badge.pending': 'In attesa',
    'balanceStatus.badge.frozen': 'Bloccato',

    'balanceStatus.hidden.available.label': 'Disponibile',
    'balanceStatus.hidden.available.description': 'Questo saldo e disponibile per trasferimenti e cambi.',
    'balanceStatus.hidden.pending.label': 'Saldo in attesa',
    'balanceStatus.hidden.pending.description': 'Questo saldo resta visibile, ma non puo essere utilizzato durante la verifica.',
    'balanceStatus.hidden.frozen.label': 'Saldo bloccato',
    'balanceStatus.hidden.frozen.description': "Questo saldo resta visibile, ma non puo essere utilizzato finche l'accesso non viene ripristinato.",

    'balanceStatus.card.pending.eyebrow': 'In attesa',
    'balanceStatus.card.pending.title': 'Saldo in attesa',
    'balanceStatus.card.frozen.eyebrow': 'Bloccato',
    'balanceStatus.card.frozen.title': 'Saldo bloccato',

    'balanceStatus.restrictions.overview.one': '{count} saldo con restrizioni e nascosto da grafici e totali finche non diventa disponibile.',
    'balanceStatus.restrictions.overview.many': '{count} saldi con restrizioni sono nascosti da grafici e totali finche non diventano disponibili.',
    'balanceStatus.restrictions.analytics.one': '{count} saldo con restrizioni e nascosto dalle analisi finche non diventa disponibile.',
    'balanceStatus.restrictions.analytics.many': '{count} saldi con restrizioni sono nascosti dalle analisi finche non diventano disponibili.',
    'balanceStatus.restrictions.needTwoFiat': 'Ti servono almeno due saldi fiat disponibili per effettuare un cambio.',
  },

  el: {
    'balanceStatus.badge.available': 'Διαθεσιμο',
    'balanceStatus.badge.pending': 'Σε αναμονη',
    'balanceStatus.badge.frozen': 'Δεσμευμενο',

    'balanceStatus.hidden.available.label': 'Διαθεσιμο',
    'balanceStatus.hidden.available.description': 'Αυτο το υπολοιπο ειναι διαθεσιμο για μεταφορες και ανταλλαγες.',
    'balanceStatus.hidden.pending.label': 'Υπολοιπο σε αναμονη',
    'balanceStatus.hidden.pending.description': 'Αυτο το υπολοιπο παραμενει ορατο, αλλα δεν μπορει να χρησιμοποιηθει οσο διαρκει ο ελεγχος.',
    'balanceStatus.hidden.frozen.label': 'Δεσμευμενο υπολοιπο',
    'balanceStatus.hidden.frozen.description': 'Αυτο το υπολοιπο παραμενει ορατο, αλλα δεν μπορει να χρησιμοποιηθει μεχρι να αποκατασταθει η προσβαση.',

    'balanceStatus.card.pending.eyebrow': 'Σε αναμονη',
    'balanceStatus.card.pending.title': 'Υπολοιπο σε αναμονη',
    'balanceStatus.card.frozen.eyebrow': 'Δεσμευμενο',
    'balanceStatus.card.frozen.title': 'Δεσμευμενο υπολοιπο',

    'balanceStatus.restrictions.overview.one': '{count} περιορισμενο υπολοιπο κρυβεται απο τα γραφηματα και τα συνολα μεχρι να γινει διαθεσιμο.',
    'balanceStatus.restrictions.overview.many': '{count} περιορισμενα υπολοιπα κρυβονται απο τα γραφηματα και τα συνολα μεχρι να γινουν διαθεσιμα.',
    'balanceStatus.restrictions.analytics.one': '{count} περιορισμενο υπολοιπο κρυβεται απο τα analytics μεχρι να γινει διαθεσιμο.',
    'balanceStatus.restrictions.analytics.many': '{count} περιορισμενα υπολοιπα κρυβονται απο τα analytics μεχρι να γινουν διαθεσιμα.',
    'balanceStatus.restrictions.needTwoFiat': 'Χρειαζεσαι τουλαχιστον δυο διαθεσιμα fiat υπολοιπα για ανταλλαγη χρηματων.',
  },

  pl: {
    'balanceStatus.badge.available': 'Dostępne',
    'balanceStatus.badge.pending': 'Oczekujące',
    'balanceStatus.badge.frozen': 'Zablokowane',

    'balanceStatus.hidden.available.label': 'Dostępne',
    'balanceStatus.hidden.available.description': 'To saldo jest dostępne do przelewów i wymiany walut.',
    'balanceStatus.hidden.pending.label': 'Saldo oczekujące',
    'balanceStatus.hidden.pending.description': 'Saldo pozostaje widoczne, ale nie można go użyć podczas trwającej weryfikacji.',
    'balanceStatus.hidden.frozen.label': 'Saldo zablokowane',
    'balanceStatus.hidden.frozen.description': 'Saldo pozostaje widoczne, ale nie można go użyć do czasu przywrócenia dostępu.',

    'balanceStatus.card.pending.eyebrow': 'Oczekujące',
    'balanceStatus.card.pending.title': 'Saldo oczekujące',
    'balanceStatus.card.frozen.eyebrow': 'Zablokowane',
    'balanceStatus.card.frozen.title': 'Saldo zablokowane',

    'balanceStatus.restrictions.overview.one': '{count} saldo z ograniczeniami nie jest uwzględniane na wykresach ani w sumach do czasu oznaczenia go jako dostępne.',
    'balanceStatus.restrictions.overview.many': '{count} salda z ograniczeniami nie są uwzględniane na wykresach ani w sumach do czasu oznaczenia ich jako dostępne.',
    'balanceStatus.restrictions.analytics.one': '{count} saldo z ograniczeniami nie jest uwzględniane w analizach do czasu oznaczenia go jako dostępne.',
    'balanceStatus.restrictions.analytics.many': '{count} salda z ograniczeniami nie są uwzględniane w analizach do czasu oznaczenia ich jako dostępne.',
    'balanceStatus.restrictions.needTwoFiat': 'Do wymiany środków potrzebujesz co najmniej dwóch dostępnych sald w walutach tradycyjnych.',
    'balanceStatus.reference.title': 'Oczekujące i zablokowane salda',
    'balanceStatus.reference.description': 'Są widoczne informacyjnie i wyłączone z operacji do czasu oznaczenia ich jako dostępne.',
  },
});
