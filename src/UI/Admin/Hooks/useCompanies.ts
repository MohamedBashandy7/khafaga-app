import { useContext } from "react"
import {
    CompaniesContext,
    type CompaniesContextType
} from "../Providers/Companies/CompaniesContext"

export function useCompanies(): CompaniesContextType {
    return useContext(CompaniesContext)
}