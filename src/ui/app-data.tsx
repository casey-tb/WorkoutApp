import { createContext, type ReactNode, useContext, useEffect, useState } from 'react'
import { type AppData, watchAppData } from '../storage/store.ts'

const Context = createContext<AppData | null>(null)

/** Loads everything saved and keeps every screen up to date with it. Shows nothing until it's ready. */
export function AppDataProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<AppData | null>(null)
  const [error, setError] = useState<unknown>(null)

  useEffect(() => {
    const subscription = watchAppData().subscribe({ next: setData, error: setError })
    return () => subscription.unsubscribe()
  }, [])

  if (error) throw error
  return data && <Context value={data}>{children}</Context>
}

export function useAppData(): AppData {
  const data = useContext(Context)
  if (!data) throw new Error('useAppData needs AppDataProvider above it')
  return data
}
