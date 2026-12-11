
const API = '/api';

let albums = [];
let photos = [];
let activeAlbum = 'all';
let isAdmin = false;

const albumList = document.getElementById('albumList');
const photoGallery = document.getElementById('photoGallery');
const adminModal = document.getElementById('adminModal');
const loginForm = document.getElementById('loginForm');
const loginMessage = document.getElementById('loginMessage');
const adminButton = document.getElementById('adminBtn');

adminButton.addEventListener('click', () => {
  adminModal.classList.add('show');
});

document.getElementById('closeAdmin').addEventListener('click', () => {
  adminModal.classList.remove('show');
});

adminModal.addEventListener('click', event => {
  if (event.target === adminModal) adminModal.classList.remove('show');
});

async function loadAlbums() {
  try {
    const response = await fetch(`${API}/albums`);
    if (!response.ok) throw new Error();

    albums = await response.json();
    renderAlbums();
    await loadPhotos();
  } catch {
    photoGallery.innerHTML =
      '<div class="empty-gallery">Our memories will appear here soon.</div>';
  }
}

function renderAlbums() {
  albumList.textContent = '';

  const allButton = document.createElement('button');
  allButton.textContent = 'All Memories';
  allButton.className = activeAlbum === 'all' ? 'active' : '';
  allButton.onclick = () => selectAlbum('all');
  albumList.appendChild(allButton);

  albums.forEach(album => {
    const wrapper = document.createElement('div');
    wrapper.className = 'album-item';

    const button = document.createElement('button');
    button.textContent = album.name;
    button.className =
      String(activeAlbum) === String(album.id) ? 'active' : '';
    button.onclick = () => selectAlbum(album.id);
    wrapper.appendChild(button);

    if (isAdmin) {
      const remove = document.createElement('button');
      remove.textContent = '×';
      remove.className = 'delete-album';
      remove.title = 'Delete album';
      remove.onclick = () => deleteAlbum(album.id, album.name);
      wrapper.appendChild(remove);
    }

    albumList.appendChild(wrapper);
  });
}

function selectAlbum(id) {
  activeAlbum = id;
  renderAlbums();
  loadPhotos();
}

async function loadPhotos() {
  try {
    const url = activeAlbum === 'all'
      ? `${API}/photos`
      : `${API}/photos?album_id=${encodeURIComponent(activeAlbum)}`;

    const response = await fetch(url);
    if (!response.ok) throw new Error();

    photos = await response.json();
    renderPhotos();
  } catch {
    photoGallery.innerHTML =
      '<div class="empty-gallery">Gallery will be available soon.</div>';
  }
}

function renderPhotos() {
  photoGallery.textContent = '';

  if (!photos.length) {
    photoGallery.innerHTML =
      '<div class="empty-gallery">No photos in this album yet.</div>';
    return;
  }

  photos.forEach(photo => {
    const card = document.createElement('div');
    card.className = 'photo-card';

    const image = document.createElement('img');
    image.src = `${API}/image/${encodeURIComponent(photo.id)}`;
    image.alt = photo.caption || 'Shusan and Akriti memory';
    image.loading = 'lazy';
    image.tabIndex = 0;
    image.setAttribute('role', 'button');
    image.addEventListener('click', () => openPhotoViewer(photos.indexOf(photo)));
    image.addEventListener('keydown', event => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        openPhotoViewer(photos.indexOf(photo));
      }
    });

    const caption = document.createElement('p');
    caption.textContent = photo.caption || 'A special memory';

    card.append(image, caption);

    if (isAdmin) {
      const actions = document.createElement('div');
      actions.className = 'photo-admin-actions';

      const rename = document.createElement('button');
      rename.className = 'rename-photo';
      rename.textContent = 'Rename';
      rename.onclick = () => renamePhoto(photo.id, photo.caption || '');
      actions.appendChild(rename);

      const remove = document.createElement('button');
      remove.className = 'delete-photo';
      remove.textContent = 'Delete photo';
      remove.onclick = () => deletePhoto(photo.id);
      actions.appendChild(remove);
      card.appendChild(actions);
    }

    photoGallery.appendChild(card);
  });
}

