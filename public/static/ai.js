// EduMada - Assistant IA Pro avec agent Gemini (Google Generative AI)
// Mode hybride : Gemini Pro (intelligence avancée) + fallback local instantané
(function() {
  'use strict';

  const AIWidget = {
    open: false,
    messages: [],
    history: [],     // historique conversationnel (pour Gemini)
    isThinking: false,
    geminiAvailable: null,  // null = inconnu, true/false = testé

    mount() {
      if (!window.DB.settings.aiEnabled) return;
      if (document.getElementById('ai-fab')) return;

      const fab = document.createElement('button');
      fab.id = 'ai-fab';
      fab.title = window.I18n.t('aiAssistant');
      fab.innerHTML = '<i class="fa-solid fa-robot text-xl"></i><span class="ai-badge"><i class="fa-solid fa-sparkles"></i></span>';
      fab.addEventListener('click', () => this.toggle());
      document.body.appendChild(fab);

      this.messages = [{
        role: 'ai',
        html: `Bonjour 👋 Je suis votre <strong>Assistant IA EduMada</strong> propulsé par <strong>Gemini Pro</strong>.<br><br>Je peux vous aider sur :<br>📚 Pédagogie & conseils<br>👥 Gestion des élèves / RH<br>💰 Analyse financière<br>📊 Rapports & statistiques<br><br>Posez-moi votre question !`
      }];
    },

    toggle() {
      if (this.open) this.close(); else this.openPanel();
    },

    openPanel() {
      const t = window.I18n.t.bind(window.I18n);
      const panel = document.createElement('div');
      panel.id = 'ai-panel';
      const provider = this.providerLabel();
      panel.innerHTML = `
        <div class="px-4 py-3 text-white flex items-center justify-between" style="background:linear-gradient(135deg,#1e40af,#7c3aed,#f97316)">
          <div class="flex items-center gap-2">
            <div class="w-9 h-9 rounded-lg bg-white/20 flex items-center justify-center"><i class="fa-solid fa-robot"></i></div>
            <div>
              <div class="font-bold text-sm leading-tight flex items-center gap-1">${t('aiAssistant')} <span class="text-[9px] bg-white/25 px-1.5 py-0.5 rounded-full font-bold">PRO</span></div>
              <div class="text-[10px] opacity-90" id="ai-provider">${provider}</div>
            </div>
          </div>
          <div class="flex gap-1">
            <button id="ai-settings" class="w-8 h-8 rounded-lg hover:bg-white/20 flex items-center justify-center" title="Configurer"><i class="fa-solid fa-gear text-sm"></i></button>
            <button id="ai-clear" class="w-8 h-8 rounded-lg hover:bg-white/20 flex items-center justify-center" title="Effacer"><i class="fa-solid fa-eraser text-sm"></i></button>
            <button id="ai-close" class="w-8 h-8 rounded-lg hover:bg-white/20 flex items-center justify-center"><i class="fa-solid fa-xmark"></i></button>
          </div>
        </div>

        <div class="px-3 py-2 border-b border-slate-100" style="background:#f8fafc">
          <p class="text-[11px] text-slate-500 font-semibold mb-1"><i class="fa-solid fa-bolt text-orange-500"></i> SUGGESTIONS</p>
          <div class="flex gap-1 overflow-x-auto no-scrollbar" id="ai-suggestions">
            ${this.suggestions().map(s => `<button data-q="${window.Utils.escapeHtml(s)}" class="text-[11px] whitespace-nowrap px-2 py-1 rounded-full bg-white border border-slate-200 hover:border-accent text-slate-700">${window.Utils.escapeHtml(s)}</button>`).join('')}
          </div>
        </div>

        <div id="ai-messages" class="flex-1 overflow-y-auto p-3 space-y-3" style="background:#f8fafc"></div>

        <div class="p-3 border-t border-slate-100 bg-white">
          <form id="ai-form" class="flex gap-2 items-center">
            <input id="ai-input" class="input flex-1 !py-2" placeholder="${t('aiPlaceholder')}" autocomplete="off">
            <button type="submit" id="ai-send" class="btn btn-primary !p-2 !w-10 !h-10"><i class="fa-solid fa-paper-plane"></i></button>
          </form>
          <p class="text-[10px] text-slate-400 mt-1.5 text-center">Propulsé par Google Gemini · vos données restent locales</p>
        </div>
      `;
      document.body.appendChild(panel);
      this.open = true;

      panel.querySelector('#ai-close').addEventListener('click', () => this.close());
      panel.querySelector('#ai-settings').addEventListener('click', () => this.openSettings());
      panel.querySelector('#ai-clear').addEventListener('click', () => {
        this.messages = [{ role: 'ai', html: 'Conversation effacée. Comment puis-je vous aider ?' }];
        this.history = [];
        this.renderMessages();
      });
      panel.querySelector('#ai-form').addEventListener('submit', e => {
        e.preventDefault();
        const inp = panel.querySelector('#ai-input');
        const q = inp.value.trim();
        if (!q || this.isThinking) return;
        this.send(q);
        inp.value = '';
      });
      panel.querySelectorAll('#ai-suggestions [data-q]').forEach(b => b.addEventListener('click', () => {
        if (!this.isThinking) this.send(b.dataset.q);
      }));

      this.renderMessages();
    },

    providerLabel() {
      const key = window.DB.settings.geminiApiKey;
      if (key && key.length > 10) {
        return '<i class="fa-solid fa-circle text-green-300 text-[6px]"></i> Gemini Pro · IA cloud';
      }
      return '<i class="fa-solid fa-circle text-yellow-300 text-[6px]"></i> Mode local · Configurez Gemini';
    },

    refreshProvider() {
      const el = document.getElementById('ai-provider');
      if (el) el.innerHTML = this.providerLabel();
    },

    openSettings() {
      const current = window.DB.settings.geminiApiKey || '';
      const html = `
        <div class="p-5 sm:p-6">
          <div class="flex items-center justify-between mb-4">
            <h3 class="text-lg font-bold"><i class="fa-solid fa-key text-orange-500 mr-2"></i>Configuration Agent Gemini</h3>
            <button data-close class="btn btn-secondary !p-2"><i class="fa-solid fa-xmark"></i></button>
          </div>
          <div class="space-y-3">
            <div class="rounded-xl p-3 bg-gradient-to-br from-blue-50 to-purple-50 border border-blue-100">
              <div class="flex items-start gap-2">
                <i class="fa-solid fa-circle-info text-blue-600 mt-0.5"></i>
                <div class="text-xs text-slate-700">
                  L'agent IA <strong>Gemini Pro</strong> de Google rend votre assistant beaucoup plus intelligent : analyses pédagogiques, conseils contextuels, rédaction, calculs complexes...<br><br>
                  Obtenez une clé API gratuite sur <a href="https://aistudio.google.com/apikey" target="_blank" class="text-blue-600 underline font-semibold">aistudio.google.com/apikey</a>
                </div>
              </div>
            </div>
            <div>
              <label class="label">Clé API Gemini</label>
              <input id="gemini-key" type="password" class="input" placeholder="AIza..." value="${window.Utils.escapeHtml(current)}">
              <p class="text-[11px] text-slate-500 mt-1">Stockée localement dans votre navigateur. Jamais partagée.</p>
            </div>
            <div class="flex items-center justify-between p-3 rounded-xl bg-slate-50">
              <div>
                <p class="text-sm font-semibold">Statut</p>
                <p class="text-xs text-slate-500" id="gemini-status">${current ? 'Clé configurée' : 'Aucune clé · mode local activé'}</p>
              </div>
              <button id="gemini-test" class="btn btn-secondary !text-xs"><i class="fa-solid fa-flask"></i>Tester</button>
            </div>
            <div class="flex justify-end gap-2 pt-2">
              <button id="gemini-clear" class="btn btn-secondary"><i class="fa-solid fa-trash text-red-500"></i>Effacer</button>
              <button id="gemini-save" class="btn btn-primary"><i class="fa-solid fa-floppy-disk"></i>Enregistrer</button>
            </div>
          </div>
        </div>
      `;
      const ov = window.Utils.modal(html, { width: '30rem' });
      ov.querySelector('#gemini-save').addEventListener('click', () => {
        const v = ov.querySelector('#gemini-key').value.trim();
        window.DB.settings.geminiApiKey = v;
        window.DB.saveSettings();
        window.Utils.toast('Configuration enregistrée');
        this.refreshProvider();
        ov.remove();
      });
      ov.querySelector('#gemini-clear').addEventListener('click', () => {
        ov.querySelector('#gemini-key').value = '';
        window.DB.settings.geminiApiKey = '';
        window.DB.saveSettings();
        ov.querySelector('#gemini-status').textContent = 'Clé effacée · mode local activé';
        this.refreshProvider();
      });
      ov.querySelector('#gemini-test').addEventListener('click', async () => {
        const v = ov.querySelector('#gemini-key').value.trim();
        if (!v) return window.Utils.toast('Saisissez une clé', 'warning');
        const status = ov.querySelector('#gemini-status');
        status.textContent = 'Test en cours...';
        try {
          const ok = await this.testGeminiKey(v);
          status.textContent = ok ? '✅ Clé valide et connectée à Gemini' : '❌ Clé invalide ou quota dépassé';
          if (ok) window.Utils.toast('Gemini connecté !');
          else window.Utils.toast('Échec : vérifiez votre clé', 'error');
        } catch (e) {
          status.textContent = '❌ Erreur : ' + e.message;
        }
      });
    },

    async testGeminiKey(key) {
      try {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${key}`;
        const r = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ role: 'user', parts: [{ text: 'Réponds juste OK' }] }],
            generationConfig: { maxOutputTokens: 10 }
          })
        });
        return r.ok;
      } catch { return false; }
    },

    close() {
      const p = document.getElementById('ai-panel');
      if (p) p.remove();
      this.open = false;
    },

    renderMessages() {
      const c = document.getElementById('ai-messages');
      if (!c) return;
      c.innerHTML = this.messages.map(m => {
        if (m.role === 'user') {
          return `<div class="flex justify-end"><div class="bg-accent text-white px-3 py-2 rounded-2xl rounded-br-sm max-w-[85%] text-sm">${window.Utils.escapeHtml(m.text)}</div></div>`;
        }
        if (m.role === 'thinking') {
          return `<div class="flex gap-2"><div class="w-7 h-7 rounded-lg bg-gradient-to-br from-blue-500 via-purple-500 to-orange-500 flex items-center justify-center text-white flex-shrink-0"><i class="fa-solid fa-robot text-xs"></i></div><div class="bg-white border border-slate-200 px-3 py-2 rounded-2xl rounded-tl-sm text-sm text-slate-500 flex items-center gap-1"><span class="ai-dot"></span><span class="ai-dot"></span><span class="ai-dot"></span></div></div>`;
        }
        const src = m.source ? `<div class="text-[9px] text-slate-400 mt-1 flex items-center gap-1"><i class="fa-solid ${m.source === 'gemini' ? 'fa-sparkles text-purple-500' : 'fa-microchip text-slate-400'}"></i>${m.source === 'gemini' ? 'Gemini Pro' : 'IA locale'}</div>` : '';
        return `<div class="flex gap-2"><div class="w-7 h-7 rounded-lg bg-gradient-to-br from-blue-500 via-purple-500 to-orange-500 flex items-center justify-center text-white flex-shrink-0"><i class="fa-solid fa-robot text-xs"></i></div><div class="max-w-[85%]"><div class="bg-white border border-slate-200 px-3 py-2 rounded-2xl rounded-tl-sm text-sm text-slate-800">${m.html || window.Utils.escapeHtml(m.text)}</div>${src}</div></div>`;
      }).join('');
      c.scrollTop = c.scrollHeight;
    },

    suggestions() {
      return [
        "Combien d'élèves ?",
        'Bilan financier',
        'Analyse moyenne générale',
        'Conseil pédagogique',
        'Statistiques RH',
        'Optimiser le budget',
        'Aide navigation'
      ];
    },

    async send(text) {
      if (this.isThinking) return;
      this.messages.push({ role: 'user', text });
      this.history.push({ role: 'user', text });
      this.renderMessages();

      // Indicateur de réflexion
      this.isThinking = true;
      this.messages.push({ role: 'thinking' });
      this.renderMessages();

      // Tentative Gemini d'abord si clé disponible
      const key = window.DB.settings.geminiApiKey;
      let reply = null;
      let source = 'local';

      if (key && key.length > 10) {
        try {
          const geminiText = await this.askGemini(key, this.history.slice(-10));
          if (geminiText) {
            reply = { text: '', html: this.formatMarkdown(geminiText) };
            source = 'gemini';
          }
        } catch (e) {
          console.warn('Gemini failed, fallback local', e);
        }
      }

      // Fallback local si Gemini indisponible
      if (!reply) {
        reply = this.answerLocal(text);
        source = 'local';
      }

      // Retirer l'indicateur "thinking"
      this.messages = this.messages.filter(m => m.role !== 'thinking');
      this.messages.push({ role: 'ai', text: reply.text, html: reply.html, source });
      this.history.push({ role: 'ai', text: reply.text || (reply.html || '').replace(/<[^>]+>/g, '') });
      this.isThinking = false;
      this.renderMessages();
    },

    async askGemini(key, history) {
      const ctx = this.buildContext();
      const systemPrompt = `Tu es l'Assistant IA EduMada, un agent professionnel et bienveillant spécialisé dans la gestion scolaire à Madagascar.

CONTEXTE DE L'ÉTABLISSEMENT (données réelles, mises à jour en temps réel) :
${ctx}

RÈGLES :
- Réponds toujours en français, ton professionnel, chaleureux et concret.
- Sois concis (3-8 phrases), structuré, utilise des listes à puces / gras / emojis pertinents (📚 🎓 💰 📊 👥 ✅).
- Base TOUJOURS tes réponses chiffrées sur le contexte fourni ci-dessus.
- Pour les conseils pédagogiques / RH / financiers : sois expert, propose des actions précises.
- Si une donnée manque, dis-le et propose une action concrète dans EduMada (ex : "Allez dans Caisse pour saisir une transaction").
- Système éducatif malgache officiel : Primaire (11ème → 7ème, fin: CEPE), Collège (6ème → 3ème, fin: BEPC), Lycée Général (Seconde, Première, Terminale — séries A, C, D, L, OSE — fin: Baccalauréat), Lycée Technique (Seconde T, Première T, Terminale T — filières: Génie civil, Électronique, Informatique, Comptabilité, Secrétariat, Mécanique, Électrotechnique, Hôtellerie — diplômes: CAP, BEP, Bac technique/professionnel).
- Devises : Ariary (Ar) ou FMG (1 Ar = 5 FMG).
- Tu ne dois JAMAIS inventer de chiffres : tout doit venir du contexte.`;

      const contents = [
        { role: 'user', parts: [{ text: systemPrompt }] },
        { role: 'model', parts: [{ text: "Compris. Je suis prêt à vous accompagner dans la gestion de votre établissement à Madagascar." }] },
        ...history.map(m => ({
          role: m.role === 'user' ? 'user' : 'model',
          parts: [{ text: m.text || '' }]
        }))
      ];

      const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${key}`;
      const r = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents,
          generationConfig: {
            temperature: 0.7,
            topK: 40,
            topP: 0.95,
            maxOutputTokens: 800,
          },
          safetySettings: [
            { category: 'HARM_CATEGORY_HARASSMENT', threshold: 'BLOCK_ONLY_HIGH' },
            { category: 'HARM_CATEGORY_HATE_SPEECH', threshold: 'BLOCK_ONLY_HIGH' },
            { category: 'HARM_CATEGORY_SEXUALLY_EXPLICIT', threshold: 'BLOCK_ONLY_HIGH' },
            { category: 'HARM_CATEGORY_DANGEROUS_CONTENT', threshold: 'BLOCK_ONLY_HIGH' },
          ]
        })
      });
      if (!r.ok) {
        const err = await r.text();
        console.warn('Gemini error', r.status, err);
        throw new Error('API ' + r.status);
      }
      const data = await r.json();
      return data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    },

    buildContext() {
      const d = window.DB.data;
      const s = window.DB.stats();
      const cashier = window.DB.list('cashier');
      const income = cashier.filter(c => c.type === 'income').reduce((a, c) => a + (Number(c.amount)||0), 0);
      const expense = cashier.filter(c => c.type === 'expense').reduce((a, c) => a + (Number(c.amount)||0), 0);
      const balance = income - expense;

      const grades = window.DB.list('grades');
      let moyenne = 'N/A';
      if (grades.length) {
        let sw = 0, tw = 0;
        grades.forEach(g => { const n = Number(g.grade)||0; const out = Number(g.outOf)||20; const c = Number(g.coefficient)||1; sw += (n*20/out)*c; tw += c; });
        moyenne = (sw/tw).toFixed(2) + '/20';
      }

      const cats = window.Utils.classCategories();
      const classCats = cats.map(c => `  • ${c.label} : ${window.DB.list('classes').filter(x => x.category === c.id).length} classe(s)`).join('\n');

      return `Établissement : ${d.meta.schoolName || 'Non défini'}
Année scolaire : ${d.meta.schoolYear || new Date().getFullYear()}
Directeur : ${d.meta.director || 'Non défini'}

EFFECTIFS :
- Élèves : ${s.students}
- Enseignants : ${s.teachers}
- Classes : ${s.classes}
${classCats}

FINANCES (devise : ${window.DB.settings.currency}) :
- Recettes : ${window.Utils.fmtMoney(income)}
- Dépenses : ${window.Utils.fmtMoney(expense)}
- Solde : ${window.Utils.fmtMoney(balance)} (${balance >= 0 ? 'excédent' : 'déficit'})
- Transactions enregistrées : ${cashier.length}

PÉDAGOGIE :
- Notes enregistrées : ${grades.length}
- Moyenne générale : ${moyenne}
- Présences enregistrées : ${s.attendance}

RH :
- Tâches : ${window.DB.list('hr_tasks').length}
- Évaluations performance : ${window.DB.list('hr_performances').length}

DOCUMENTS : ${window.DB.list('documents').length}`;
    },

    formatMarkdown(text) {
      // Markdown léger -> HTML
      let html = window.Utils.escapeHtml(text);
      // gras **text**
      html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
      // italique *text*
      html = html.replace(/(^|\s)\*([^*\n]+)\*/g, '$1<em>$2</em>');
      // code `text`
      html = html.replace(/`([^`]+)`/g, '<code class="bg-slate-100 px-1 rounded text-[12px]">$1</code>');
      // listes - / *
      html = html.replace(/^[\s]*[-*]\s+(.+)$/gm, '<li>$1</li>');
      html = html.replace(/(<li>.*<\/li>\n?)+/g, '<ul class="list-disc pl-5 my-1 space-y-0.5">$&</ul>');
      // sauts de ligne
      html = html.replace(/\n\n/g, '<br><br>');
      html = html.replace(/\n/g, '<br>');
      return html;
    },

    // === Fallback local : intelligent et instantané ===
    answerLocal(q) {
      const lower = q.toLowerCase();
      const stats = window.DB.stats();
      const cashier = window.DB.list('cashier');
      const income = cashier.filter(c => c.type === 'income').reduce((s, c) => s + (Number(c.amount)||0), 0);
      const expense = cashier.filter(c => c.type === 'expense').reduce((s, c) => s + (Number(c.amount)||0), 0);
      const balance = income - expense;

      if (/(combien|nombre).*(élève|eleve|étudiant)/.test(lower)) {
        return { text: '', html: `<strong>${stats.students}</strong> élève(s) enregistré(s) dans votre établissement.<br><small class="text-slate-500">Répartis sur ${stats.classes} classe(s).</small>` };
      }
      if (/(combien|nombre).*(enseignant|professeur|prof)/.test(lower)) {
        return { text: '', html: `<strong>${stats.teachers}</strong> enseignant(s) au sein de l'équipe.` };
      }
      if (/(combien|nombre).*(classe)/.test(lower)) {
        const cats = window.Utils.classCategories();
        const byCat = cats.map(c => ({ ...c, n: window.DB.list('classes').filter(x => x.category === c.id).length }));
        return { text: '', html: `<strong>${stats.classes}</strong> classe(s) au total :<br>` + byCat.map(b => `• ${b.label} : <strong>${b.n}</strong>`).join('<br>') };
      }
      if (/(bilan|financ|caisse|solde|recette|dépense|depense|budget)/.test(lower)) {
        return { text: '', html: `<strong>Bilan financier :</strong><br>💰 Recettes : <strong>${window.Utils.fmtMoney(income)}</strong><br>💸 Dépenses : <strong>${window.Utils.fmtMoney(expense)}</strong><br>📊 Solde : <strong style="color:${balance>=0?'#16a34a':'#dc2626'}">${window.Utils.fmtMoney(balance)}</strong>` };
      }
      if (/(moyenne|note|résultat|resultat|bulletin)/.test(lower)) {
        const grades = window.DB.list('grades');
        if (!grades.length) return { text: '', html: 'Aucune note enregistrée pour le moment. Rendez-vous dans <strong>Notes & Bulletins</strong> pour commencer la saisie.' };
        let totW = 0, sumW = 0;
        grades.forEach(g => { const n = Number(g.grade)||0; const out = Number(g.outOf)||20; const c = Number(g.coefficient)||1; sumW += (n*20/out)*c; totW += c; });
        const moy = (sumW/totW).toFixed(2);
        return { text: '', html: `Moyenne générale de l'établissement : <strong>${moy}/20</strong><br>Calculée sur ${grades.length} note(s).` };
      }
      if (/(rh|ressource|personnel|tâche|tache|performance)/.test(lower)) {
        const tasks = window.DB.list('hr_tasks').length;
        const perf = window.DB.list('hr_performances').length;
        return { text: '', html: `<strong>Ressources Humaines :</strong><br>📋 Tâches : ${tasks}<br>📈 Évaluations : ${perf}<br>👥 Personnel : ${stats.teachers}` };
      }
      if (/(conseil|pédagog|pedagog|améliorer|ameliorer)/.test(lower)) {
        return { text: '', html: `<strong>Conseil pédagogique :</strong><br>📌 Suivez régulièrement les présences.<br>📌 Saisissez les notes dès chaque évaluation.<br>📌 Communiquez avec les parents via Documents.<br>💡 <em>Activez Gemini Pro pour des conseils personnalisés et approfondis.</em>` };
      }
      if (/(optim|économ|economiser)/.test(lower)) {
        return { text: '', html: `<strong>Optimisation du budget :</strong><br>• Analysez vos dépenses récurrentes dans Caisse<br>• Suivez les paiements en retard (relances)<br>• Comparez recettes par classe<br>💡 Activez Gemini pour une analyse approfondie.` };
      }
      if (/(aide|help|navig|comment)/.test(lower)) {
        return { text: '', html: `<strong>Navigation rapide :</strong><br>🏠 Tableau de bord — vue globale<br>👨‍🎓 Élèves — gestion inscriptions<br>👨‍🏫 Enseignants — équipe pédagogique<br>🏫 Classes — 4 catégories Madagascar<br>💰 Caisse — transactions<br>👥 RH — personnel & tâches<br>⚙️ Paramètres — apparence, langues, devises` };
      }
      if (/(bonjour|salut|hello|manao|akory)/.test(lower)) {
        return { text: '', html: `Bonjour 👋 Je suis là pour vous aider dans la gestion quotidienne de votre établissement. Posez-moi n'importe quelle question.<br><br><em>💡 Astuce : configurez Gemini Pro (icône ⚙️) pour des réponses encore plus intelligentes.</em>` };
      }
      if (/(merci|misao|thank)/.test(lower)) {
        return { text: '', html: 'Avec plaisir ! 😊 N\'hésitez pas si vous avez d\'autres questions.' };
      }
      if (/(devise|monnaie|ariary|fmg|franc)/.test(lower)) {
        return { text: '', html: `Devise actuelle : <strong>${window.DB.settings.currency}</strong>.<br>Conversion : <strong>1 Ar = 5 FMG</strong>.<br>Modifiable dans Paramètres > Langue & Devise.` };
      }
      if (/(gemini|api|clé|cle\b)/.test(lower)) {
        return { text: '', html: `Pour activer <strong>Gemini Pro</strong> :<br>1. Cliquez sur l'icône ⚙️ en haut du chat<br>2. Obtenez votre clé gratuite sur <a href="https://aistudio.google.com/apikey" target="_blank" class="text-blue-600 underline">aistudio.google.com</a><br>3. Collez-la et testez la connexion` };
      }

      return { text: '', html: `Je n'ai pas tout à fait compris. 🤔<br><br>Voici ce que je peux faire en mode local :<br>• Statistiques (élèves, classes, enseignants)<br>• Bilan financier<br>• Moyenne générale<br>• Aide navigation<br><br>💡 <strong>Activez Gemini Pro</strong> (⚙️) pour des réponses bien plus intelligentes et personnalisées.` };
    }
  };

  window.AIWidget = AIWidget;
})();
