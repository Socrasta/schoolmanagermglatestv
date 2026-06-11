// School Manager MG - Journal d'activités (simplifié)
// Ne journalise que : Création, Modification, Suppression, Import, Export
// Vidage automatique toutes les 168 heures (7 jours)
(function() {
  'use strict';

  const MAX_ENTRIES = 1000;                 // Sécurité (max d'entrées conservées)
  const AUTO_CLEAR_INTERVAL_MS = 168 * 3600 * 1000; // 168h = 7 jours
  const NEXT_CLEAR_KEY = 'smg_journal_next_clear';

  // Seuls ces types sont autorisés dans le journal (CRUD + import/export)
  const ALLOWED_TYPES = ['create', 'update', 'delete', 'import', 'export'];

  const TYPE_META = {
    'create':  { icon: 'fa-plus-circle',     color: '#16a34a', label: 'Création',     badge: 'badge-green'  },
    'update':  { icon: 'fa-pen-to-square',   color: '#ca8a04', label: 'Modification', badge: 'badge-orange' },
    'delete':  { icon: 'fa-trash',           color: '#dc2626', label: 'Suppression',  badge: 'badge-red'    },
    'import':  { icon: 'fa-file-import',     color: '#f97316', label: 'Import',       badge: 'badge-orange' },
    'export':  { icon: 'fa-file-export',     color: '#0891b2', label: 'Export',       badge: 'badge-blue'   },
  };

  // Anti-spam court
  let lastEntry = { type: '', message: '', at: 0 };

  // === Gestion du vidage automatique ===
  function getNextClearTime() {
    let t = parseInt(localStorage.getItem(NEXT_CLEAR_KEY) || '0', 10);
    if (!t || isNaN(t)) {
      t = Date.now() + AUTO_CLEAR_INTERVAL_MS;
      localStorage.setItem(NEXT_CLEAR_KEY, String(t));
    }
    return t;
  }
  function resetNextClearTime() {
    const t = Date.now() + AUTO_CLEAR_INTERVAL_MS;
    localStorage.setItem(NEXT_CLEAR_KEY, String(t));
    return t;
  }
  function autoClearIfDue() {
    const next = getNextClearTime();
    if (Date.now() >= next) {
      if (window.DB && Array.isArray(window.DB.data?.journal)) {
        window.DB.data.journal = [];
        window.DB.save();
      }
      resetNextClearTime();
      return true;
    }
    return false;
  }

  const Journal = {
    typeMeta: TYPE_META,
    allowedTypes: ALLOWED_TYPES,
    AUTO_CLEAR_INTERVAL_MS,

    log(type, message, details) {
      try {
        if (!window.DB) return;
        // Filtre : seuls les types autorisés sont enregistrés
        if (!ALLOWED_TYPES.includes(type)) return;

        const now = Date.now();
        if (lastEntry.type === type && lastEntry.message === message && (now - lastEntry.at) < 500) return;
        lastEntry = { type, message, at: now };

        if (!Array.isArray(window.DB.data.journal)) window.DB.data.journal = [];

        const entry = {
          id: 'log_' + now.toString(36) + '_' + Math.random().toString(36).slice(2, 8),
          type,
          message: String(message || ''),
          details: details || null,
          at: now,
          user: 'admin',
          entity: (details && details.entity) || null
        };

        window.DB.data.journal.unshift(entry);

        if (window.DB.data.journal.length > MAX_ENTRIES) {
          window.DB.data.journal = window.DB.data.journal.slice(0, MAX_ENTRIES);
        }

        window.DB.save();
      } catch (e) {
        console.warn('Journal log error', e);
      }
    },

    list(filter) {
      const arr = (window.DB && window.DB.data && window.DB.data.journal) || [];
      // Sécurité : on ne retourne que les types autorisés (anciennes entrées filtrées)
      const filtered = arr.filter(e => ALLOWED_TYPES.includes(e.type));
      if (!filter) return filtered.slice();
      return filtered.filter(e => {
        if (filter.type && e.type !== filter.type) return false;
        if (filter.q) {
          const q = filter.q.toLowerCase();
          if (!(e.message || '').toLowerCase().includes(q)) return false;
        }
        if (filter.from && e.at < filter.from) return false;
        if (filter.to && e.at > filter.to) return false;
        return true;
      });
    },

    clear() {
      if (window.DB) {
        window.DB.data.journal = [];
        window.DB.save();
      }
      resetNextClearTime();
    },

    getTypeMeta(type) { return TYPE_META[type] || TYPE_META.update; },

    nextAutoClear() { return getNextClearTime(); },
    resetAutoClear() { return resetNextClearTime(); },
  };

  window.Journal = Journal;

  // === Vidage automatique au démarrage + toutes les minutes ===
  document.addEventListener('DOMContentLoaded', () => {
    setTimeout(() => {
      autoClearIfDue();
      setInterval(autoClearIfDue, 60 * 1000); // vérifie chaque minute
    }, 300);
  });

  // === Hook automatique sur les méthodes DB pour journaliser CRUD ===
  document.addEventListener('DOMContentLoaded', () => {
    if (!window.DB) return;
    const COLLECTIONS_LABELS = {
      students: 'élèves', teachers: 'enseignants', classes: 'classes',
      timetable: 'emploi du temps', attendance: 'présences',
      grades: 'notes', bulletins: 'bulletins', cashier: 'transactions',
      hr_employees: 'employés', hr_tasks: 'tâches RH', hr_schedules: 'horaires RH',
      hr_performances: 'évaluations RH', hr_activities: 'activités RH',
      documents: 'documents', examens: 'examens', subjects: 'matières'
    };

    function nameOf(item) {
      if (!item) return '';
      return item.name
        || ((item.firstName||'')+' '+(item.lastName||'')).trim()
        || item.title || item.subject || item.poste || '';
    }
    function summary(label, item, id) {
      const n = nameOf(item);
      if (n) return n + (id ? ' ('+id+')' : '');
      return id ? '#' + id : label;
    }

    const origAdd = window.DB.add.bind(window.DB);
    const origUpdate = window.DB.update.bind(window.DB);
    const origDelete = window.DB.delete.bind(window.DB);
    const origDeleteAll = window.DB.deleteAll.bind(window.DB);

    window.DB.add = function(collection, item) {
      const res = origAdd(collection, item);
      if (collection !== 'journal') {
        const label = COLLECTIONS_LABELS[collection] || collection;
        Journal.log('create', `${label.charAt(0).toUpperCase()+label.slice(1)} — ${summary(label, res, res && res.id)}`, { entity: label });
      }
      return res;
    };
    window.DB.update = function(collection, id, updates) {
      const res = origUpdate(collection, id, updates);
      if (collection !== 'journal') {
        const label = COLLECTIONS_LABELS[collection] || collection;
        Journal.log('update', `${label.charAt(0).toUpperCase()+label.slice(1)} — ${summary(label, res, id)}`, { entity: label });
      }
      return res;
    };
    window.DB.delete = function(collection, id) {
      const item = window.DB.get(collection, id);
      const res = origDelete(collection, id);
      if (collection !== 'journal') {
        const label = COLLECTIONS_LABELS[collection] || collection;
        Journal.log('delete', `${label.charAt(0).toUpperCase()+label.slice(1)} — ${summary(label, item, id)}`, { entity: label });
      }
      return res;
    };
    window.DB.deleteAll = function(collection) {
      const before = (window.DB.data[collection] || []).length;
      origDeleteAll(collection);
      if (collection !== 'journal') {
        const label = COLLECTIONS_LABELS[collection] || collection;
        Journal.log('delete', `Tout supprimé dans ${label} (${before} entrée(s))`, { entity: label });
      }
    };
  });
})();
