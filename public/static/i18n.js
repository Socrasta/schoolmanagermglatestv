// School Manager MG - Internationalisation FR / MG
(function() {
  'use strict';

  const translations = {
    fr: {
      // Navigation
      dashboard: 'Tableau de bord',
      students: 'Élèves',
      teachers: 'Enseignants',
      classes: 'Classes',
      timetable: 'Emploi du temps',
      attendance: 'Présences',
      grades: 'Notes & Bulletins',
      cashier: 'Caisse',
      hr: 'Ressources Humaines',
      documents: 'Documents',
      reports: 'Rapports',
      journal: 'Journal',
      settings: 'Paramètres',
      // Common
      add: 'Ajouter',
      edit: 'Modifier',
      delete: 'Supprimer',
      save: 'Enregistrer',
      cancel: 'Annuler',
      search: 'Rechercher...',
      confirm: 'Confirmer',
      close: 'Fermer',
      yes: 'Oui',
      no: 'Non',
      actions: 'Actions',
      name: 'Nom',
      firstName: 'Prénom',
      lastName: 'Nom',
      phone: 'Téléphone',
      email: 'Email',
      address: 'Adresse',
      date: 'Date',
      status: 'Statut',
      total: 'Total',
      amount: 'Montant',
      description: 'Description',
      type: 'Type',
      category: 'Catégorie',
      class: 'Classe',
      subject: 'Matière',
      coefficient: 'Coefficient',
      grade: 'Note',
      average: 'Moyenne',
      // Actions
      exportPDF: 'PDF',
      exportCSV: 'CSV',
      print: 'Imprimer',
      import: 'Importer',
      exportJSON: 'Export JSON',
      importJSON: 'Import JSON',
      // Messages
      deleteConfirm: 'Confirmez-vous la suppression ?',
      deleteWarning: 'Cette action est irréversible.',
      saved: 'Enregistré avec succès',
      deleted: 'Supprimé avec succès',
      updated: 'Modifié avec succès',
      noData: 'Aucune donnée à afficher',
      // Stats dashboard
      totalStudents: 'Total élèves',
      totalTeachers: 'Total enseignants',
      totalClasses: 'Total classes',
      paymentStatus: 'Statut des paiements',
      classCapacity: 'Taux d\'effectifs par classe',
      // Settings
      appearance: 'Apparence',
      language: 'Langue',
      currency: 'Devise',
      theme: 'Thème',
      light: 'Clair',
      dark: 'Sombre',
      accentColor: 'Couleur d\'accent',
      schoolInfo: 'Informations établissement',
      // Class categories
      primary: 'Primaire',
      college: 'Collège',
      lycee_general: 'Lycée Général',
      lycee_technique: 'Lycée Technique',
      // AI
      aiAssistant: 'Assistant IA',
      aiHello: 'Bonjour ! Je suis votre assistant pour la gestion scolaire. Comment puis-je vous aider ?',
      aiPlaceholder: 'Posez votre question...',
    },
    mg: {
      dashboard: 'Tabilao fanaraha-maso',
      students: 'Mpianatra',
      teachers: 'Mpampianatra',
      classes: 'Kilasy',
      timetable: 'Fandaharam-potoana',
      attendance: 'Fanatrehana',
      grades: 'Naoty sy bilan',
      cashier: 'Kaisa',
      hr: 'Loharanon\'olona',
      documents: 'Antontan-taratasy',
      reports: 'Tatitra',
      journal: 'Diary',
      settings: 'Fandrindrana',
      add: 'Hanampy',
      edit: 'Hanova',
      delete: 'Hamafa',
      save: 'Hitahiry',
      cancel: 'Hanafoana',
      search: 'Hikaroka...',
      confirm: 'Manamarina',
      close: 'Hidio',
      yes: 'Eny',
      no: 'Tsia',
      actions: 'Asa',
      name: 'Anarana',
      firstName: 'Fanampin\'anarana',
      lastName: 'Anarana',
      phone: 'Finday',
      email: 'Mailaka',
      address: 'Adiresy',
      date: 'Daty',
      status: 'Sata',
      total: 'Totaly',
      amount: 'Vola',
      description: 'Famaritana',
      type: 'Karazana',
      category: 'Sokajy',
      class: 'Kilasy',
      subject: 'Taranja',
      coefficient: 'Koefisianta',
      grade: 'Naoty',
      average: 'Salanisa',
      exportPDF: 'PDF',
      exportCSV: 'CSV',
      print: 'Hanonta',
      import: 'Hanafatra',
      exportJSON: 'Hanafa JSON',
      importJSON: 'Hanafatra JSON',
      deleteConfirm: 'Hamafa marina tokoa ve ?',
      deleteWarning: 'Tsy azo ovaina intsony ity asa ity.',
      saved: 'Voatahiry soa aman-tsara',
      deleted: 'Voafafa soa aman-tsara',
      updated: 'Voaova soa aman-tsara',
      noData: 'Tsy misy angon-drakitra',
      totalStudents: 'Mpianatra rehetra',
      totalTeachers: 'Mpampianatra rehetra',
      totalClasses: 'Kilasy rehetra',
      paymentStatus: 'Satan\'ny fandoavam-bola',
      classCapacity: 'Taham-pianatra isaky ny kilasy',
      appearance: 'Endrika',
      language: 'Fiteny',
      currency: 'Vola',
      theme: 'Endrika lohateny',
      light: 'Mazava',
      dark: 'Maizina',
      accentColor: 'Loko fanasongadinana',
      schoolInfo: 'Mombamomba ny sekoly',
      primary: 'Ambaratonga voalohany',
      college: 'Kolejy',
      lycee_general: 'Lise ankapobeny',
      lycee_technique: 'Lise teknika',
      aiAssistant: 'Mpanampy AI',
      aiHello: 'Manao ahoana ! Mpanampy anao amin\'ny fitantanam-pianarana aho. Inona no ilanao ?',
      aiPlaceholder: 'Apetraho ny fanontaniana...',
    }
  };

  window.I18n = {
    t(key) {
      const lang = (window.DB && window.DB.settings && window.DB.settings.lang) || 'fr';
      return (translations[lang] && translations[lang][key]) || translations.fr[key] || key;
    },
    lang() {
      let l = (window.DB && window.DB.settings && window.DB.settings.lang) || 'fr';
      // Si l'utilisateur avait sélectionné 'en' avant, basculer sur 'fr'
      if (l === 'en') {
        l = 'fr';
        if (window.DB && window.DB.settings) {
          window.DB.settings.lang = 'fr';
          window.DB.saveSettings();
        }
      }
      return l;
    },
    setLang(l) {
      if (translations[l]) {
        window.DB.settings.lang = l;
        window.DB.saveSettings();
      }
    },
    all() { return translations; }
  };

  // Migration : si l'utilisateur avait 'en', basculer sur 'fr'
  if (window.DB && window.DB.settings && window.DB.settings.lang === 'en') {
    window.DB.settings.lang = 'fr';
    window.DB.saveSettings();
  }
})();