function showAdminPanel() {
  let panel = document.getElementById('adminPanel');

  if (!panel) {
    panel = document.createElement('div');
    panel.id = 'adminPanel';
    panel.className = 'admin-panel';

    panel.innerHTML = `
      <h3>Manage Our Memories</h3>

      <form id="createAlbumForm" class="admin-form">
        <h4>Create destination / event album</h4>
        <input id="newAlbumName" maxlength="100"
          placeholder="Album name (e.g. Pokhara Trip)" required>
        <input id="newAlbumDescription" maxlength="500"
          placeholder="Short description (optional)">
        <button type="submit">Create Album</button>
      </form>

      <form id="contactDetailsForm" class="admin-form">
        <h4>Personal contact details</h4>
        <p class="admin-note">These details are visible to every website visitor. Leave a field blank if you do not want to show it.</p>
        <h4>Shusan Gautam</h4>
        <input id="shusanPhone" type="tel" maxlength="40" placeholder="Phone number">
        <input id="shusanEmail" type="email" maxlength="120" placeholder="Email address">
        <input id="shusanWhatsapp" type="tel" maxlength="40" placeholder="WhatsApp phone number (e.g. 98XXXXXXXX)">
        <input id="shusanSocial" type="url" maxlength="300" placeholder="Social media link (optional)">
        <h4>Akriti Sapkota</h4>
        <input id="akritiPhone" type="tel" maxlength="40" placeholder="Phone number">
        <input id="akritiEmail" type="email" maxlength="120" placeholder="Email address">
        <input id="akritiWhatsapp" type="tel" maxlength="40" placeholder="WhatsApp phone number (e.g. 98XXXXXXXX)">
        <input id="akritiSocial" type="url" maxlength="300" placeholder="Social media link (optional)">
        <button type="submit">Save Contact Details</button>
      </form>

      <form id="uploadPhotoForm" class="admin-form">
        <h4>Upload a photo</h4>
        <select id="uploadAlbum" required></select>
        <input id="photoFile" type="file" accept="image/*" multiple required>
        <div id="selectedPhotoNames" class="selected-photo-names"></div>
        <p class="admin-note">Select multiple photos, then edit each photo name/caption below before uploading.</p>
        <button type="submit">Upload Photo</button>
      </form>

      <p id="adminStatus" role="status"></p>
      <button type="button" id="logoutButton" class="logout-button">Logout</button>
    `;

    document.querySelector('.modal-content').appendChild(panel);

    document.getElementById('createAlbumForm')
      .addEventListener('submit', createAlbum);
    document.getElementById('contactDetailsForm')
      .addEventListener('submit', saveContactDetails);

    document.getElementById('uploadPhotoForm')
      .addEventListener('submit', uploadPhoto);
    document.getElementById('photoFile')
      .addEventListener('change', showSelectedPhotoNames);

    document.getElementById('logoutButton')
      .addEventListener('click', logoutAdmin);
  }

  panel.hidden = false;
  loginForm.hidden = true;
  adminButton.textContent = 'Admin Panel';
  fillAlbumSelect();
  loadContactDetails(true);
}

function fillAlbumSelect() {
  const select = document.getElementById('uploadAlbum');
  if (!select) return;

  select.textContent = '';

  albums.forEach(album => {
    const option = document.createElement('option');
    option.value = album.id;
    option.textContent = album.name;
    select.appendChild(option);
  });
}

async function createAlbum(event) {
  event.preventDefault();

  const status = document.getElementById('adminStatus');

  try {
    const response = await fetch(`${API}/albums`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: document.getElementById('newAlbumName').value.trim(),
        description: document.getElementById('newAlbumDescription').value.trim()
      })
    });

    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'Album creation failed');

    event.target.reset();
    status.textContent = 'Album created successfully.';
    await loadAlbums();
    fillAlbumSelect();
  } catch (error) {
    status.textContent = error.message;
  }
}

