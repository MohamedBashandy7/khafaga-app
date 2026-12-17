
import { createContext } from "react"

export interface MaintenanceStatus {
    id: number
    name: string
}

export type MaintenanceStatusesContextType = {
    maintenanceStatuses: MaintenanceStatus[]
    total: number
    totalPages: number
    loading: boolean
    error: string | null
    fetchMaintenanceStatuses: (
        page?: number,
        limit?: number,
        search?: string
    ) => Promise<void>
}

export const MaintenanceStatusesContext =
    createContext<MaintenanceStatusesContextType>({
        maintenanceStatuses: [],
        total: 0,
        totalPages: 0,
        loading: true,
        error: null,
        fetchMaintenanceStatuses: async () => {}
    })
