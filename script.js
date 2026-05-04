// ---------- DATA MODEL ----------
let applications = [];
let nextId = 1;

// load from localStorage
function loadData() {
  const stored = localStorage.getItem('jobTrackerData');
  if(stored) {
    applications = JSON.parse(stored);
    if(applications.length) nextId = Math.max(...applications.map(app => app.id)) + 1;
    else nextId = 1;
  } else {
    // sample demo data
    applications = [
      { id: 1, jobTitle: "Frontend Intern", company: "Stripe", jobLink: "https://stripe.com/careers", status: "Applied", dateApplied: "2025-03-10", notes: "Sent resume" },
      { id: 2, jobTitle: "Junior Dev", company: "Shopify", jobLink: "https://shopify.com", status: "Interview", dateApplied: "2025-03-05", notes: "HR call" },
      { id: 3, jobTitle: "Software Engineer Intern", company: "Microsoft", jobLink: "https://microsoft.com", status: "Rejected", dateApplied: "2025-02-20", notes: "no response" },
      { id: 4, jobTitle: "Full Stack Intern", company: "Local Startup", jobLink: "", status: "Accepted", dateApplied: "2025-02-28", notes: "Offer received!" },
      { id: 5, jobTitle: "Backend Trainee", company: "AWS", jobLink: "https://aws.amazon.com", status: "Not Applied", dateApplied: "", notes: "prepare CV" }
    ];
    nextId = 6;
  }
  renderAll();
}

function saveToLocal() {
  localStorage.setItem('jobTrackerData', JSON.stringify(applications));
}

// helper stats
function updateStatsAndProgress() {
  const total = applications.length;
  const applied = applications.filter(a => a.status === 'Applied').length;
  const interview = applications.filter(a => a.status === 'Interview').length;
  const rejected = applications.filter(a => a.status === 'Rejected').length;
  const accepted = applications.filter(a => a.status === 'Accepted').length;
  const notApplied = applications.filter(a => a.status === 'Not Applied').length;
  const pending = applied + interview;

  document.getElementById('totalCount').innerText = total;
  document.getElementById('appliedCount').innerText = applied;
  document.getElementById('pendingCount').innerText = pending;
  document.getElementById('rejectedCount').innerText = rejected;
  document.getElementById('acceptedCount').innerText = accepted;

  const totalForWidth = total || 1;
  const widthApplied = (applied / totalForWidth * 100);
  const widthInterview = (interview / totalForWidth * 100);
  const widthRejected = (rejected / totalForWidth * 100);
  const widthAccepted = (accepted / totalForWidth * 100);
  const widthNot = (notApplied / totalForWidth * 100);
  document.getElementById('progressApplied').style.width = widthApplied + '%';
  document.getElementById('progressInterview').style.width = widthInterview + '%';
  document.getElementById('progressRejected').style.width = widthRejected + '%';
  document.getElementById('progressAccepted').style.width = widthAccepted + '%';
  document.getElementById('progressNotApplied').style.width = widthNot + '%';
}

// CRUD helpers
function addApplication(app) {
  applications.push(app);
  saveToLocal();
  renderAll();
}

function updateApplication(id, updatedFields) {
  const index = applications.findIndex(app => app.id === id);
  if(index !== -1) {
    applications[index] = { ...applications[index], ...updatedFields };
    saveToLocal();
    renderAll();
  }
}

function deleteApplication(id) {
  applications = applications.filter(app => app.id !== id);
  saveToLocal();
  renderAll();
}

// render table with filters + search
function renderTable() {
  const filterValue = document.getElementById('filterStatus').value;
  const searchTerm = document.getElementById('searchInput').value.toLowerCase();
  let filtered = applications;
  if(filterValue !== 'all') {
    filtered = filtered.filter(app => app.status === filterValue);
  }
  if(searchTerm !== '') {
    filtered = filtered.filter(app => app.jobTitle.toLowerCase().includes(searchTerm) || app.company.toLowerCase().includes(searchTerm));
  }
  const tbody = document.getElementById('tableBody');
  if(filtered.length === 0) {
    tbody.innerHTML = `<tr><td colspan="6" class="empty-message">✨ No applications match. Add one above!</td></tr>`;
    return;
  }
  tbody.innerHTML = filtered.map(app => `
    <tr>
      <td class="mobile-friendly-td">${escapeHtml(app.jobTitle)}</td>
      <td>${escapeHtml(app.company)}</td>
      <td>${app.jobLink ? `<a href="${escapeHtml(app.jobLink)}" target="_blank" class="job-link"><i class="fas fa-external-link-alt"></i> Link</a>` : '—'}</td>
      <td><span class="status-badge status-${app.status.replace(/ /g, '\\ ')}">${app.status}</span></td>
      <td>${app.dateApplied || '—'}</td>
      <td>
        <button class="btn-icon edit" data-id="${app.id}" title="Edit"><i class="fas fa-edit"></i></button>
        <button class="btn-icon delete" data-id="${app.id}" title="Delete"><i class="fas fa-trash-alt"></i></button>
        <button class="btn-icon update-status" data-id="${app.id}" title="Quick Status"><i class="fas fa-tag"></i></button>
      </td>
    </tr>
  `).join('');

  // attach event listeners for action buttons
  document.querySelectorAll('.edit').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const id = parseInt(btn.dataset.id);
      editApplicationById(id);
    });
  });
  document.querySelectorAll('.delete').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const id = parseInt(btn.dataset.id);
      if(confirm('Remove this application?')) deleteApplication(id);
    });
  });
  document.querySelectorAll('.update-status').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const id = parseInt(btn.dataset.id);
      quickStatusUpdate(id);
    });
  });
}