async function convertToWebP(file) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 2000 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');

  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);

  canvas.getContext('2d').drawImage(
    bitmap, 0, 0, canvas.width, canvas.height
  );
  bitmap.close();

  let quality = 0.82;
  let blob;

  do {
    blob = await new Promise(resolve =>
      canvas.toBlob(resolve, 'image/webp', quality)
    );
    quality -= 0.1;
  } while (blob && blob.size > 1700000 && quality >= 0.4);

  if (!blob || blob.size > 1800000) {
    throw new Error('Photo too large. Choose another photo.');
  }

  return new File([blob], 'memory.webp', { type: 'image/webp' });
}

function showSelectedPhotoNames() {
  const files = Array.from(document.getElementById('photoFile').files || []);
  const container = document.getElementById('selectedPhotoNames');
  container.textContent = '';
  files.forEach((file, index) => {
    const row = document.createElement('label'); row.className = 'selected-photo-row';
    const filename = document.createElement('span'); filename.textContent = file.name;
    const caption = document.createElement('input'); caption.type = 'text';
    caption.maxLength = 200; caption.placeholder = 'Photo name / caption';
    caption.value = file.name.replace(/\.[^.]+$/, '').slice(0, 200);
    caption.dataset.photoCaptionIndex = String(index);
    row.append(filename, caption); container.appendChild(row);
  });
}

