// School Manager MG - Base de données locale
// Stockage 100% hors-ligne basé sur IndexedDB (avec migration automatique depuis localStorage)
// L'API publique reste synchrone : un cache mémoire est rechargé au démarrage,
// les écritures sont persistées de manière asynchrone vers IndexedDB.
//
// Avantages vs localStorage :
//   - Capacité ~illimitée (plusieurs centaines de Mo selon le navigateur)
//   - Pas de blocage du thread principal sur les grosses écritures
//   - Persistance plus robuste (survit aux nettoyages "site data")
//   - Prêt pour PWA / mode standalone

(function() {
  'use strict';

  // ---- Constantes de stockage ----
  const IDB_NAME = 'school_manager_mg';
  const IDB_VERSION = 1;
  const IDB_STORE = 'kv';                 // store clé/valeur unique
  const KEY_DATA = 'edumada_db_v1';        // clé pour les données
  const KEY_SETTINGS = 'edumada_settings_v1'; // clé pour les réglages

  // ---- Schéma initial — entièrement vierge ----
  const initialData = {
    students: [],
    teachers: [],
    classes: [],
    subjects: [],
    timetable: [],
    attendance: [],
    grades: [],
    bulletins: [],
    cashier: [],          // transactions caisse
    hr_employees: [],     // employés (non-enseignants)
    hr_tasks: [],         // tâches RH
    hr_schedules: [],     // horaires personnel
    hr_performances: [],  // évaluations performance
    hr_activities: [],    // activités du personnel
    documents: [],
    examens: [],
    journal: [],          // journal d'activités de l'app
    counters: {
      students: 0,
      teachers: 0,
      classes: 0,
      cashier: 0,
      hr: 0,
    },
    meta: {
      schoolName: '',
      schoolYear: '',
      address: '',
      phone: '',
      email: '',
      director: '',
      logo: null,
      createdAt: Date.now(),
    }
  };

  const defaultSettings = {
    lang: 'fr',                  // fr | mg | en
    currency: 'Ar',              // Ar | FMG (1 Ar = 5 FMG)
    theme: 'light',              // light | dark
    accentColor: '#1e40af',
    fontSize: 'normal',
    schoolLogo: null,
    notifications: true,
    aiEnabled: true,
    geminiApiKey: '',
  };

  // ===========================================================================
  // ===  Couche IndexedDB (asynchrone, encapsulée)  ===========================
  // ===========================================================================
  const IDB = {
    _db: null,
    _supported: typeof indexedDB !== 'undefined',

    open() {
      if (!this._supported) return Promise.reject(new Error('IndexedDB non supporté'));
      if (this._db) return Promise.resolve(this._db);
      return new Promise((resolve, reject) => {
        const req = indexedDB.open(IDB_NAME, IDB_VERSION);
        req.onupgradeneeded = (e) => {
          const db = e.target.result;
          if (!db.objectStoreNames.contains(IDB_STORE)) {
            db.createObjectStore(IDB_STORE);
          }
        };
        req.onsuccess = (e) => { this._db = e.target.result; resolve(this._db); };
        req.onerror = (e) => reject(e.target.error || new Error('IDB open error'));
        req.onblocked = () => reject(new Error('IDB blocked'));
      });
    },

    async get(key) {
      const db = await this.open();
      return new Promise((resolve, reject) => {
        const tx = db.transaction(IDB_STORE, 'readonly');
        const req = tx.objectStore(IDB_STORE).get(key);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });
    },

    async put(key, value) {
      const db = await this.open();
      return new Promise((resolve, reject) => {
        const tx = db.transaction(IDB_STORE, 'readwrite');
        tx.objectStore(IDB_STORE).put(value, key);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error || new Error('IDB tx aborted'));
      });
    },

    async clear() {
      const db = await this.open();
      return new Promise((resolve, reject) => {
        const tx = db.transaction(IDB_STORE, 'readwrite');
        tx.objectStore(IDB_STORE).clear();
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => reject(tx.error);
      });
    }
  };

  // ===========================================================================
  // ===  API publique DB (synchrone, alimentée par cache mémoire)  ============
  // ===========================================================================
  const DB = {
    data: null,
    settings: null,

    // État interne
    _ready: false,
    _readyPromise: null,
    _saveQueued: false,
    _saveSettingsQueued: false,
    _useIDB: false,

    // ---- Démarrage synchrone : on charge d'abord depuis localStorage pour
    // garantir une API synchrone même au tout premier rendu, puis on tente
    // l'init IndexedDB en arrière-plan. Toutes les écritures iront ensuite
    // dans IndexedDB en priorité (avec backup localStorage).
    init() {
      // 1) Charger les données depuis localStorage (rapide & synchrone)
      this._loadFromLocalStorage();

      // 2) Initialiser IndexedDB en arrière-plan + tenter une lecture
      this._readyPromise = this._initIDB().catch((err) => {
        console.warn('[DB] IndexedDB indisponible, fallback localStorage seul', err);
      });
    },

    _loadFromLocalStorage() {
      try {
        const stored = localStorage.getItem(KEY_DATA);
        if (stored) {
          this.data = JSON.parse(stored);
          // Garantir intégrité du schéma
          for (const key of Object.keys(initialData)) {
            if (!(key in this.data)) this.data[key] = initialData[key];
          }
        } else {
          this.data = JSON.parse(JSON.stringify(initialData));
        }
      } catch (e) {
        console.warn('[DB] init data error, reset', e);
        this.data = JSON.parse(JSON.stringify(initialData));
      }
      try {
        const s = localStorage.getItem(KEY_SETTINGS);
        this.settings = s ? { ...defaultSettings, ...JSON.parse(s) } : { ...defaultSettings };
      } catch {
        this.settings = { ...defaultSettings };
      }
    },

    async _initIDB() {
      if (!IDB._supported) { this._ready = true; return; }
      try {
        await IDB.open();
        this._useIDB = true;

        // Tente de charger depuis IndexedDB
        const idbData = await IDB.get(KEY_DATA);
        const idbSettings = await IDB.get(KEY_SETTINGS);

        if (idbData) {
          // IndexedDB a déjà des données : elles font foi
          this.data = idbData;
          for (const key of Object.keys(initialData)) {
            if (!(key in this.data)) this.data[key] = initialData[key];
          }
        } else {
          // Migration depuis localStorage vers IndexedDB
          await IDB.put(KEY_DATA, this.data);
        }
        if (idbSettings) {
          this.settings = { ...defaultSettings, ...idbSettings };
        } else {
          await IDB.put(KEY_SETTINGS, this.settings);
        }

        this._ready = true;
        // Notifier l'app que la DB est prête (si on a chargé de nouvelles données)
        if (idbData) {
          try { document.dispatchEvent(new CustomEvent('db:ready')); } catch (e) {}
        }
      } catch (e) {
        console.warn('[DB] IDB init failed', e);
        this._ready = true;
        this._useIDB = false;
      }
    },

    // Promesse résolue quand l'IDB est chargée (utile au boot)
    ready() {
      return this._readyPromise || Promise.resolve();
    },

    // ---- Persistance ----
    // Écrit dans IndexedDB (async, dédupliqué via requestAnimationFrame) +
    // backup synchrone dans localStorage pour récup en cas d'incident
    save() {
      // Backup localStorage (synchrone, best effort) — peut échouer si quota
      try { localStorage.setItem(KEY_DATA, JSON.stringify(this.data)); }
      catch (e) { /* quota localStorage atteint : IndexedDB prendra le relais */ }

      // Push vers IndexedDB (dédupliqué)
      if (this._useIDB && !this._saveQueued) {
        this._saveQueued = true;
        const flush = () => {
          this._saveQueued = false;
          IDB.put(KEY_DATA, this.data).catch(err => console.warn('[DB] save IDB failed', err));
        };
        // microtask : groupe les écritures rapprochées
        Promise.resolve().then(flush);
      }
    },

    saveSettings() {
      try { localStorage.setItem(KEY_SETTINGS, JSON.stringify(this.settings)); }
      catch (e) { /* ignore */ }

      if (this._useIDB && !this._saveSettingsQueued) {
        this._saveSettingsQueued = true;
        Promise.resolve().then(() => {
          this._saveSettingsQueued = false;
          IDB.put(KEY_SETTINGS, this.settings).catch(err => console.warn('[DB] saveSettings IDB failed', err));
        });
      }
    },

    // === CRUD générique ===
    list(collection) {
      return Array.isArray(this.data[collection]) ? this.data[collection] : [];
    },

    get(collection, id) {
      return this.list(collection).find(x => x.id === id);
    },

    add(collection, item) {
      if (!this.data[collection]) this.data[collection] = [];
      const newItem = { ...item, id: item.id || this.generateId(), createdAt: Date.now() };
      this.data[collection].push(newItem);
      this.save();
      return newItem;
    },

    update(collection, id, updates) {
      const idx = this.data[collection].findIndex(x => x.id === id);
      if (idx === -1) return null;
      this.data[collection][idx] = { ...this.data[collection][idx], ...updates, updatedAt: Date.now() };
      this.save();
      return this.data[collection][idx];
    },

    delete(collection, id) {
      if (!this.data[collection]) return false;
      const before = this.data[collection].length;
      this.data[collection] = this.data[collection].filter(x => x.id !== id);
      this.save();
      return this.data[collection].length < before;
    },

    deleteAll(collection) {
      this.data[collection] = [];
      this.save();
    },

    generateId() {
      return 'id_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);
    },

    // === Réinitialisation totale ===
    resetAll() {
      this.data = JSON.parse(JSON.stringify(initialData));
      this.save();
      // Vide aussi IDB (best effort) pour repartir vraiment de zéro
      if (this._useIDB) {
        IDB.put(KEY_DATA, this.data).catch(() => {});
      }
    },

    // === Export / Import JSON ===
    exportJSON() {
      return JSON.stringify({
        version: 2,
        exportedAt: new Date().toISOString(),
        data: this.data,
        settings: this.settings,
      }, null, 2);
    },

    importJSON(jsonStr) {
      const parsed = JSON.parse(jsonStr);
      if (!parsed.data) throw new Error('Format invalide');
      this.data = { ...JSON.parse(JSON.stringify(initialData)), ...parsed.data };
      if (parsed.settings) {
        this.settings = { ...defaultSettings, ...parsed.settings };
        this.saveSettings();
      }
      this.save();
      return true;
    },

    // === Stats ===
    stats() {
      return {
        students: this.list('students').length,
        teachers: this.list('teachers').length,
        classes: this.list('classes').length,
        attendance: this.list('attendance').length,
        cashier: this.list('cashier').length,
        hrTasks: this.list('hr_tasks').length,
      };
    },

    // === Info stockage ===
    storageInfo() {
      return {
        idbSupported: IDB._supported,
        usingIDB: this._useIDB,
        ready: this._ready,
      };
    }
  };

  window.DB = DB;
  DB.init();
})();
