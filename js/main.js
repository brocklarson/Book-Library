import * as api from './api.js';

let library = [];
let isOwner = false;
let loaded = false;
let editingId = null;
let sort = { key: 'id', dir: 'desc' }; // newest first by default

const $ = (id) => document.getElementById(id);
const tableBody = $('tableBody');
const tableMessage = $('tableMessage');
const searchBar = $('searchBar');
const bookForm = $('bookForm');
const bookDialog = $('bookDialog');
const infoDialog = $('infoDialog');
const loginDialog = $('loginDialog');

// ---- Helpers -----------------------------------------------------------

let toastTimer;
function toast(message, isError = false) {
    const el = $('toast');
    el.textContent = message;
    el.classList.toggle('error', isError);
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 3500);
}

function friendlyError(error) {
    if (error && error.code === '42501') return 'Not allowed. Please sign in again.';
    return (error && error.message) || 'Something went wrong.';
}

function icon(name, outlined = false) {
    const span = document.createElement('span');
    span.className = outlined ? 'material-icons-outlined' : 'material-icons-round';
    span.textContent = name;
    return span;
}

// ---- Rendering ---------------------------------------------------------

function visibleBooks() {
    const search = searchBar.value.trim().toLowerCase();
    const books = library.filter((b) =>
        b.title.toLowerCase().includes(search) || b.author.toLowerCase().includes(search));

    const dir = sort.dir === 'asc' ? 1 : -1;
    return books.sort((a, b) => {
        const x = typeof a[sort.key] === 'number' ? a[sort.key] : a[sort.key].toLowerCase();
        const y = typeof b[sort.key] === 'number' ? b[sort.key] : b[sort.key].toLowerCase();
        return (x > y ? 1 : x < y ? -1 : 0) * dir;
    });
}

function actionButton(className, label, iconName, bookId, outlined = false) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `icon-btn ${className}`;
    btn.dataset.id = bookId;
    btn.title = label;
    btn.setAttribute('aria-label', label);
    btn.appendChild(icon(iconName, outlined));
    return btn;
}

function render() {
    if (!loaded) return;
    const books = visibleBooks();
    const fragment = document.createDocumentFragment();

    for (const book of books) {
        const row = document.createElement('tr');

        const title = document.createElement('td');
        title.className = 'cell-title';
        title.textContent = book.title;

        const author = document.createElement('td');
        author.className = 'cell-author';
        author.textContent = book.author;

        const cover = document.createElement('td');
        cover.className = 'col-cover';
        const pill = document.createElement('span');
        pill.className = `pill ${book.cover_type.toLowerCase()}`;
        pill.textContent = book.cover_type;
        cover.appendChild(pill);

        const actions = document.createElement('td');
        actions.className = 'col-actions';
        const group = document.createElement('div');
        group.className = 'actions';
        group.appendChild(actionButton('view', 'Book details', 'info', book.id, true));
        if (isOwner) {
            group.appendChild(actionButton('edit', 'Edit book', 'edit', book.id));
            group.appendChild(actionButton('remove', 'Delete book', 'delete_outline', book.id));
        }
        actions.appendChild(group);

        row.append(title, author, cover, actions);
        fragment.appendChild(row);
    }

    tableBody.replaceChildren(fragment);
    $('bookCount').textContent = library.length;
    $('resultCount').textContent = searchBar.value.trim()
        ? `${books.length} of ${library.length} shown` : '';

    if (!library.length) tableMessage.textContent = 'No books yet.';
    else if (!books.length) tableMessage.textContent = 'No books match your search.';
    tableMessage.hidden = books.length > 0;

    document.querySelectorAll('th[data-sort]').forEach((th) => {
        const active = th.dataset.sort === sort.key;
        th.setAttribute('aria-sort', active ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none');
        th.querySelector('.sort-arrow').textContent =
            active ? (sort.dir === 'asc' ? 'arrow_upward' : 'arrow_downward') : '';
    });
}

// ---- Owner state -------------------------------------------------------

function setOwner(signedIn) {
    isOwner = signedIn;
    $('addBookButton').hidden = !signedIn;
    $('authLink').textContent = signedIn ? 'Sign out' : 'Owner sign in';
    document.body.classList.toggle('is-owner', signedIn);
    render();
}

$('authLink').addEventListener('click', async () => {
    if (isOwner) {
        await api.signOut();
        toast('Signed out');
    } else {
        loginForm.reset();
        $('loginError').classList.remove('show');
        loginDialog.showModal();
        $('loginEmail').focus();
    }
});

const loginForm = $('loginForm');
loginForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const submit = $('loginSubmit');
    submit.disabled = true;
    try {
        await api.signIn($('loginEmail').value.trim(), $('loginPassword').value);
        loginDialog.close();
        toast('Signed in');
    } catch (error) {
        const err = $('loginError');
        err.textContent = 'Sign in failed. Check your email and password.';
        err.classList.add('show');
    } finally {
        submit.disabled = false;
    }
});