async function uploadPhoto(event) {
  event.preventDefault();
  const status = document.getElementById('adminStatus');
  const files = Array.from(document.getElementById('photoFile').files || []);
  const albumId = document.getElementById('uploadAlbum').value;
  const captions = Array.from(document.querySelectorAll('[data-photo-caption-index]')).map(input => input.value.trim());
  if (!files.length) { status.textContent = 'Please select one or more photos.'; return; }
  let uploaded = 0; const failed = [];
  for (let index = 0; index < files.length; index++) {
    const file = files[index];
    status.textContent = `Preparing photo ${index + 1} of ${files.length}: ${file.name}`;
    try {
      const webp = await convertToWebP(file); const data = new FormData();
      data.append('album_id', albumId);
      data.append('caption', (captions[index] || file.name).slice(0, 200));
      data.append('image', webp);
      status.textContent = `Uploading photo ${index + 1} of ${files.length}...`;
      const response = await fetch(`${API}/photos`, { method: 'POST', body: data });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Upload failed');
      uploaded++;
    } catch (error) { failed.push(`${file.name}: ${error.message}`); }
  }
  event.target.reset(); document.getElementById('selectedPhotoNames').textContent = '';
  activeAlbum = 'all'; await loadAlbums();
  status.textContent = failed.length ? `${uploaded} of ${files.length} photos uploaded. Failed: ${failed.join(' | ')}` : `All ${uploaded} photos uploaded successfully.`;
}
let viewerIndex = 0;
let slideshowTimer = null;
function ensurePhotoViewer() {
  let viewer = document.getElementById('photoViewer'); if (viewer) return viewer;
  viewer = document.createElement('div'); viewer.id = 'photoViewer'; viewer.className = 'photo-viewer';
  viewer.setAttribute('role','dialog'); viewer.setAttribute('aria-modal','true');
  viewer.innerHTML = `<button class="viewer-close" aria-label="Close">×</button><button class="viewer-prev" aria-label="Previous">‹</button><figure><img class="viewer-image" alt=""><figcaption class="viewer-caption"></figcaption></figure><button class="viewer-next" aria-label="Next">›</button><div class="viewer-toolbar"><span class="viewer-counter"></span><button class="viewer-slideshow">Start slideshow</button></div>`;
  document.body.appendChild(viewer);
  viewer.querySelector('.viewer-close').onclick=closePhotoViewer;
  viewer.querySelector('.viewer-prev').onclick=()=>changeViewerPhoto(-1);
  viewer.querySelector('.viewer-next').onclick=()=>changeViewerPhoto(1);
  viewer.querySelector('.viewer-slideshow').onclick=toggleSlideshow;
  viewer.addEventListener('click',e=>{if(e.target===viewer)closePhotoViewer();}); return viewer;
}
function openPhotoViewer(index) { if(!photos.length)return; viewerIndex=Math.max(0,Math.min(index,photos.length-1)); const v=ensurePhotoViewer(); v.classList.add('show'); document.body.classList.add('viewer-open'); updatePhotoViewer(); }
function updatePhotoViewer() { const v=document.getElementById('photoViewer'); if(!v||!photos.length)return; const p=photos[viewerIndex]; v.querySelector('.viewer-image').src=`${API}/image/${encodeURIComponent(p.id)}`; v.querySelector('.viewer-caption').textContent=p.caption||'A special memory'; v.querySelector('.viewer-counter').textContent=`${viewerIndex+1} / ${photos.length}`; v.querySelector('.viewer-prev').disabled=photos.length<2; v.querySelector('.viewer-next').disabled=photos.length<2; }
function changeViewerPhoto(n) { if(!photos.length)return; viewerIndex=(viewerIndex+n+photos.length)%photos.length; updatePhotoViewer(); }
function toggleSlideshow() { const b=document.querySelector('.viewer-slideshow'); if(slideshowTimer){clearInterval(slideshowTimer);slideshowTimer=null;b.textContent='Start slideshow';}else if(photos.length>1){b.textContent='Pause slideshow';slideshowTimer=setInterval(()=>changeViewerPhoto(1),3000);} }
function closePhotoViewer() { const v=document.getElementById('photoViewer'); if(!v)return; if(slideshowTimer)clearInterval(slideshowTimer);slideshowTimer=null;v.classList.remove('show');document.body.classList.remove('viewer-open');v.querySelector('.viewer-slideshow').textContent='Start slideshow'; }
document.addEventListener('keydown',e=>{const v=document.getElementById('photoViewer');if(!v||!v.classList.contains('show'))return;if(e.key==='Escape')closePhotoViewer();if(e.key==='ArrowLeft')changeViewerPhoto(-1);if(e.key==='ArrowRight')changeViewerPhoto(1);});
async function renamePhoto(id, currentCaption) {
  const caption = prompt('Enter a new photo name / caption:', currentCaption);
  if (caption === null) return;
  const cleanCaption = caption.trim();
  if (!cleanCaption) {
    alert('Photo name cannot be empty.');
    return;
  }
  try {
    const response = await fetch(`${API}/photos/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ caption: cleanCaption })
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'Rename failed');
    await loadPhotos();
  } catch (error) {
    alert(error.message);
  }
}

async function deletePhoto(id) {
  if (!confirm('Delete this photo permanently?')) return;

  try {
    const response = await fetch(`${API}/photos/${id}`, {
      method: 'DELETE'
    });

    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'Delete failed');

    await loadPhotos();
  } catch (error) {
    alert(error.message);
  }
}

async function deleteAlbum(id, name) {
  if (!confirm(`Delete "${name}" and all photos inside it?`)) return;

  try {
    const response = await fetch(`${API}/albums/${id}`, {
      method: 'DELETE'
    });

    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'Album delete failed');

    if (String(activeAlbum) === String(id)) activeAlbum = 'all';

    await loadAlbums();
    fillAlbumSelect();

    document.getElementById('adminStatus').textContent =
      'Album and its photos deleted.';
  } catch (error) {
    alert(error.message);
  }
}

async function logoutAdmin() {
  await fetch(`${API}/logout`, { method: 'POST' });

  isAdmin = false;
  document.getElementById('adminPanel').hidden = true;
  loginForm.hidden = false;
  adminButton.textContent = 'Admin Login';
  adminModal.classList.remove('show');

  renderAlbums();
  renderPhotos();
}

loginForm.addEventListener('submit', async event => {
  event.preventDefault();

  const password = document.getElementById('adminPassword').value;

  try {
    const response = await fetch(`${API}/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password })
    });

    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'Login failed');

    isAdmin = true;
    document.getElementById('adminPassword').value = '';
    loginMessage.textContent = '';

    showAdminPanel();
    renderAlbums();
    renderPhotos();
  } catch (error) {
    loginMessage.textContent = error.message;
  }
});

