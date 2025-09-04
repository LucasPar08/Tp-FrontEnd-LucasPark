const $ = (sel, el = document) => el.querySelector(sel);
const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

const form = $('#formItem');
const nameInput = $('#name');
const descInput = $('#desc');
const listEl = $('#list');
const template = $('#itemTemplate');
const searchInput = $('#search');
const clearAllBtn = $('#clearAll');

const LS_KEY = 'lista-nombres-v1';
let items = load() || [];

let clearAllArmed = false;
let clearAllTimer = null;
let clearAllMsgEl = null;

render(items);
wireEvents();

function wireEvents(){
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = nameInput.value.trim();
    let desc = descInput.value.trim();

    if(!name){
      nameInput.focus();
      nameInput.setCustomValidity('El nombre es obligatorio');
      nameInput.reportValidity();
      setTimeout(()=>nameInput.setCustomValidity(''), 1000);
      return;
    }

    // convertir saltos de línea en <br>
    desc = desc.replace(/\n/g, '<br>');

    const item = { id: uid(), name, desc };
    items.unshift(item);
    save(items);
    render(items);
    form.reset();
    nameInput.focus();
  });

  searchInput.addEventListener('input', () => {
    const q = searchInput.value.trim().toLowerCase();
    const filtered = q ? items.filter(i => i.name.toLowerCase().includes(q)) : items;
    render(filtered);
  });

  clearAllBtn.addEventListener('click', () => {
    if (items.length === 0) return;

    if (!clearAllArmed) {
      clearAllArmed = true;
      clearAllMsgEl?.remove();
      clearAllMsgEl = document.createElement('p');
      clearAllMsgEl.className = 'warning';
      clearAllMsgEl.textContent = 'Vuelve a apretar "Eliminar todo" para confirmar';
      clearAllBtn.insertAdjacentElement('afterend', clearAllMsgEl);

      if (clearAllTimer) clearTimeout(clearAllTimer);
      clearAllTimer = setTimeout(() => {
        clearAllArmed = false;
        clearAllMsgEl?.remove();
        clearAllMsgEl = null;
      }, 3500);

      return;
    }

    clearAllArmed = false;
    if (clearAllTimer) clearTimeout(clearAllTimer);
    clearAllMsgEl?.remove();
    clearAllMsgEl = null;

    items = [];
    save(items);
    render(items);
  });

  listEl.addEventListener('click', (e) => {
    const li = e.target.closest('li.item');
    if(!li) return;
    const id = li.dataset.id;

    if(e.target.closest('.delete')){
      const warn = $('.warning', li);
      if(!warn){
        const msg = document.createElement('p');
        msg.className = 'warning';
        msg.textContent = 'Vuelve a apretar eliminar para confirmar';
        li.appendChild(msg);
        setTimeout(() => msg.remove(), 3000);
      } else {
        items = items.filter(i => i.id !== id);
        save(items);
        removeItemEl(li);
      }
      return;
    }

    if(e.target.closest('.edit')){
      enterEditMode(li, id);
      return;
    }
  });

  listEl.addEventListener('submit', (e) => {
    const formEdit = e.target.closest('.edit-form');
    if(!formEdit) return;
    e.preventDefault();

    const li = formEdit.closest('li.item');
    const id = li.dataset.id;
    const nameField = $('.edit-name', formEdit);
    const descField = $('.edit-desc', formEdit);

    const newName = nameField.value.trim();
    let newDesc = descField.value.trim();

    if(!newName){
      nameField.focus();
      nameField.setCustomValidity('El nombre es obligatorio');
      nameField.reportValidity();
      setTimeout(()=>nameField.setCustomValidity(''), 1000);
      return;
    }

    // convertir saltos de línea en <br>
    newDesc = newDesc.replace(/\n/g, '<br>');

    const idx = items.findIndex(i => i.id === id);
    if(idx !== -1){
      items[idx] = { ...items[idx], name: newName, desc: newDesc };
      save(items);
      $('.item-name', li).textContent = newName;
      $('.item-desc', li).innerHTML = newDesc || '—';
      exitEditMode(li);
    }
  });

  listEl.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-cancel]');
    if(!btn) return;
    const li = btn.closest('li.item');
    exitEditMode(li);
  });
}

function render(list){
  listEl.innerHTML = '';
  if(list.length === 0){
    listEl.innerHTML = `<li class="card muted" style="text-align:center;">No hay elementos aún</li>`;
    return;
  }
  const frag = document.createDocumentFragment();
  list.forEach(item => frag.appendChild(renderItem(item)));
  listEl.appendChild(frag);
}

function renderItem(item){
  const li = template.content.firstElementChild.cloneNode(true);
  li.dataset.id = item.id;
  $('.item-name', li).textContent = item.name;
  $('.item-desc', li).innerHTML = item.desc || '—'; // usar innerHTML para que los <br> se apliquen
  $('.edit-name', li).value = item.name;
  $('.edit-desc', li).value = item.desc ? item.desc.replace(/<br>/g, '\n') : '';
  return li;
}

function removeItemEl(li){
  li.style.transition = 'opacity .15s ease, transform .15s ease';
  li.style.opacity = '0';
  li.style.transform = 'scale(.98)';
  setTimeout(() => {
    li.remove();
    if(!listEl.children.length){
      listEl.innerHTML = `<li class="card muted" style="text-align:center;">No hay elementos aún</li>`;
    }
  }, 150);
}

function enterEditMode(li){
  $('.view', li).classList.add('hidden');
  $('.edit-form', li).classList.remove('hidden');
  $('.edit-name', li).focus();
}
function exitEditMode(li){
  $('.edit-form', li).classList.add('hidden');
  $('.view', li).classList.remove('hidden');
}

function save(data){ localStorage.setItem(LS_KEY, JSON.stringify(data)); }
function load(){ try{ return JSON.parse(localStorage.getItem(LS_KEY)); } catch { return null; } }