function quickStatusUpdate(id) {
  const app = applications.find(a => a.id === id);
  if(!app) return;
  const statuses = ['Not Applied', 'Applied', 'Interview', 'Rejected', 'Accepted'];
  let nextIdx = (statuses.indexOf(app.status) + 1) % statuses.length;
  const newStatus = statuses[nextIdx];
  updateApplication(id, { status: newStatus });
}

function editApplicationById(id) {
  const app = applications.find(a => a.id === id);
  if(!app) return;
  document.getElementById('jobTitle').value = app.jobTitle;
  document.getElementById('company').value = app.company;
  document.getElementById('jobLink').value = app.jobLink || '';
  document.getElementById('statusSelect').value = app.status;
  document.getElementById('dateApplied').value = app.dateApplied || '';
  document.getElementById('notes').value = app.notes || '';
  
  const saveBtn = document.getElementById('saveBtn');
  const originalHandler = saveBtn.onclick;
  
  const tempHandler = () => {
    const updated = {
      jobTitle: document.getElementById('jobTitle').value.trim(),
      company: document.getElementById('company').value.trim(),
      jobLink: document.getElementById('jobLink').value.trim(),
      status: document.getElementById('statusSelect').value,
      dateApplied: document.getElementById('dateApplied').value,
      notes: document.getElementById('notes').value
    };
    if(!updated.jobTitle || !updated.company) { 
      alert("Job Title & Company required"); 
      return; 
    }
    updateApplication(id, updated);
    clearForm();
    saveBtn.onclick = originalHandler;
    renderAll();
  };
  
  saveBtn.onclick = tempHandler;
  
  // Optional: reset after 10 seconds or if user clicks away
  setTimeout(() => {
    if(saveBtn.onclick === tempHandler) {
      saveBtn.onclick = originalHandler;
    }
  }, 10000);
}

function clearForm() {
  document.getElementById('jobTitle').value = '';
  document.getElementById('company').value = '';
  document.getElementById('jobLink').value = '';
  document.getElementById('statusSelect').value = 'Not Applied';
  document.getElementById('dateApplied').value = '';
  document.getElementById('notes').value = '';
}

function getFormData() {
  return {
    jobTitle: document.getElementById('jobTitle').value.trim(),
    company: document.getElementById('company').value.trim(),
    jobLink: document.getElementById('jobLink').value.trim(),
    status: document.getElementById('statusSelect').value,
    dateApplied: document.getElementById('dateApplied').value,
    notes: document.getElementById('notes').value
  };
}

function saveNewApplication() {
  const { jobTitle, company, jobLink, status, dateApplied, notes } = getFormData();
  if(!jobTitle || !company) {
    alert("Please provide Job Title and Company name.");
    return false;
  }
  const newApp = {
    id: nextId++,
    jobTitle,
    company,
    jobLink: jobLink || "",
    status,
    dateApplied: dateApplied || "",
    notes: notes || ""
  };
  addApplication(newApp);
  clearForm();
  return true;
}

function markAsApplied() {
  const { jobTitle, company, jobLink, dateApplied, notes } = getFormData();
  if(!jobTitle || !company) {
    alert("Need job title & company before marking as Applied.");
    return;
  }
  const newApp = {
    id: nextId++,
    jobTitle,
    company,
    jobLink: jobLink || "",
    status: "Applied",
    dateApplied: dateApplied || new Date().toISOString().slice(0,10),
    notes: notes || ""
  };
  addApplication(newApp);
  clearForm();
}

function renderAll() {
  updateStatsAndProgress();
  renderTable();
}

// Helper
function escapeHtml(str) { 
  if(!str) return ''; 
  return str.replace(/[&<>]/g, function(m){
    if(m==='&') return '&amp;'; 
    if(m==='<') return '&lt;'; 
    if(m==='>') return '&gt;'; 
    return m;
  }); 
}

// event listeners
document.getElementById('saveBtn').onclick = () => saveNewApplication();
document.getElementById('markAppliedBtn').onclick = () => markAsApplied();
document.getElementById('filterStatus').addEventListener('change', () => renderTable());
document.getElementById('searchInput').addEventListener('input', () => renderTable());

// dark mode toggle
const darkToggle = document.getElementById('darkModeToggle');
if(localStorage.getItem('darkMode') === 'enabled') {
  document.body.classList.add('dark');
}
darkToggle.addEventListener('click', () => {
  document.body.classList.toggle('dark');
  if(document.body.classList.contains('dark')) localStorage.setItem('darkMode', 'enabled');
  else localStorage.setItem('darkMode', 'disabled');
});

// Initialize
loadData();