// ---- Add / edit --------------------------------------------------------

function openBookForm(book = null) {
    editingId = book ? book.id : null;
    $('bookFormTitle').textContent = book ? 'Edit book' : 'Add a book';
    $('bookSubmit').textContent = book ? 'Save changes' : 'Add book';
    $('bookTitle').value = book ? book.title : '';
    $('bookAuthor').value = book ? book.author : '';
    $('coverType').value = book ? book.cover_type : 'Paperback';
    $('bookNotes').value = book ? book.notes : '';
    document.querySelectorAll('#bookForm .field-error').forEach((el) => el.classList.remove('show'));
    bookDialog.showModal();
    $('bookTitle').focus();
}

$('addBookButton').addEventListener('click', () => openBookForm());

bookForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!isOwner) return;

    const fields = {
        title: $('bookTitle').value.trim(),
        author: $('bookAuthor').value.trim(),
        cover_type: $('coverType').value,
        notes: $('bookNotes').value.trim(),
    };

    $('invalidTitle').classList.toggle('show', !fields.title);
    $('invalidAuthor').classList.toggle('show', !fields.author);
    if (!fields.title || !fields.author) return;

    const duplicate = library.find((b) => b.id !== editingId &&
        b.title.toLowerCase() === fields.title.toLowerCase() &&
        b.author.toLowerCase() === fields.author.toLowerCase());
    if (duplicate && !window.confirm(
        `'${duplicate.title}' by ${duplicate.author} is already in your library (ID ${duplicate.id}).\n\nSave anyway?`)) return;

    const submit = $('bookSubmit');
    submit.disabled = true;
    try {
        if (editingId === null) {
            library.push(await api.addBook(fields));
            toast('Book added');
        } else {
            const saved = await api.updateBook(editingId, fields);
            library = library.map((b) => (b.id === editingId ? saved : b));
            toast('Book updated');
        }
        bookDialog.close();
        render();
    } catch (error) {
        toast(friendlyError(error), true);
    } finally {
        submit.disabled = false;
    }
});

// ---- Table actions -----------------------------------------------------

function showInfo(book) {
    $('infoTitle').textContent = book.title;
    $('infoAuthor').textContent = `by ${book.author}`;
    $('infoCover').textContent = book.cover_type;
    $('infoNotes').textContent = book.notes || '—';
    $('infoID').textContent = book.id;
    infoDialog.showModal();
}

async function removeBook(book) {
    if (!window.confirm(`Remove '${book.title}' by ${book.author} from the library?`)) return;
    try {
        await api.deleteBook(book.id);
        library = library.filter((b) => b.id !== book.id);
        render();
        toast('Book removed');
    } catch (error) {
        toast(friendlyError(error), true);
    }
}

tableBody.addEventListener('click', (event) => {
    const btn = event.target.closest('.icon-btn');
    if (!btn) return;
    const book = library.find((b) => b.id === Number(btn.dataset.id));
    if (!book) return;

    if (btn.classList.contains('view')) showInfo(book);
    else if (!isOwner) return; // owner-only actions; the database enforces this too
    else if (btn.classList.contains('edit')) openBookForm(book);
    else if (btn.classList.contains('remove')) removeBook(book);
});

// ---- Sorting, search, dialogs -----------------------------------------

document.querySelector('thead').addEventListener('click', (event) => {
    const th = event.target.closest('th[data-sort]');
    if (!th) return;
    const key = th.dataset.sort;
    sort = { key, dir: sort.key === key && sort.dir === 'asc' ? 'desc' : 'asc' };
    render();
});

searchBar.addEventListener('input', render);

document.querySelectorAll('dialog').forEach((dialog) => {
    dialog.addEventListener('click', (event) => {
        // click on the dimmed backdrop (the dialog element itself) or an X button
        if (event.target === dialog || event.target.closest('[data-close]')) dialog.close();
    });
});

// ---- Start -------------------------------------------------------------

async function init() {
    api.onAuthChange(setOwner);
    try {
        library = await api.fetchBooks();
        loaded = true;
        render();
    } catch (error) {
        console.error(error);
        tableMessage.textContent = 'Could not load the library. Please try again later.';
    }
}

init();
