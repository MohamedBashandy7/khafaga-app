
import { ipcHandle } from "../utils.js"
import {
    getAllWorkerMaintenancePrices,
    getCurrentWorkerMaintenancePrice,
    setWorkerMaintenancePrice,
    deleteCurrentWorkerMaintenancePrice
} from "../services/workerMaintenancePrices.service.js"

export function registerWorkerMaintenancePricesIPC() {
    ipcHandle(
        "workerMaintenancePrices:getAll",
        async (workerId: number) => {
            return getAllWorkerMaintenancePrices(workerId)
        }
    )

    ipcHandle(
        "workerMaintenancePrices:getCurrent",
        async (
            workerId: number,
            companyId: number,
            deviceId: number,
            maintenanceStatusId: number
        ) => {
            return getCurrentWorkerMaintenancePrice(
                workerId,
                companyId,
                deviceId,
                maintenanceStatusId
            )
        }
    )

    ipcHandle(
        "workerMaintenancePrices:set",
        async (
            workerId: number,
            companyId: number,
            deviceId: number,
            maintenanceStatusId: number,
            price: number
        ) => {
            return setWorkerMaintenancePrice(
                workerId,
                companyId,
                deviceId,
                maintenanceStatusId,
                price
            )
        }
    )

    ipcHandle(
        "workerMaintenancePrices:deleteCurrent",
        async (
            workerId: number,
            companyId: number,
            deviceId: number,
            maintenanceStatusId: number
        ) => {
            return deleteCurrentWorkerMaintenancePrice(
                workerId,
                companyId,
                deviceId,
                maintenanceStatusId
            )
        }
    )
}
