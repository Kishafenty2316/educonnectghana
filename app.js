// --- FIREBASE INITIALIZATION ---
const firebaseConfig = {
    apiKey: "AIzaSyB9F6rZyDWdhIMzFBnSL7AfcAxU4UmcczA", // IMPORTANT: Replace with your new, restricted API key
    authDomain: "educonnect-a9c64.firebaseapp.com",
    projectId: "educonnect-a9c64",
    storageBucket: "educonnect-a9c64.appspot.com",
    messagingSenderId: "670330612315",
    appId: "1:670330612315:web:6a3386011d1286484eed7e"
};

// Initialize Firebase
firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();
const auth = firebase.auth();

// --- DATABASE REFERENCES ---
const resourcesCollection = db.collection('resources');
const tutorsCollection = db.collection('tutors');

// --- DOM ELEMENT SELECTORS ---
const loginBtn = document.getElementById('login-btn');
const logoutBtn = document.getElementById('logout-btn');
const loginLi = document.getElementById('login-li');
const logoutLi = document.getElementById('logout-li');
const mobileMenuToggle = document.querySelector('.mobile-menu-toggle');
const mainNav = document.querySelector('.main-nav');
const authModal = document.getElementById('auth-modal');
const closeModal = document.querySelector('.close-modal');
const authTitle = document.getElementById('auth-title');
const authToggle = document.getElementById('auth-toggle');
const authSubmit = document.getElementById('auth-submit');
const authEmail = document.getElementById('auth-email');
const authPassword = document.getElementById('auth-password');
const resourceContainer = document.getElementById('resource-container');
const subjectFilter = document.getElementById('subject-filter');
const levelFilter = document.getElementById('level-filter');
const addResourceBtn = document.getElementById('add-resource-btn');
const resourceModal = document.getElementById('resource-modal');
const closeResourceModal = document.querySelector('.close-resource-modal');
const resourceSubmitBtn = document.getElementById('resource-submit-btn');
const tutorResultsContainer = document.getElementById('tutor-results-container');
const locationSearch = document.getElementById('location-search');
const searchTutorsBtn = document.getElementById('search-tutors');
const addTutorBtn = document.getElementById('add-tutor-btn');
const tutorModal = document.getElementById('tutor-modal');
const closeTutorModal = document.querySelector('.close-tutor-modal');
const tutorSubmitBtn = document.getElementById('tutor-submit-btn');
const holidaysContainer = document.getElementById('holidays-container');

// --- GLOBAL STATE ---
let isSignUp = false;

// --- APP INITIALIZATION ---
document.addEventListener('DOMContentLoaded', function() {
    setupEventListeners();
    fetchAndFilterResources();
    fetchAllTutors();
    fetchHolidays();
    auth.onAuthStateChanged(handleAuthStateChange);
    registerServiceWorker();
});

// --- EVENT LISTENER SETUP ---
function setupEventListeners() {
    mobileMenuToggle.addEventListener('click', toggleMobileMenu);
    loginBtn.addEventListener('click', () => { authModal.style.display = 'block'; });
    logoutBtn.addEventListener('click', logoutUser);
    closeModal.addEventListener('click', () => { authModal.style.display = 'none'; });
    authToggle.addEventListener('click', toggleAuthMode);
    authSubmit.addEventListener('click', handleAuthSubmit);
    subjectFilter.addEventListener('change', fetchAndFilterResources);
    levelFilter.addEventListener('change', fetchAndFilterResources);
    addResourceBtn.addEventListener('click', openAddResourceModal);
    closeResourceModal.addEventListener('click', () => { resourceModal.style.display = 'none'; });
    resourceContainer.addEventListener('click', handleResourceActions);
    resourceSubmitBtn.addEventListener('click', handleResourceSubmit);
    searchTutorsBtn.addEventListener('click', searchTutors);
    addTutorBtn.addEventListener('click', openAddTutorModal);
    closeTutorModal.addEventListener('click', () => { tutorModal.style.display = 'none'; });
    tutorResultsContainer.addEventListener('click', handleTutorActions);
    tutorSubmitBtn.addEventListener('click', handleTutorSubmit);
}

