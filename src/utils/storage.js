// localStorage can be blocked or hold bad data. Neither should break the app.

export const readStored = (key) => {
  try {
    return JSON.parse(localStorage.getItem(key))
  } catch {
    return null
  }
}

export const writeStored = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Not saved, but still applied for this visit
  }
}
