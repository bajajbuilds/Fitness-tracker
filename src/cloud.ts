/** Everything that talks to Firebase. Loaded only when someone has an account or opens the login page. */
import { initializeApp } from 'firebase/app'
import {
  browserLocalPersistence, connectAuthEmulator, createUserWithEmailAndPassword, deleteUser, EmailAuthProvider, indexedDBLocalPersistence,
  initializeAuth, onAuthStateChanged, reauthenticateWithCredential, sendPasswordResetEmail, signInWithEmailAndPassword, signOut, type User,
} from 'firebase/auth'
import { collection, connectFirestoreEmulator, doc, getDoc, getDocs, getFirestore, setDoc, writeBatch } from 'firebase/firestore/lite'
import type { Changes, Remote } from './sync'

// These values only name the project. The rules in firestore.rules are what protect the data.
const app = initializeApp({
  apiKey: 'AIzaSyC_dpa4eaxx_K28vX8-NrRUWFFlOC422Co',
  authDomain: 'gym-log-f207d.firebaseapp.com',
  projectId: 'gym-log-f207d',
  appId: '1:1057873125191:web:e489bfd7434cf0dde83662',
})
const auth = initializeAuth(app, { persistence: [indexedDBLocalPersistence, browserLocalPersistence] })
const db = getFirestore(app)
if (import.meta.env.MODE === 'emulator') {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
  connectFirestoreEmulator(db, '127.0.0.1', 8080)
}

export interface Person { uid: string; email: string; since: number }
const person = (u: User): Person => ({ uid: u.uid, email: u.email ?? '', since: Date.parse(u.metadata.creationTime ?? '') || Date.now() })

export const watch = (fn: (p: Person | null) => void) => onAuthStateChanged(auth, (u) => fn(u && person(u)))
export const signUp = async (email: string, password: string) => person((await createUserWithEmailAndPassword(auth, email, password)).user)
export const logIn = async (email: string, password: string) => person((await signInWithEmailAndPassword(auth, email, password)).user)
export const logOut = () => signOut(auth)
export const sendReset = (email: string) => sendPasswordResetEmail(auth, email)

const sessionsOf = (uid: string) => collection(db, 'users', uid, 'sessions')

/** A weak signal can leave a request hanging, which would block every later sync. */
const inTime = <T,>(work: Promise<T>) => Promise.race([
  work, new Promise<never>((_, no) => setTimeout(() => no(new Error('timeout')), 25_000)),
])

export const pull = (uid: string): Promise<Remote> => inTime((async () => {
  const [main, list] = await Promise.all([getDoc(doc(db, 'users', uid)), getDocs(sessionsOf(uid))])
  return {
    main: main.exists() ? String(main.data().main) : null,
    sessions: Object.fromEntries(list.docs.map((d) => [d.id, String(d.data().session)])),
  }
})())

export const push = (uid: string, c: Changes) => inTime((async () => {
  const jobs = [...Object.entries(c.set), ...c.del.map((id) => [id, null] as const)]
  for (let i = 0; i < jobs.length; i += 200) {
    const batch = writeBatch(db)
    for (const [id, text] of jobs.slice(i, i + 200)) {
      const ref = doc(sessionsOf(uid), id)
      if (text === null) batch.delete(ref)
      else batch.set(ref, { session: text })
    }
    await batch.commit()
  }
  if (c.main !== null) await setDoc(doc(db, 'users', uid), { main: c.main })
})())

/** Removes the online log, then the login. The password is asked for again so nobody else can do it. */
export const removeAccount = async (password: string) => {
  const u = auth.currentUser
  if (!u?.email) throw new Error('Not logged in')
  await reauthenticateWithCredential(u, EmailAuthProvider.credential(u.email, password))
  const { docs } = await getDocs(sessionsOf(u.uid))
  for (let i = 0; i < docs.length; i += 200) {
    const batch = writeBatch(db)
    docs.slice(i, i + 200).forEach((d) => batch.delete(d.ref))
    await batch.commit()
  }
  const batch = writeBatch(db)
  batch.delete(doc(db, 'users', u.uid))
  await batch.commit()
  await deleteUser(u)
}