// --- AUTHENTICATION LOGIC ---
function handleAuthStateChange(user) {
    const isAdmin = !!user; // Any logged-in user is an admin
    loginLi.style.display = isAdmin ? 'none' : 'block';
    logoutLi.style.display = isAdmin ? 'block' : 'none';
    addResourceBtn.style.display = isAdmin ? 'inline-block' : 'none';
    addTutorBtn.style.display = isAdmin ? 'inline-block' : 'none';
    fetchAndFilterResources();
    fetchAllTutors();
}

function toggleAuthMode() {
    isSignUp = !isSignUp;
    authTitle.textContent = isSignUp ? 'Sign Up' : 'Login';
    authSubmit.textContent = isSignUp ? 'Sign Up' : 'Login';
    authToggle.textContent = isSignUp ? 'Already have an account? Login' : 'Need an account? Sign Up';
}

function handleAuthSubmit() {
    const email = authEmail.value;
    const password = authPassword.value;
    const action = isSignUp ? auth.createUserWithEmailAndPassword(email, password) : auth.signInWithEmailAndPassword(email, password);
    action
        .then(() => {
            authModal.style.display = 'none';
            showNotification(isSignUp ? 'Signed up successfully!' : 'Logged in successfully!');
        })
        .catch(error => showNotification(error.message, 'error'));
}

function logoutUser() {
    auth.signOut();
    showNotification('You have been logged out.');
}

// --- DATA FETCHING & DISPLAY ---
function fetchAndFilterResources() {
    let query = resourcesCollection;
    if (subjectFilter.value !== 'all') query = query.where('subject', '==', subjectFilter.value);
    if (levelFilter.value !== 'all') query = query.where('level', '==', levelFilter.value);
    query.get().then(snapshot => {
        const resources = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        displayResources(resources);
    }).catch(error => console.error("Error fetching resources: ", error));
}

function fetchAllTutors() {
    tutorsCollection.get().then(snapshot => {
        const tutors = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        displayTutors(tutors);
    }).catch(error => console.error("Error fetching tutors: ", error));
}

function searchTutors() {
    const locationQuery = locationSearch.value.trim().toLowerCase();
    if (!locationQuery) {
        fetchAllTutors();
        return;
    }
    tutorsCollection.get().then(snapshot => {
        const tutors = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        const filteredTutors = tutors.filter(tutor => tutor.location.toLowerCase().includes(locationQuery));
        displayTutors(filteredTutors);
    });
}

function displayResources(resourcesToDisplay) {
    resourceContainer.innerHTML = '';
    const user = auth.currentUser;
    resourcesToDisplay.forEach(resource => {
        const card = document.createElement('div');
        card.className = 'resource-card';
        const adminActions = user ? `<div class="admin-actions"><button class="btn-edit" data-id="${resource.id}">Edit</button><button class="btn-delete" data-id="${resource.id}">Delete</button></div>` : '';
        card.innerHTML = `<div class="resource-content"><h3>${resource.title}</h3><p>${resource.description}</p><div class="resource-actions"><a href="${resource.viewLink}" target="_blank" class="btn primary">View</a></div>${adminActions}</div>`;
        resourceContainer.appendChild(card);
    });
}

function displayTutors(tutorsToDisplay) {
    tutorResultsContainer.innerHTML = '';
    const user = auth.currentUser;
    if (tutorsToDisplay.length === 0) {
        tutorResultsContainer.innerHTML = `<p>No tutors found.</p>`;
        return;
    }
    tutorsToDisplay.forEach(tutor => {
        const card = document.createElement('div');
        card.className = 'tutor-card';
        const subjectTags = tutor.subjects.map(s => `<span class="subject-tag">${s}</span>`).join('');
        const adminActions = user ? `<div class="admin-actions"><button class="btn-edit-tutor" data-id="${tutor.id}">Edit</button><button class="btn-delete-tutor" data-id="${tutor.id}">Delete</button></div>` : '';
        card.innerHTML = `<div class="tutor-info"><h3>${tutor.name}</h3><div class="tutor-subjects">${subjectTags}</div><p class="tutor-bio">${tutor.bio}</p><p class="tutor-location">📍 ${tutor.location}</p>${adminActions}</div>`;
        tutorResultsContainer.appendChild(card);
    });
}

