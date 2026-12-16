import { useCallback, useState } from "react"
import {
    DevicesContext,
    type Device
} from "./DevicesContext"

export default function DevicesProvider({
    children
}: {
    children: React.ReactNode
}) {
    const [devices, setDevices] = useState<Device[]>([])
    const [total, setTotal] = useState(0)
    const [totalPages, setTotalPages] = useState(0)
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState<string | null>(null)

    const fetchDevices = useCallback(
        async (
            page: number = 1,
            limit: number = 10,
            search: string = ""
        ) => {
            setLoading(true)
            setError(null)

            try {
                const result = await window.electron.devices.getAllDevices(
                    page,
                    limit,
                    search
                )

                if (result.success) {
                    setDevices(result.data)
                    setTotal(result.total)
                    setTotalPages(result.totalPages)
                } else {
                    setError(result.message || "فشل جلب الأجهزة")
                    setDevices([])
                    setTotal(0)
                    setTotalPages(0)
                }
            } catch {
                setError("فشل جلب الأجهزة من قاعدة البيانات")
                setDevices([])
                setTotal(0)
                setTotalPages(0)
            } finally {
                setLoading(false)
            }
        },
        []
    )

    return (
        <DevicesContext.Provider
            value={{
                devices,
                total,
                totalPages,
                loading,
                error,
                fetchDevices
            }}
        >
            {children}
        </DevicesContext.Provider>
    )
}