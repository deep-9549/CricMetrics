import { createContext, useCallback, useContext, useMemo, useRef } from 'react'

const DataContext = createContext(null)

export const DataProvider = ({ children }) => {
  const cacheRef = useRef(new Map())

  const loadJson = useCallback(async (filename) => {
    if (cacheRef.current.has(filename)) {
      return cacheRef.current.get(filename)
    }

    const response = await fetch(`/data/${filename}.json`)

    if (!response.ok) {
      throw new Error(`Failed to load /data/${filename}.json`)
    }

    const data = await response.json()
    cacheRef.current.set(filename, data)
    return data
  }, [])

  const value = useMemo(
    () => ({
      loadJson,
    }),
    [loadJson],
  )

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>
}

export const useData = () => {
  const context = useContext(DataContext)

  if (!context) {
    throw new Error('useData must be used within a DataProvider')
  }

  return context
}