async function checkAdminSession() {
  try {
    const response = await fetch(`${API}/session`, {
      cache: 'no-store'
    });

    const result = await response.json();
    isAdmin = response.ok && result.authenticated === true;

    if (isAdmin) showAdminPanel();
  } catch {
    isAdmin = false;
  }

  renderAlbums();
  renderPhotos();
}

async function startApp() {
  await loadAlbums();
  await loadContactDetails(false);
  await checkAdminSession();
}

startApp();


// Public contact details are stored in D1 and editable only by an authenticated admin.
function contactLink(label, value, href) {
  if (!value) return null;
  const a = document.createElement('a');
  a.textContent = label;
  a.href = href;
  if (href.startsWith('http')) { a.target = '_blank'; a.rel = 'noopener noreferrer'; }
  return a;
}

function renderContactDetails(data) {
  const root = document.getElementById('contactCards');
  if (!root) return;
  root.textContent = '';
  const people = [
    { name: 'Shusan Gautam', details: data.shusan || {} },
    { name: 'Akriti Sapkota', details: data.akriti || {} }
  ];
  let shown = 0;
  people.forEach(person => {
    const d = person.details;
    const card = document.createElement('article'); card.className = 'contact-card';
    const heading = document.createElement('h3'); heading.textContent = person.name; card.appendChild(heading);
    const links = document.createElement('div'); links.className = 'contact-links';
    if (d.phone) links.appendChild(contactLink(d.phone, d.phone, 'tel:' + d.phone.replace(/[^+\\d]/g, '')));
    if (d.email) links.appendChild(contactLink(d.email, d.email, 'mailto:' + d.email));
    if (d.whatsapp) { const waNumber = d.whatsapp.replace(/[^0-9]/g, ''); const waInternational = waNumber.startsWith('977') ? waNumber : (waNumber.length === 10 && waNumber.startsWith('9') ? '977' + waNumber : waNumber); if (waInternational.length >= 7 && waInternational.length <= 15) links.appendChild(contactLink('WhatsApp', 'Chat on WhatsApp', 'https://wa.me/' + waInternational)); }
    if (d.social) links.appendChild(contactLink('Social profile', d.social, d.social));
    if (links.children.length) { card.appendChild(links); root.appendChild(card); shown++; }
  });
  if (!shown) { const p = document.createElement('p'); p.className = 'contact-empty'; p.textContent = 'Contact details will appear here soon.'; root.appendChild(p); }
}

async function loadContactDetails(fillAdminForm) {
  try {
    const response = await fetch(`${API}/contact`, { cache: 'no-store' });
    if (!response.ok) throw new Error('Could not load contact details');
    const data = await response.json();
    renderContactDetails(data);
    if (fillAdminForm) {
      const values = {
        shusanPhone: data.shusan?.phone, shusanEmail: data.shusan?.email,
        shusanWhatsapp: data.shusan?.whatsapp, shusanSocial: data.shusan?.social,
        akritiPhone: data.akriti?.phone, akritiEmail: data.akriti?.email,
        akritiWhatsapp: data.akriti?.whatsapp, akritiSocial: data.akriti?.social
      };
      Object.entries(values).forEach(([id, value]) => { const el = document.getElementById(id); if (el) el.value = value || ''; });
    }
  } catch (error) {
    const root = document.getElementById('contactCards');
    if (root && !root.children.length) root.textContent = 'Contact details are not available right now.';
  }
}

async function saveContactDetails(event) {
  event.preventDefault();
  const status = document.getElementById('adminStatus');
  const value = id => document.getElementById(id).value.trim();
  const payload = {
    shusan: { phone: value('shusanPhone'), email: value('shusanEmail'), whatsapp: value('shusanWhatsapp'), social: value('shusanSocial') },
    akriti: { phone: value('akritiPhone'), email: value('akritiEmail'), whatsapp: value('akritiWhatsapp'), social: value('akritiSocial') }
  };
  try {
    const response = await fetch(`${API}/contact`, {
      method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload)
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'Could not save contact details');
    renderContactDetails(payload);
    status.textContent = 'Personal contact details saved successfully.';
  } catch (error) { status.textContent = error.message; }
}
