
import { ipcHandle } from "../utils.js"
import * as workerReportsService from "../services/workerReports.service.js"

export function registerWorkerReportsIPC() {
    ipcHandle(
        "workerReports:getDay",
        async (workerId: number, reportDate: string) => {
            return workerReportsService.getWorkerReportDay(
                workerId,
                reportDate
            )
        }
    )

    ipcHandle(
        "workerReports:saveDay",
        async (input: {
            workerId: number
            reportDate: string
            reports: {
                id?: number
                reportNo: string
                companyId: number
                deviceId: number
                maintenanceStatusId: number
                outsideWarrantyAmount: number
            }[]
        }) => {
            return workerReportsService.saveWorkerReportDay(input)
        }
    )

    ipcHandle(
        "workerReports:getAllDays",
        async (
            workerId: number,
            page?: number,
            limit?: number
        ) => {
            return workerReportsService.getAllWorkerReportDays(
                workerId,
                page,
                limit
            )
        }
    )

    ipcHandle(
        "workerReports:settleDay",
        async (workerId: number, reportDate: string) => {
            return workerReportsService.settleWorkerReportDay(
                workerId,
                reportDate
            )
        }
    )
}