// --- RESOURCE CRUD LOGIC ---
function openAddResourceModal() {
    document.getElementById('resource-modal-title').innerText = 'Add New Resource';
    document.getElementById('resource-id').value = '';
    document.getElementById('resource-title-input').value = '';
    document.getElementById('resource-desc-input').value = '';
    document.getElementById('resource-viewlink-input').value = '';
    resourceModal.style.display = 'block';
}

function handleResourceActions(e) {
    const target = e.target;
    if (target.classList.contains('btn-delete')) {
        if (confirm('Are you sure you want to delete this resource?')) deleteResource(target.dataset.id);
    } else if (target.classList.contains('btn-edit')) {
        openEditResourceModal(target.dataset.id);
    }
}

async function handleResourceSubmit() {
    const resourceId = document.getElementById('resource-id').value;
    const title = document.getElementById('resource-title-input').value;
    if (!title.trim()) {
        showNotification('Title is required.', 'error');
        return;
    }
    const resourceData = {
        title: title,
        description: document.getElementById('resource-desc-input').value,
        subject: document.getElementById('resource-subject-input').value,
        level: document.getElementById('resource-level-input').value,
        viewLink: document.getElementById('resource-viewlink-input').value,
    };
    resourceSubmitBtn.disabled = true;
    resourceSubmitBtn.textContent = 'Saving...';
    try {
        const action = resourceId ? resourcesCollection.doc(resourceId).update(resourceData) : resourcesCollection.add(resourceData);
        await action;
        showNotification(resourceId ? 'Resource updated!' : 'Resource added!');
        resourceModal.style.display = 'none';
        fetchAndFilterResources();
    } catch (error) {
        showNotification('Error saving resource.', 'error');
    } finally {
        resourceSubmitBtn.disabled = false;
        resourceSubmitBtn.textContent = 'Save Resource';
    }
}

async function deleteResource(id) {
    try {
        await resourcesCollection.doc(id).delete();
        showNotification('Resource deleted!');
        fetchAndFilterResources();
    } catch (error) {
        showNotification('Error deleting resource.', 'error');
    }
}

async function openEditResourceModal(id) {
    const doc = await resourcesCollection.doc(id).get();
    if (!doc.exists) return;
    const data = doc.data();
    document.getElementById('resource-modal-title').innerText = 'Edit Resource';
    document.getElementById('resource-id').value = id;
    document.getElementById('resource-title-input').value = data.title;
    document.getElementById('resource-desc-input').value = data.description;
    document.getElementById('resource-subject-input').value = data.subject;
    document.getElementById('resource-level-input').value = data.level;
    document.getElementById('resource-viewlink-input').value = data.viewLink;
    resourceModal.style.display = 'block';
}

// --- TUTOR CRUD LOGIC ---
function openAddTutorModal() {
    document.getElementById('tutor-modal-title').innerText = 'Add New Tutor';
    document.getElementById('tutor-id').value = '';
    document.getElementById('tutor-name-input').value = '';
    document.getElementById('tutor-location-input').value = '';
    document.getElementById('tutor-subjects-input').value = '';
    document.getElementById('tutor-bio-input').value = '';
    tutorModal.style.display = 'block';
}

function handleTutorActions(e) {
    const target = e.target;
    if (target.classList.contains('btn-delete-tutor')) {
        if (confirm('Are you sure you want to delete this tutor?')) deleteTutor(target.dataset.id);
    } else if (target.classList.contains('btn-edit-tutor')) {
        openEditTutorModal(target.dataset.id);
    }
}

