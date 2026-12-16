
import { ipcHandle } from "../utils.js"
import * as workersService from "../services/workers.service.js"

export function registerWorkersIPC() {
    ipcHandle(
        "workers:getAll",
        async (params: {
            page?: number
            limit?: number
            search?: string
        }) => {
            return workersService.getAllWorkers(
                params?.page,
                params?.limit,
                params?.search
            )
        }
    )

    ipcHandle(
        "workers:create",
        async (data: { name: string; phone: string }) => {
            return workersService.createWorker(data.name, data.phone)
        }
    )

    ipcHandle("workers:delete", async (id: number) => {
        return workersService.deleteWorker(id)
    })

    ipcHandle("workers:get", async (id: number) => {
        return workersService.getWorker(id)
    })

    ipcHandle(
        "workers:update",
        async (id: number, name: string, phone: string) => {
            return workersService.updateWorker(id, name, phone)
        }
    )
}
