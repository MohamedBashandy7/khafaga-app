import { ipcHandle } from "../utils.js"
import * as devicesService from "../services/devices.service.js"

export function registerDevicesIPC() {
    ipcHandle(
        "devices:getAll",
        async (params: {
            page?: number
            limit?: number
            search?: string
        }) => {
            return devicesService.getAllDevices(
                params?.page,
                params?.limit,
                params?.search
            )
        }
    )

    ipcHandle(
        "devices:create",
        async (data: { name: string }) => {
            return devicesService.createDevice(data.name)
        }
    )

    ipcHandle("devices:delete", async (id: number) => {
        return devicesService.deleteDevice(id)
    })

    ipcHandle("devices:get", async (id: number) => {
        return devicesService.getDevice(id)
    })

    ipcHandle(
        "devices:update",
        async (id: number, name: string) => {
            return devicesService.updateDevice(id, name)
        }
    )
}