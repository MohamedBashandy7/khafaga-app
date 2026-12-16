
import { createContext } from "react"

export interface Worker {
    id: number
    name: string
    phone: string
}

export type WorkersContextType = {
    workers: Worker[]
    total: number
    totalPages: number
    loading: boolean
    error: string | null
    fetchWorkers: (
        page?: number,
        limit?: number,
        search?: string
    ) => Promise<void>
}

export const WorkersContext = createContext<WorkersContextType>({
    workers: [],
    total: 0,
    totalPages: 0,
    loading: true,
    error: null,
    fetchWorkers: async () => {}
})
