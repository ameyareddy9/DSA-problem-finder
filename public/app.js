const searchInput = document.getElementById('searchInput');
const difficultyFilter = document.getElementById('difficultyFilter');
const tagFilter = document.getElementById('tagFilter');
const problemsBody = document.getElementById('problemsBody');
const emptyMsg = document.getElementById('emptyMsg');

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

async function loadProblems() {
  const params = new URLSearchParams();
  if (searchInput.value.trim()) params.set('search', searchInput.value.trim());
  if (difficultyFilter.value) params.set('difficulty', difficultyFilter.value);
  if (tagFilter.value) params.set('tag', tagFilter.value);

  const res = await fetch(`/api/problems?${params.toString()}`);
  const problems = await res.json();

  problemsBody.innerHTML = '';

  if (problems.length === 0) {
    emptyMsg.classList.remove('hidden');
    return;
  }
  emptyMsg.classList.add('hidden');

  problems.forEach((p) => {
    const tr = document.createElement('tr');
    const tagsHtml = p.tags
      .map((t) => `<span class="tag">${t}</span>`)
      .join('');

    tr.innerHTML = `
      <td><a href="${p.url}" target="_blank" rel="noopener noreferrer">${p.title}</a></td>
      <td>${p.platform}</td>
      <td>${p.difficulty}</td>
      <td>${tagsHtml}</td>
    `;
    problemsBody.appendChild(tr);
  });
}

searchInput.addEventListener('input', loadProblems);
difficultyFilter.addEventListener('change', loadProblems);
tagFilter.addEventListener('change', loadProblems);

loadTags();
loadProblems();
