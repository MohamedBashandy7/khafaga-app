
import { ipcHandle } from "../utils.js"
import {
    getCompanyDeviceMaintenanceStatuses,
    updateCompanyDeviceMaintenanceStatuses
} from "../services/companyDeviceMaintenanceStatuses.service.js"

export function registerCompanyDeviceMaintenanceStatusesIPC() {
    ipcHandle(
        "companyDeviceMaintenanceStatuses:getAll",
        async (companyId: number, deviceId: number) => {
            return getCompanyDeviceMaintenanceStatuses(companyId, deviceId)
        }
    )

    ipcHandle(
        "companyDeviceMaintenanceStatuses:update",
        async (
            companyId: number,
            deviceId: number,
            maintenanceStatusIds: number[]
        ) => {
            return updateCompanyDeviceMaintenanceStatuses(
                companyId,
                deviceId,
                maintenanceStatusIds
            )
        }
    )
}
