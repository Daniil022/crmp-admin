// ========== КОНФИГ FIREBASE ==========
const firebaseConfig = {
  apiKey: "AIzaSyCcLQP-nRhsL840Ky1DNLIZdfs-jPAfXj8",
  authDomain: "fario-ba8e2.firebaseapp.com",
  projectId: "fario-ba8e2",
  storageBucket: "fario-ba8e2.firebasestorage.app",
  messagingSenderId: "373777727980",
  appId: "1:373777727980:web:38d69d629e83614fb300c9"
};

firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();
const auth = firebase.auth();

// ========== АВТОЗАПОЛНЕНИЕ КОЛЛЕКЦИЙ ==========
async function seedCollection(collectionName, startId, endId) {
  const snap = await db.collection(collectionName).limit(1).get();
  if (!snap.empty) return;

  console.log(`Заполняю ${collectionName}: ${startId}–${endId}`);
  const batch = db.batch();
  for (let id = startId; id <= endId; id++) {
    const docRef = db.collection(collectionName).doc(`${collectionName}_${id}`);
    batch.set(docRef, {
      modelId: String(id),
      order: id,
      name: (collectionName === 'cars' ? 'Машина ' : 'Скин ') + id,
      category: 'Гражданский',
      photoUrl: '',
      file1Url: '',
      file2Url: ''
    });
  }
  await batch.commit();
  console.log(`${collectionName} заполнено`);
}

// ========== АВТОРИЗАЦИЯ ==========
async function doLogin() {
  const email = document.getElementById('loginEmail').value.trim();
  const pass = document.getElementById('loginPass').value;
  const err = document.getElementById('loginError');
  err.textContent = '';
  try {
    await auth.signInWithEmailAndPassword(email, pass);
  } catch (e) {
    err.textContent = 'Ошибка: ' + e.message;
  }
}

auth.onAuthStateChanged(async user => {
  if (user) {
    document.getElementById('loginScreen').style.display = 'none';
    document.getElementById('panel').style.display = 'block';
    document.getElementById('sidebar').classList.add('open');
    document.getElementById('mainContent').classList.add('sidebar-open');

    await seedCollection('cars', 400, 611);
    await seedCollection('skins', 1, 311);

    switchSection('cars');
  } else {
    document.getElementById('loginScreen').style.display = 'flex';
    document.getElementById('panel').style.display = 'none';
  }
});

// ========== ПАНЕЛЬ ==========
function toggleSidebar() {
  document.getElementById('sidebar').classList.toggle('open');
  document.getElementById('mainContent').classList.toggle('sidebar-open');
}

const CATEGORIES = ['УМВД','ГИБДД','ФСБ','ВП','СМП','Армия','МЧС','Пра-во','ОПГ','Гражданский','Рабочий'];
const CATEGORY_COLORS = {
  'УМВД':'#1e3a8a', 'ГИБДД':'#2563eb', 'ФСБ':'#0f766e', 'ВП':'#4b5563',
  'СМП':'#dc2626', 'Армия':'#4d7c0f', 'МЧС':'#ea580c', 'Пра-во':'#7c3aed',
  'ОПГ':'#7f1d1d', 'Гражданский':'#6b7280', 'Рабочий':'#a16207'
};
const STATUSES = ['ГОТОВО','НА ВЫПОЛНЕНИИ','НЕ ГОТОВО','УДАЛЕНО','ОТКАЗАНО','ОДОБРЕНО','ТЕХ.РАБОТЫ'];

function switchSection(name) {
  document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
  document.querySelector(`.nav-btn[data-section="${name}"]`)?.classList.add('active');
  const titles = { cars:'ID Машин', skins:'ID Скинов', archive:'Архив', checklist:'Чек-лист', updates:'Обновления' };
  document.getElementById('sectionTitle').textContent = titles[name];
  renderSection(name);
}

// ========== ОПРЕДЕЛЕНИЕ СЕРВИСА ССЫЛКИ ==========
function detectService(url) {
  if (!url) return { name:'—', color:'#555' };
  const u = url.toLowerCase();
  if (u.includes('vk.com') || u.includes('vk.ru')) return { name:'ВК', color:'#4a76a8' };
  if (u.includes('t.me') || u.includes('telegram.me')) return { name:'TG', color:'#229ed9' };
  if (u.includes('disk.yandex') || u.includes('yadi.sk')) return { name:'ЯД', color:'#fc3f1d' };
  return { name:'Ссылка', color:'#2a9d8f' };
}

