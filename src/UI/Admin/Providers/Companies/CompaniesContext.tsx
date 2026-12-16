import { createContext } from "react"

export interface Company {
    id: number
    name: string
}

export type CompaniesContextType = {
    companies: Company[]
    total: number
    totalPages: number
    loading: boolean
    error: string | null
    fetchCompanies: (
        page?: number,
        limit?: number,
        search?: string
    ) => Promise<void>
}

export const CompaniesContext = createContext<CompaniesContextType>({
    companies: [],
    total: 0,
    totalPages: 0,
    loading: true,
    error: null,
    fetchCompanies: async () => {}
})