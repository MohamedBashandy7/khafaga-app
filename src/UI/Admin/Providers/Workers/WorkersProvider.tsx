
import { useCallback, useState } from "react"
import {
    WorkersContext,
    type Worker
} from "./WorkersContext"

export default function WorkersProvider({
    children
}: {
    children: React.ReactNode
}) {
    const [workers, setWorkers] = useState<Worker[]>([])
    const [total, setTotal] = useState(0)
    const [totalPages, setTotalPages] = useState(0)
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState<string | null>(null)

    const fetchWorkers = useCallback(
        async (
            page: number = 1,
            limit: number = 10,
            search: string = ""
        ) => {
            setLoading(true)
            setError(null)

            try {
                const result = await window.electron.workers.getAllWorkers(
                    page,
                    limit,
                    search
                )

                if (result.success) {
                    setWorkers(result.data)
                    setTotal(result.total)
                    setTotalPages(result.totalPages)
                } else {
                    setError(result.message || "فشل جلب العمال")
                    setWorkers([])
                    setTotal(0)
                    setTotalPages(0)
                }
            } catch {
                setError("فشل جلب العمال من قاعدة البيانات")
                setWorkers([])
                setTotal(0)
                setTotalPages(0)
            } finally {
                setLoading(false)
            }
        },
        []
    )

    return (
        <WorkersContext.Provider
            value={{
                workers,
                total,
                totalPages,
                loading,
                error,
                fetchWorkers
            }}
        >
            {children}
        </WorkersContext.Provider>
    )
}