function linkBadge(url, label) {
  const s = detectService(url);
  return `<a href="${url}" target="_blank" class="link-badge" style="background:${s.color}">${label || s.name}</a>`;
}

// ========== РЕНДЕР РАЗДЕЛОВ ==========
async function renderSection(name) {
  const body = document.getElementById('sectionBody');
  body.innerHTML = '<p>Загрузка...</p>';

  if (name === 'cars' || name === 'skins') {
    const total = name === 'cars' ? 212 : 311;
    const snap = await db.collection(name).orderBy('order').get();
    const docs = snap.docs;
    let html = '<div class="grid-table">';
    for (let i = 0; i < total; i++) {
      const doc = docs[i];
      const d = doc ? doc.data() : {};
      const links = [d.photoUrl, d.file1Url, d.file2Url].filter(Boolean);
      let badges = '';
      links.forEach((url, idx) => { badges += linkBadge(url, idx === 0 ? 'Фото' : 'Файл ' + idx); });
      const docId = doc ? doc.id : `cell_${i}`;

      const catColor = CATEGORY_COLORS[d.category] || '#555';
      const catBadge = d.category
        ? `<span style="display:inline-block;padding:2px 6px;border-radius:4px;background:${catColor};color:#fff;font-size:9px;font-weight:600;">${d.category}</span>`
        : '';

      html += `<div class="cell">
        <strong style="font-size:14px;">${d.modelId || '—'}</strong>
        <div style="font-size:10px;color:#bbb;line-height:1.2;">${d.name || ''}</div>
        ${catBadge}
        <button onclick="openEdit('${name}','${docId}')">ИЗМЕНИТЬ</button>
        <div style="display:flex;flex-wrap:wrap;gap:2px;justify-content:center;">${badges}</div>
      </div>`;
    }
    html += '</div>';
    body.innerHTML = html;
    return;
  }

  if (name === 'archive') {
    const snap = await db.collection('archive').get();
    let html = '<button class="btn-green" onclick="openEdit(\'archive\',null)">+ Добавить файл</button>';
    snap.forEach(d => {
      const v = d.data();
      const badge = v.fileUrl ? linkBadge(v.fileUrl, detectService(v.fileUrl).name) : '';
      html += `<div class="list-item">
        <span>${v.fileName || 'файл'} <small style="color:#888">${v.note || ''}</small></span>
        <div class="actions">${badge}<button class="btn-red" onclick="openEdit('archive','${d.id}')">ИЗМЕНИТЬ</button></div>
      </div>`;
    });
    body.innerHTML = html;
    return;
  }

  if (name === 'checklist') {
    const snap = await db.collection('checklist').orderBy('createdAt','desc').get();
    const colors = { 'ГОТОВО':'#2a9d8f','НА ВЫПОЛНЕНИИ':'#e9c46a','НЕ ГОТОВО':'#e63946','УДАЛЕНО':'#666','ОТКАЗАНО':'#b56576','ОДОБРЕНО':'#264653','ТЕХ.РАБОТЫ':'#f4a261' };
    let html = '<button class="btn-green" onclick="openEdit(\'checklist\',null)">+ Добавить цель</button>';
    snap.forEach(d => {
      const v = d.data();
      html += `<div class="list-item">
        <span>${v.goal} <span style="color:${colors[v.status]||'#aaa'};font-size:12px;">[${v.status}]</span></span>
        <div class="actions"><button class="btn-red" onclick="openEdit('checklist','${d.id}')">ИЗМЕНИТЬ</button></div>
      </div>`;
    });
    body.innerHTML = html;
    return;
  }

  if (name === 'updates') {
    const snap = await db.collection('updates').orderBy('pageNumber').get();
    let html = '<button class="btn-green" onclick="openEdit(\'updates\',null)">+ Добавить страницу</button>';
    snap.forEach(d => {
      const v = d.data();
      html += `<div class="list-item" style="flex-direction:column;align-items:flex-start;gap:8px;">
        <strong>Стр. ${v.pageNumber} — ${v.versionName}</strong>
        <div style="color:#bbb;font-size:13px;white-space:pre-wrap;">${v.content || ''}</div>
        <button class="btn-red" onclick="openEdit('updates','${d.id}')">РЕДАКТИРОВАТЬ</button>
      </div>`;
    });
    body.innerHTML = html;
  }
}

// ========== МОДАЛКА ==========
let modalCtx = { collection: '', docId: null };

