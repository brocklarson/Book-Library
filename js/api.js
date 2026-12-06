import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';
import { SUPABASE_URL, SUPABASE_KEY } from './config.js';

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

// ---- Books -------------------------------------------------------------

export async function fetchBooks() {
    const { data, error } = await supabase
        .from('books')
        .select('id, title, author, cover_type, notes')
        .order('id', { ascending: true });
    if (error) throw error;
    return data;
}

export async function addBook({ title, author, cover_type, notes }) {
    const { data, error } = await supabase
        .from('books')
        .insert({ title, author, cover_type, notes })
        .select('id, title, author, cover_type, notes')
        .single();
    if (error) throw error;
    return data;
}

export async function updateBook(id, { title, author, cover_type, notes }) {
    const { data, error } = await supabase
        .from('books')
        .update({ title, author, cover_type, notes })
        .eq('id', id)
        .select('id, title, author, cover_type, notes')
        .single();
    if (error) throw error;
    return data;
}

export async function deleteBook(id) {
    const { error } = await supabase.from('books').delete().eq('id', id);
    if (error) throw error;
}

// ---- Owner sign-in -----------------------------------------------------

export async function signIn(email, password) {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
}

export async function signOut() {
    await supabase.auth.signOut();
}

// Calls back with true/false whenever the owner signs in or out
// (including once on page load with any saved session).
export function onAuthChange(callback) {
    supabase.auth.onAuthStateChange((_event, session) => callback(Boolean(session)));
}
