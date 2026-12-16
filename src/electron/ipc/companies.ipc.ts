import { ipcHandle } from "../utils.js"
import * as companiesService from "../services/companies.service.js"

export function registerCompaniesIPC() {
    ipcHandle(
        "companies:getAll",
        async (params: {
            page?: number
            limit?: number
            search?: string
        }) => {
            return companiesService.getAllCompanies(
                params?.page,
                params?.limit,
                params?.search
            )
        }
    )

    ipcHandle(
        "companies:create",
        async (data: { name: string }) => {
            return companiesService.createCompany(data.name)
        }
    )

    ipcHandle("companies:delete", async (id: number) => {
        return companiesService.deleteCompany(id)
    })

    ipcHandle("companies:get", async (id: number) => {
        return companiesService.getCompany(id)
    })

    ipcHandle(
        "companies:update",
        async (id: number, name: string) => {
            return companiesService.updateCompany(id, name)
        }
    )
}