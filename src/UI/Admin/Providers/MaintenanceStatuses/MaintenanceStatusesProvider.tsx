
import { useCallback, useState } from "react"
import {
    MaintenanceStatusesContext,
    type MaintenanceStatus
} from "./MaintenanceStatusesContext"

export default function MaintenanceStatusesProvider({
    children
}: {
    children: React.ReactNode
}) {
    const [maintenanceStatuses, setMaintenanceStatuses] = useState<MaintenanceStatus[]>([])
    const [total, setTotal] = useState(0)
    const [totalPages, setTotalPages] = useState(0)
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState<string | null>(null)

    const fetchMaintenanceStatuses = useCallback(
        async (
            page: number = 1,
            limit: number = 10,
            search: string = ""
        ) => {
            setLoading(true)
            setError(null)

            try {
                const result = await window.electron.maintenanceStatuses.getAll(
                    page,
                    limit,
                    search
                )

                if (result.success) {
                    setMaintenanceStatuses(result.data)
                    setTotal(result.total)
                    setTotalPages(result.totalPages)
                } else {
                    setError(result.message || "فشل جلب حالات الصيانة")
                    setMaintenanceStatuses([])
                    setTotal(0)
                    setTotalPages(0)
                }
            } catch {
                setError("فشل جلب حالات الصيانة من قاعدة البيانات")
                setMaintenanceStatuses([])
                setTotal(0)
                setTotalPages(0)
            } finally {
                setLoading(false)
            }
        },
        []
    )

    return (
        <MaintenanceStatusesContext.Provider
            value={{
                maintenanceStatuses,
                total,
                totalPages,
                loading,
                error,
                fetchMaintenanceStatuses
            }}
        >
            {children}
        </MaintenanceStatusesContext.Provider>
    )
}