async function openEdit(collection, docId) {
  modalCtx = { collection, docId };
  const overlay = document.getElementById('modalOverlay');
  const fields = document.getElementById('modalFields');
  const title = document.getElementById('modalTitle');
  overlay.classList.add('open');

  let ex = {};
  if (docId && !docId.startsWith('cell_')) {
    const doc = await db.collection(collection).doc(docId).get();
    if (doc.exists) ex = doc.data();
  }

  if (collection === 'cars' || collection === 'skins') {
    title.textContent = (collection === 'cars' ? 'Машина' : 'Скин') + ' — ' + (ex.modelId || 'новая');
    fields.innerHTML = `
      <label>Название</label>
      <input id="m_name" value="${ex.name || ''}">
      <label>ID модели (3 цифры)</label>
      <input id="m_modelId" maxlength="3" value="${ex.modelId || ''}">
      <label>Категория</label>
      <select id="m_category">${CATEGORIES.map(c => `<option ${ex.category===c?'selected':''}>${c}</option>`).join('')}</select>
      <label>Ссылка на фото (ВК / TG / ЯД)</label>
      <input id="m_photoUrl" placeholder="https://..." value="${ex.photoUrl || ''}">
      <label>Ссылка на файл 1</label>
      <input id="m_file1Url" placeholder="https://..." value="${ex.file1Url || ''}">
      <label>Ссылка на файл 2</label>
      <input id="m_file2Url" placeholder="https://..." value="${ex.file2Url || ''}">
    `;
  }

  if (collection === 'archive') {
    title.textContent = 'Архив — ' + (ex.fileName || 'новый');
    fields.innerHTML = `
      <label>Имя файла</label>
      <input id="m_fileName" value="${ex.fileName || ''}">
      <label>Ссылка на файл (ВК / TG / ЯД)</label>
      <input id="m_fileUrl" placeholder="https://..." value="${ex.fileUrl || ''}">
      <label>Текст (до 200 символов)</label>
      <textarea id="m_note" maxlength="200" rows="3">${ex.note || ''}</textarea>
    `;
  }

  if (collection === 'checklist') {
    title.textContent = 'Цель';
    fields.innerHTML = `
      <label>Название цели</label>
      <input id="m_goal" value="${ex.goal || ''}">
      <label>Статус</label>
      <select id="m_status">${STATUSES.map(s => `<option ${ex.status===s?'selected':''}>${s}</option>`).join('')}</select>
    `;
  }

  if (collection === 'updates') {
    title.textContent = 'Страница обновления';
    fields.innerHTML = `
      <label>Номер страницы</label>
      <input id="m_pageNumber" type="number" value="${ex.pageNumber || ''}">
      <label>Название версии</label>
      <input id="m_versionName" value="${ex.versionName || ''}">
      <label>Текст страницы</label>
      <textarea id="m_content" rows="8">${ex.content || ''}</textarea>
    `;
  }
}

function closeModal() {
  document.getElementById('modalOverlay').classList.remove('open');
}

async function saveModal() {
  const { collection, docId } = modalCtx;
  let data = {};

  if (collection === 'cars' || collection === 'skins') {
    const modelId = document.getElementById('m_modelId').value.trim();
    if (!/^\d{3}$/.test(modelId)) { alert('ID модели должен быть из 3 цифр'); return; }
    data = {
      modelId,
      order: parseInt(modelId),
      name: document.getElementById('m_name').value.trim(),
      category: document.getElementById('m_category').value,
      photoUrl: document.getElementById('m_photoUrl').value.trim(),
      file1Url: document.getElementById('m_file1Url').value.trim(),
      file2Url: document.getElementById('m_file2Url').value.trim()
    };
  }

  if (collection === 'archive') {
    data = {
      fileName: document.getElementById('m_fileName').value.trim(),
      fileUrl: document.getElementById('m_fileUrl').value.trim(),
      note: document.getElementById('m_note').value.trim()
    };
  }

  if (collection === 'checklist') {
    data = {
      goal: document.getElementById('m_goal').value.trim(),
      status: document.getElementById('m_status').value,
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    };
  }

  if (collection === 'updates') {
    data = {
      pageNumber: parseInt(document.getElementById('m_pageNumber').value) || 0,
      versionName: document.getElementById('m_versionName').value.trim(),
      content: document.getElementById('m_content').value,
      updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    };
  }

  const id = (docId && !docId.startsWith('cell_')) ? docId : collection + '_' + Date.now();
  await db.collection(collection).doc(id).set(data, { merge: true });
  closeModal();
  renderSection(collection);
}
