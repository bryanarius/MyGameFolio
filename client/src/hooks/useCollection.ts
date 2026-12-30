import { useEffect, useState } from 'react'
import { addToCollection, fetchCollection, removeFromCollection, updateEntry } from '../api/collection'
import { useAuth } from '../auth/AuthContext'
import { sampleCollection } from '../data/sampleCollection'
import {
  addGame as addLocally,
  editEntry as editLocally,
  normalizeNotes,
  removeEntry,
  updateRating,
  updateStatus,
  type EntryEdits,
} from '../lib/updateCollection'
import type { CollectionEntry, Game, PlayStatus } from '../types/collection'

// What came back from the server, and for whom. Keeping the user's id means a
// collection loaded for one account is never shown to another.
type SavedCollection = { userId: string; entries: CollectionEntry[] } | { userId: string; error: string }

const messageOf = (error: unknown) => (error instanceof Error ? error.message : 'Something went wrong. Try again.')

// Which collection the app shows, and how changes to it are kept:
// - logged out: the sample collection, changed only in memory (gone on refresh);
// - logged in: the account's collection, loaded from and saved to the server.
export function useCollection() {
  const { user, checking } = useAuth()
  const userId = user?.id
  const [sample, setSample] = useState<CollectionEntry[]>(sampleCollection)
  const [saved, setSaved] = useState<SavedCollection | null>(null)
  // Changing this number makes the effect below run again (used by retry).
  const [reloads, setReloads] = useState(0)
  const [saveError, setSaveError] = useState<string | null>(null)

  // Loads the collection whenever a different user logs in.
  useEffect(() => {
    if (!userId) return
    // Cancels the request if the user changes (or logs out) before it answers,
    // so a slow answer can't overwrite a newer one.
    const controller = new AbortController()
    fetchCollection(controller.signal)
      .then((entries) => setSaved({ userId, entries }))
      .catch((error: unknown) => {
        if (!controller.signal.aborted) setSaved({ userId, error: messageOf(error) })
      })
    return () => controller.abort()
  }, [userId, reloads])

  // Only what was loaded for the current user counts. Anything else means loading.
  const current = userId && saved?.userId === userId ? saved : null

  // Changes the loaded entries in place, without a network request.
  function changeSaved(change: (entries: CollectionEntry[]) => CollectionEntry[]) {
    setSaved((prev) => (prev && 'entries' in prev ? { ...prev, entries: change(prev.entries) } : prev))
  }

  // A save failed: say so, and reload from the server, so the screen shows what's
  // really saved instead of the change that didn't stick.
  function handleSaveError(error: unknown) {
    setSaveError(messageOf(error))
    if (!userId) return
    const failedFor = userId
    fetchCollection()
      .then((entries) => setSaved({ userId: failedFor, entries }))
      .catch(() => {}) // Still unreachable: the banner already says so.
  }

  // Rating and status changes are "optimistic": the screen updates straight away,
  // and the request goes out in the background. If it fails, handleSaveError puts
  // things back. Waiting for the server first would make every click feel slow.
  function changeRating(id: string, rating: number | null) {
    if (!userId) {
      setSample((prev) => updateRating(prev, id, rating))
      return
    }
    changeSaved((entries) => updateRating(entries, id, rating))
    updateEntry(id, { rating }).catch(handleSaveError)
  }

  function changeStatus(id: string, status: PlayStatus) {
    if (!userId) {
      setSample((prev) => updateStatus(prev, id, status))
      return
    }
    changeSaved((entries) => updateStatus(entries, id, status))
    updateEntry(id, { status }).catch(handleSaveError)
  }

  // The Edit Game modal saves status, rating, and notes together: one request,
  // and optimistic like the others.
  function editEntry(id: string, edits: EntryEdits) {
    if (!userId) {
      setSample((prev) => editLocally(prev, id, edits))
      return
    }
    changeSaved((entries) => editLocally(entries, id, edits))
    updateEntry(id, { ...edits, notes: normalizeNotes(edits.notes) }).catch(handleSaveError)
  }

  // Optimistic too: the card disappears at once. If the server fails, the
  // reload in handleSaveError brings it back.
  function removeGame(id: string) {
    if (!userId) {
      setSample((prev) => removeEntry(prev, id))
      return
    }
    changeSaved((entries) => removeEntry(entries, id))
    removeFromCollection(id).catch(handleSaveError)
  }

  // Adding waits for the server instead: the new entry's id comes from the database.
  async function addGame(game: Game): Promise<void> {
    if (!userId) {
      // Created out here because React may run the update function more than once.
      const details = { id: crypto.randomUUID(), addedAt: new Date().toISOString() }
      setSample((prev) => addLocally(prev, game, details))
      return
    }
    try {
      const entry = await addToCollection(game.igdbId)
      changeSaved((entries) => [entry, ...entries.filter((existing) => existing.id !== entry.id)])
    } catch (error) {
      handleSaveError(error)
    }
  }

  return {
    // Until the server says who's logged in, it isn't known which collection to show.
    loading: checking || (userId !== undefined && current === null),
    loadError: current && 'error' in current ? current.error : null,
    entries: !userId ? sample : current && 'entries' in current ? current.entries : [],
    isSample: !userId,
    retry() {
      setSaved(null)
      setReloads((count) => count + 1)
    },
    saveError,
    dismissSaveError: () => setSaveError(null),
    changeRating,
    changeStatus,
    editEntry,
    removeGame,
    addGame,
  }
}
