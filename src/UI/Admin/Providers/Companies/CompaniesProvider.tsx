import { useCallback, useState } from "react"
import {
    CompaniesContext,
    type Company
} from "./CompaniesContext"

export default function CompaniesProvider({
    children
}: {
    children: React.ReactNode
}) {
    const [companies, setCompanies] = useState<Company[]>([])
    const [total, setTotal] = useState(0)
    const [totalPages, setTotalPages] = useState(0)
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState<string | null>(null)

    const fetchCompanies = useCallback(
        async (
            page: number = 1,
            limit: number = 10,
            search: string = ""
        ) => {
            setLoading(true)
            setError(null)

            try {
                const result = await window.electron.companies.getAllCompanies(
                    page,
                    limit,
                    search
                )

                if (result.success) {
                    setCompanies(result.data)
                    setTotal(result.total)
                    setTotalPages(result.totalPages)
                } else {
                    setError(result.message || "فشل جلب الشركات")
                    setCompanies([])
                    setTotal(0)
                    setTotalPages(0)
                }
            } catch {
                setError("فشل جلب الشركات من قاعدة البيانات")
                setCompanies([])
                setTotal(0)
                setTotalPages(0)
            } finally {
                setLoading(false)
            }
        },
        []
    )

    return (
        <CompaniesContext.Provider
            value={{
                companies,
                total,
                totalPages,
                loading,
                error,
                fetchCompanies
            }}
        >
            {children}
        </CompaniesContext.Provider>
    )
}