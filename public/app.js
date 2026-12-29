const showTagsToggle = document.getElementById('showTagsToggle');
const tagsHeader = document.querySelector('th.col-tags');
const randomBtn = document.getElementById('randomBtn');
let currentProblems = [];

const searchInput = document.getElementById('searchInput');
const difficultyFilter = document.getElementById('difficultyFilter');
const tagFilter = document.getElementById('tagFilter');
const problemsBody = document.getElementById('problemsBody');
const emptyMsg = document.getElementById('emptyMsg');

const authForm = document.getElementById('authForm');
const usernameInput = document.getElementById('usernameInput');
const passwordInput = document.getElementById('passwordInput');
const signupBtn = document.getElementById('signupBtn');
const userBar = document.getElementById('userBar');
const welcomeText = document.getElementById('welcomeText');
const logoutBtn = document.getElementById('logoutBtn');
const authError = document.getElementById('authError');

let currentUser = null;

function updateAuthUI() {
  authError.textContent = '';
  if (currentUser) {
    authForm.classList.add('hidden');
    userBar.classList.remove('hidden');
    welcomeText.textContent = currentUser.username;
  } else {
    authForm.classList.remove('hidden');
    userBar.classList.add('hidden');
    welcomeText.textContent = '';
  }
}

async function checkSession() {
  const res = await fetch('/api/me');
  const data = await res.json();
  currentUser = data.user;
  updateAuthUI();
}

async function handleAuth(endpoint) {
  authError.textContent = '';
  const username = usernameInput.value.trim();
  const password = passwordInput.value;

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });

  const data = await res.json();
  if (!res.ok) {
    authError.textContent = data.error || 'Authentication failed.';
    return;
  }

  currentUser = data.user;
  usernameInput.value = '';
  passwordInput.value = '';
  updateAuthUI();
  loadProblems();
}

authForm.addEventListener('submit', (e) => {
  e.preventDefault();
  handleAuth('/api/login');
});

signupBtn.addEventListener('click', () => {
  handleAuth('/api/signup');
});

logoutBtn.addEventListener('click', async () => {
  await fetch('/api/logout', { method: 'POST' });
  currentUser = null;
  updateAuthUI();
  loadProblems();
});

async function loadTags() {
  const res = await fetch('/api/tags');
  const tags = await res.json();

  tags.forEach((tag) => {
    const option = document.createElement('option');
    option.value = tag.name;
    option.textContent = tag.name;
    tagFilter.appendChild(option);
  });
}

async function toggleSolved(problemId, checkbox, tr) {
  if (!currentUser) {
    checkbox.checked = false;
    authError.textContent = 'Log in to save progress.';
    return;
  }

  const res = await fetch(`/api/problems/${problemId}/toggle`, {
    method: 'POST',
  });

  if (!res.ok) {
    checkbox.checked = !checkbox.checked;
    return;
  }

  const data = await res.json();
  checkbox.checked = data.solved;
  tr.classList.toggle('solved', data.solved);
}

async function loadProblems() {
  const params = new URLSearchParams();
  if (searchInput.value.trim()) params.set('search', searchInput.value.trim());
  if (difficultyFilter.value) params.set('difficulty', difficultyFilter.value);
  if (tagFilter.value) params.set('tag', tagFilter.value);

  const res = await fetch(`/api/problems?${params.toString()}`);
  const problems = await res.json();
  currentProblems = problems;

  problemsBody.innerHTML = '';

  if (problems.length === 0) {
    emptyMsg.classList.remove('hidden');
    return;
  }
  emptyMsg.classList.add('hidden');

  const tagsColClass = showTagsToggle.checked ? 'col-tags' : 'col-tags hidden-col';

  problems.forEach((p) => {
    const tr = document.createElement('tr');
    if (p.solved) tr.classList.add('solved');

    const tagsHtml = p.tags
      .map((t) => `<span class="tag">${t}</span>`)
      .join('');

    tr.innerHTML = `
      <td class="col-solved">
        <input type="checkbox" ${p.solved ? 'checked' : ''} />
      </td>
      <td><a href="${p.url}" target="_blank" rel="noopener noreferrer">${p.title}</a></td>
      <td>${p.platform}</td>
      <td>${p.difficulty}</td>
      <td class="${tagsColClass}">${tagsHtml}</td>
    `;

    const checkbox = tr.querySelector('input[type="checkbox"]');
    checkbox.addEventListener('change', () => toggleSolved(p.id, checkbox, tr));

    problemsBody.appendChild(tr);
  });
}

searchInput.addEventListener('input', loadProblems);
difficultyFilter.addEventListener('change', loadProblems);
tagFilter.addEventListener('change', loadProblems);

showTagsToggle.addEventListener('change', () => {
  const hide = !showTagsToggle.checked;
  tagsHeader.classList.toggle('hidden-col', hide);
  document.querySelectorAll('td.col-tags').forEach((td) => {
    td.classList.toggle('hidden-col', hide);
  });
});

randomBtn.addEventListener('click', () => {
  const unsolved = currentProblems.filter((p) => !p.solved);

  if (unsolved.length === 0) {
    authError.textContent = 'No unsolved problems in this filter.';
    return;
  }

  authError.textContent = '';
  const picked = unsolved[Math.floor(Math.random() * unsolved.length)];

  // Clear previous highlight
  document.querySelectorAll('tr.picked-highlight').forEach((row) => {
    row.classList.remove('picked-highlight');
  });

  // Find and highlight the row
  const rows = [...problemsBody.querySelectorAll('tr')];
  const targetIndex = currentProblems.findIndex((p) => p.id === picked.id);
  const targetRow = rows[targetIndex];

  if (targetRow) {
    targetRow.classList.add('picked-highlight');
    targetRow.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
});


(async () => {
  await checkSession();
  await loadTags();
  await loadProblems();
})();