async function handleTutorSubmit() {
    const tutorId = document.getElementById('tutor-id').value;
    const name = document.getElementById('tutor-name-input').value;
    if (!name.trim()) {
        showNotification('Tutor name is required.', 'error');
        return;
    }
    const subjectsArray = document.getElementById('tutor-subjects-input').value.split(',').map(s => s.trim()).filter(s => s);
    const tutorData = {
        name: name,
        location: document.getElementById('tutor-location-input').value,
        bio: document.getElementById('tutor-bio-input').value,
        subjects: subjectsArray,
    };
    tutorSubmitBtn.disabled = true;
    tutorSubmitBtn.textContent = 'Saving...';
    try {
        const action = tutorId ? tutorsCollection.doc(tutorId).update(tutorData) : tutorsCollection.add(tutorData);
        await action;
        showNotification(tutorId ? 'Tutor updated!' : 'Tutor added!');
        tutorModal.style.display = 'none';
        fetchAllTutors();
    } catch (error) {
        showNotification('Error saving tutor.', 'error');
    } finally {
        tutorSubmitBtn.disabled = false;
        tutorSubmitBtn.textContent = 'Save Tutor';
    }
}

async function deleteTutor(id) {
    try {
        await tutorsCollection.doc(id).delete();
        showNotification('Tutor deleted!');
        fetchAllTutors();
    } catch (error) {
        showNotification('Error deleting tutor.', 'error');
    }
}

async function openEditTutorModal(id) {
    const doc = await tutorsCollection.doc(id).get();
    if (!doc.exists) return;
    const data = doc.data();
    document.getElementById('tutor-modal-title').innerText = 'Edit Tutor';
    document.getElementById('tutor-id').value = id;
    document.getElementById('tutor-name-input').value = data.name;
    document.getElementById('tutor-location-input').value = data.location;
    document.getElementById('tutor-bio-input').value = data.bio;
    document.getElementById('tutor-subjects-input').value = data.subjects.join(', ');
    tutorModal.style.display = 'block';
}

// --- THIRD-PARTY API & UTILITIES ---
function fetchHolidays() {
    const apiUrl = `https://date.nager.at/api/v3/NextPublicHolidays/GH`;
    fetch(apiUrl)
        .then(response => response.ok ? response.json() : Promise.reject('Network response was not ok'))
        .then(data => displayHolidays(data))
        .catch(error => {
            console.error('Error fetching holiday data:', error);
            holidaysContainer.innerHTML = '<p>Could not load holiday information.</p>';
        });
}

function displayHolidays(holidays) {
    if (!holidays || holidays.length === 0) {
        holidaysContainer.innerHTML = '<p>No upcoming holidays found.</p>';
        return;
    }
    let holidayHtml = holidays.slice(0, 4).map(holiday => `
        <div class="holiday-card">
            <h4>${holiday.name}</h4>
            <p>${new Date(holiday.date).toDateString()}</p>
        </div>`).join('');
    holidaysContainer.innerHTML = `<div class="holidays-grid">${holidayHtml}</div>`;
}

function toggleMobileMenu() {
    mainNav.classList.toggle('active');
    mobileMenuToggle.textContent = mainNav.classList.contains('active') ? '✕' : '☰';
}

function showNotification(message, type = 'success') {
    const notification = document.createElement('div');
    notification.className = 'notification';
    notification.textContent = message;
    notification.style.backgroundColor = type === 'error' ? 'var(--danger-color)' : 'var(--success-color)';
    document.body.appendChild(notification);
    setTimeout(() => {
        notification.classList.add('fade-out');
        setTimeout(() => notification.remove(), 500);
    }, 3000);
}

function registerServiceWorker() {
    if ('serviceWorker' in navigator) {
        window.addEventListener('load', () => {
            navigator.serviceWorker.register('sw.js')
                .then(() => console.log('ServiceWorker registration successful'))
                .catch(err => console.log('ServiceWorker registration failed: ', err));
        });
    }
}
