import { createContext } from "react"

export interface Device {
    id: number
    name: string
}

export type DevicesContextType = {
    devices: Device[]
    total: number
    totalPages: number
    loading: boolean
    error: string | null
    fetchDevices: (
        page?: number,
        limit?: number,
        search?: string
    ) => Promise<void>
}

export const DevicesContext = createContext<DevicesContextType>({
    devices: [],
    total: 0,
    totalPages: 0,
    loading: true,
    error: null,
    fetchDevices: async () => {}
})