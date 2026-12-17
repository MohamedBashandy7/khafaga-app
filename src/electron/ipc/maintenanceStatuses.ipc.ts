
import { ipcHandle } from "../utils.js"
import * as maintenanceStatusesService from "../services/maintenanceStatuses.service.js"

export function registerMaintenanceStatusesIPC() {
    ipcHandle(
        "maintenanceStatuses:getAll",
        async (params: {
            page?: number
            limit?: number
            search?: string
        }) => {
            return maintenanceStatusesService.getAllMaintenanceStatuses(
                params?.page,
                params?.limit,
                params?.search
            )
        }
    )

    ipcHandle(
        "maintenanceStatuses:create",
        async (name: string) => {
            return maintenanceStatusesService.createMaintenanceStatus(name)
        }
    )

    ipcHandle(
        "maintenanceStatuses:delete",
        async (id: number) => {
            return maintenanceStatusesService.deleteMaintenanceStatus(id)
        }
    )

    ipcHandle(
        "maintenanceStatuses:get",
        async (id: number) => {
            return maintenanceStatusesService.getMaintenanceStatus(id)
        }
    )

    ipcHandle(
        "maintenanceStatuses:update",
        async (id: number, name: string) => {
            return maintenanceStatusesService.updateMaintenanceStatus(id, name)
        }
    )
}
