
import { ipcHandle } from "../utils.js"
import * as companyDevicesService from "../services/companyDevices.service.js"

export function registerCompanyDevicesIPC() {
    ipcHandle(
        "companyDevices:getAll",
        async (companyId: number) => {
            return companyDevicesService.getCompanyDevices(companyId)
        }
    )

    ipcHandle(
        "companyDevices:update",
        async (data: {
            companyId: number
            deviceIds: number[]
        }) => {
            return companyDevicesService.updateCompanyDevices(
                data.companyId,
                data.deviceIds
            )
        }
    )

    ipcHandle(
        "companyDevices:delete",
        async (data: {
            companyId: number
            deviceId: number
        }) => {
            return companyDevicesService.deleteCompanyDevice(
                data.companyId,
                data.deviceId
            )
        }
    )
}
