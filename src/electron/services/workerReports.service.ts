
import { getDatabase } from "../database/database.js"

type WorkerReportInput = {
    id?: number
    reportNo: string
    companyId: number
    deviceId: number
    maintenanceStatusId: number
    outsideWarrantyAmount: number
}

type WorkerReportDayInput = {
    workerId: number
    reportDate: string
    reports: WorkerReportInput[]
}

type WorkerReportRecord = {
    id: number
    reportNo: string
    companyId: number
    companyName: string
    deviceId: number
    deviceName: string
    maintenanceStatusId: number
    maintenanceStatusName: string
    workerPrice: number
    outsideWarrantyAmount: number
    createdAt: string
}

type WorkerReportDay = {
    id: number
    workerId: number
    workerName: string
    reportDate: string
    isSettled: boolean
    settledAt: string | null
    totalWorkerPrices: number
    totalOutsideWarranty: number
    netTotal: number
    reports: WorkerReportRecord[]
}

type WorkerReportMutationResult =
    | {
          success: true
          data: WorkerReportDay
      }
    | {
          success: false
          message: string
      }

type WorkerReportDaysResult =
    | {
          success: true
          data: WorkerReportDay[]
          total: number
          currentPage: number
          totalPages: number
      }
    | {
          success: false
          message: string
      }

function initializeWorkerReportsTables() {
    const db = getDatabase()

    db.exec(`
        CREATE TABLE IF NOT EXISTS worker_report_days (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            worker_id INTEGER NOT NULL,
            report_date TEXT NOT NULL,
            is_settled INTEGER NOT NULL DEFAULT 0,
            settled_at TEXT,
            total_worker_prices REAL NOT NULL DEFAULT 0,
            total_outside_warranty REAL NOT NULL DEFAULT 0,
            net_total REAL NOT NULL DEFAULT 0,
            created_at TEXT NOT NULL DEFAULT (datetime('now','localtime')),
            updated_at TEXT NOT NULL DEFAULT (datetime('now','localtime')),
            UNIQUE(worker_id, report_date),
            FOREIGN KEY (worker_id) REFERENCES workers(id)
        )
    `)

    db.exec(`
        CREATE TABLE IF NOT EXISTS worker_reports (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            day_id INTEGER NOT NULL,
            report_no TEXT NOT NULL,
            company_id INTEGER NOT NULL,
            device_id INTEGER NOT NULL,
            maintenance_status_id INTEGER NOT NULL,
            worker_price REAL NOT NULL,
            outside_warranty_amount REAL NOT NULL DEFAULT 0,
            created_at TEXT NOT NULL DEFAULT (datetime('now','localtime')),
            updated_at TEXT NOT NULL DEFAULT (datetime('now','localtime')),
            FOREIGN KEY (day_id) REFERENCES worker_report_days(id) ON DELETE CASCADE,
            FOREIGN KEY (company_id) REFERENCES companies(id),
            FOREIGN KEY (device_id) REFERENCES devices(id),
            FOREIGN KEY (maintenance_status_id) REFERENCES maintenance_statuses(id)
        )
    `)

    db.exec(`
        CREATE INDEX IF NOT EXISTS idx_worker_report_days_worker_date
        ON worker_report_days(worker_id, report_date)
    `)

    db.exec(`
        CREATE INDEX IF NOT EXISTS idx_worker_reports_day
        ON worker_reports(day_id)
    `)

    return db
}

function withTransaction<T>(
    db: ReturnType<typeof getDatabase>,
    callback: () => T
): T {
    db.exec("BEGIN IMMEDIATE")

    try {
        const result = callback()
        db.exec("COMMIT")
        return result
    } catch (error) {
        db.exec("ROLLBACK")
        throw error
    }
}

function validateDayInput(input: WorkerReportDayInput) {
    if (!input || !Number.isInteger(input.workerId) || input.workerId <= 0) {
        throw new Error("رقم العامل غير صحيح")
    }

    if (
        typeof input.reportDate !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(input.reportDate)
    ) {
        throw new Error("تاريخ البلاغات غير صحيح")
    }

    const [year, month, day] = input.reportDate.split("-").map(Number)
    const date = new Date(year, month - 1, day)

    if (
        date.getFullYear() !== year ||
        date.getMonth() !== month - 1 ||
        date.getDate() !== day
    ) {
        throw new Error("تاريخ البلاغات غير صحيح")
    }

    if (!Array.isArray(input.reports)) {
        throw new Error("قائمة البلاغات غير صحيحة")
    }

    const reportErrors: string[] = []

    input.reports.forEach((report, index) => {
        const reportLabel =
            report && typeof report.reportNo === "string" && report.reportNo.trim()
                ? `البلاغ رقم (${report.reportNo.trim()})`
                : `البلاغ رقم ${index + 1}`

        const errors: string[] = []

        if (!report || typeof report.reportNo !== "string" || !report.reportNo.trim()) {
            errors.push("رقم البلاغ مطلوب")
        }

        if (
            !report ||
            !Number.isInteger(report.companyId) ||
            report.companyId <= 0 ||
            !Number.isInteger(report.deviceId) ||
            report.deviceId <= 0 ||
            !Number.isInteger(report.maintenanceStatusId) ||
            report.maintenanceStatusId <= 0
        ) {
            errors.push("بيانات الشركة أو الجهاز أو حالة الصيانة غير صحيحة")
        }

        if (
            !report ||
            typeof report.outsideWarrantyAmount !== "number" ||
            !Number.isFinite(report.outsideWarrantyAmount) ||
            report.outsideWarrantyAmount < 0
        ) {
            errors.push("مبلغ خارج الضمان غير صحيح")
        }

        if (
            report?.id !== undefined &&
            (!Number.isInteger(report.id) || report.id <= 0)
        ) {
            errors.push("رقم البلاغ الداخلي غير صحيح")
        }

        if (errors.length > 0) {
            reportErrors.push(`${reportLabel}: ${errors.join("، ")}`)
        }
    })

    if (reportErrors.length > 0) {
        throw new Error(reportErrors.join("\n"))
    }

    const reportNumbers = new Map<string, number>()

    for (const report of input.reports) {
        const reportNo = report.reportNo.trim()
        reportNumbers.set(reportNo, (reportNumbers.get(reportNo) || 0) + 1)
    }

    const duplicatedNumbers = [...reportNumbers.entries()]
        .filter(([, count]) => count > 1)
        .map(([reportNo]) => reportNo)

    if (duplicatedNumbers.length > 0) {
        throw new Error(
            `أرقام البلاغات التالية مكررة داخل نفس اليوم: ${duplicatedNumbers
                .map(number => `(${number})`)
                .join("، ")}`
        )
    }
}


function validateUniqueReportNumbers(
    db: ReturnType<typeof getDatabase>,
    reports: WorkerReportInput[]
) {
    const duplicatedReports: string[] = []

    for (const report of reports) {
        const reportNo = report.reportNo.trim()

        const existingReports = db.prepare(`
            SELECT
                r.id,
                w.name AS workerName,
                d.report_date AS reportDate
            FROM worker_reports r
            JOIN worker_report_days d ON d.id = r.day_id
            JOIN workers w ON w.id = d.worker_id
            WHERE TRIM(r.report_no) = ?
              AND (? IS NULL OR r.id != ?)
            ORDER BY d.report_date DESC, r.id DESC
        `).all(
            reportNo,
            report.id ?? null,
            report.id ?? null
        ) as {
            id: number
            workerName: string
            reportDate: string
        }[]

        if (existingReports.length > 0) {
            const previousEntries = existingReports.map(
                existing =>
                    `العامل: ${existing.workerName} - التاريخ: ${existing.reportDate}`
            )

            duplicatedReports.push(
                `رقم البلاغ (${reportNo}) مسجل بالفعل:\n${previousEntries
                    .map(entry => `- ${entry}`)
                    .join("\n")}`
            )
        }
    }

    if (duplicatedReports.length > 0) {
        throw new Error(
            `لا يمكن حفظ البلاغات التالية لأنها مسجلة من قبل:\n\n${duplicatedReports.join("\n\n")}`
        )
    }
}


function getCurrentWorkerPrice(
    db: ReturnType<typeof getDatabase>,
    workerId: number,
    companyId: number,
    deviceId: number,
    maintenanceStatusId: number
): number {
    const relation = db.prepare(`
        SELECT 1
        FROM company_device_maintenance_statuses
        WHERE company_id = ?
          AND device_id = ?
          AND maintenance_status_id = ?
    `).get(companyId, deviceId, maintenanceStatusId)

    if (!relation) {
        throw new Error("حالة الصيانة غير مرتبطة بهذا الجهاز داخل الشركة")
    }

    const price = db.prepare(`
        SELECT price
        FROM worker_maintenance_prices
        WHERE worker_id = ?
          AND company_id = ?
          AND device_id = ?
          AND maintenance_status_id = ?
          AND effective_to IS NULL
        ORDER BY effective_from DESC
        LIMIT 1
    `).get(
        workerId,
        companyId,
        deviceId,
        maintenanceStatusId
    ) as { price: number } | undefined

    if (!price) {
        throw new Error("لا يوجد سعر حالي للعامل لهذه الشركة والجهاز وحالة الصيانة")
    }

    return price.price
}

function getReportDayById(
    db: ReturnType<typeof getDatabase>,
    dayId: number
): WorkerReportDay | null {
    const day = db.prepare(`
        SELECT
            d.id,
            d.worker_id AS workerId,
            w.name AS workerName,
            d.report_date AS reportDate,
            d.is_settled AS isSettled,
            d.settled_at AS settledAt,
            d.total_worker_prices AS totalWorkerPrices,
            d.total_outside_warranty AS totalOutsideWarranty,
            d.net_total AS netTotal
        FROM worker_report_days d
        JOIN workers w ON w.id = d.worker_id
        WHERE d.id = ?
    `).get(dayId) as {
        id: number
        workerId: number
        workerName: string
        reportDate: string
        isSettled: number
        settledAt: string | null
        totalWorkerPrices: number
        totalOutsideWarranty: number
        netTotal: number
    } | undefined

    if (!day) {
        return null
    }

    const reports = db.prepare(`
        SELECT
            r.id,
            r.report_no AS reportNo,
            r.company_id AS companyId,
            c.name AS companyName,
            r.device_id AS deviceId,
            dv.name AS deviceName,
            r.maintenance_status_id AS maintenanceStatusId,
            ms.name AS maintenanceStatusName,
            r.worker_price AS workerPrice,
            r.outside_warranty_amount AS outsideWarrantyAmount,
            r.created_at AS createdAt
        FROM worker_reports r
        JOIN companies c ON c.id = r.company_id
        JOIN devices dv ON dv.id = r.device_id
        JOIN maintenance_statuses ms ON ms.id = r.maintenance_status_id
        WHERE r.day_id = ?
        ORDER BY r.id ASC
    `).all(dayId) as WorkerReportRecord[]

    return {
        ...day,
        isSettled: Boolean(day.isSettled),
        reports
    }
}

export async function getWorkerReportDay(
    workerId: number,
    reportDate: string
): Promise<WorkerReportMutationResult> {
    try {
        const db = initializeWorkerReportsTables()

        if (!Number.isInteger(workerId) || workerId <= 0) {
            throw new Error("رقم العامل غير صحيح")
        }

        const day = db.prepare(`
            SELECT id
            FROM worker_report_days
            WHERE worker_id = ? AND report_date = ?
        `).get(workerId, reportDate) as { id: number } | undefined

        if (!day) {
            const worker = db.prepare(`
                SELECT id, name
                FROM workers
                WHERE id = ?
            `).get(workerId) as { id: number; name: string } | undefined

            if (!worker) {
                throw new Error("العامل غير موجود")
            }

            return {
                success: true,
                data: {
                    id: 0,
                    workerId,
                    workerName: worker.name,
                    reportDate,
                    isSettled: false,
                    settledAt: null,
                    totalWorkerPrices: 0,
                    totalOutsideWarranty: 0,
                    netTotal: 0,
                    reports: []
                }
            }
        }

        const data = getReportDayById(db, day.id)

        if (!data) {
            throw new Error("تعذر تحميل يوم البلاغات")
        }

        return { success: true, data }
    } catch (error) {
        return {
            success: false,
            message: error instanceof Error ? error.message : "حدث خطأ أثناء تحميل البلاغات"
        }
    }
}

export async function saveWorkerReportDay(
    input: WorkerReportDayInput
): Promise<WorkerReportMutationResult> {
    try {
        validateDayInput(input)

        const db = initializeWorkerReportsTables()

        return withTransaction(db, () => {
            const worker = db.prepare(`
                SELECT id
                FROM workers
                WHERE id = ?
            `).get(input.workerId)

            if (!worker) {
                throw new Error("العامل غير موجود")
            }

            let day = db.prepare(`
                SELECT id, is_settled
                FROM worker_report_days
                WHERE worker_id = ? AND report_date = ?
            `).get(input.workerId, input.reportDate) as {
                id: number
                is_settled: number
            } | undefined

            if (day?.is_settled) {
                throw new Error("تمت تصفية هذا اليوم نهائيًا ولا يمكن تعديله")
            }

            if (!day) {
                const result = db.prepare(`
                    INSERT INTO worker_report_days (
                        worker_id,
                        report_date
                    )
                    VALUES (?, ?)
                `).run(input.workerId, input.reportDate)

                day = {
                    id: Number(result.lastInsertRowid),
                    is_settled: 0
                }
            }

            const existingReports = db.prepare(`
                SELECT id, worker_price, company_id, device_id, maintenance_status_id
                FROM worker_reports
                WHERE day_id = ?
            `).all(day.id) as {
                id: number
                worker_price: number
                company_id: number
                device_id: number
                maintenance_status_id: number
            }[]

            const existingMap = new Map(
                existingReports.map(report => [report.id, report])
            )

            const retainedIds = new Set<number>()

            for (const report of input.reports) {
                if (report.id !== undefined && !existingMap.has(report.id)) {
                    throw new Error(
                        `البلاغ رقم (${report.reportNo.trim()}) لا ينتمي إلى يوم البلاغات الحالي`
                    )
                }
            }

            validateUniqueReportNumbers(db, input.reports)

            for (const report of input.reports) {
                let workerPrice: number

                try {
                    if (report.id !== undefined) {
                        const existing = existingMap.get(report.id)!

                        retainedIds.add(report.id)

                        const samePriceCombination =
                            existing.company_id === report.companyId &&
                            existing.device_id === report.deviceId &&
                            existing.maintenance_status_id === report.maintenanceStatusId

                        workerPrice = samePriceCombination
                            ? existing.worker_price
                            : getCurrentWorkerPrice(
                                  db,
                                  input.workerId,
                                  report.companyId,
                                  report.deviceId,
                                  report.maintenanceStatusId
                              )

                        db.prepare(`
                            UPDATE worker_reports
                            SET
                                report_no = ?,
                                company_id = ?,
                                device_id = ?,
                                maintenance_status_id = ?,
                                worker_price = ?,
                                outside_warranty_amount = ?,
                                updated_at = datetime('now','localtime')
                            WHERE id = ? AND day_id = ?
                        `).run(
                            report.reportNo.trim(),
                            report.companyId,
                            report.deviceId,
                            report.maintenanceStatusId,
                            workerPrice,
                            report.outsideWarrantyAmount,
                            report.id,
                            day.id
                        )
                    } else {
                        workerPrice = getCurrentWorkerPrice(
                            db,
                            input.workerId,
                            report.companyId,
                            report.deviceId,
                            report.maintenanceStatusId
                        )

                        const result = db.prepare(`
                            INSERT INTO worker_reports (
                                day_id,
                                report_no,
                                company_id,
                                device_id,
                                maintenance_status_id,
                                worker_price,
                                outside_warranty_amount
                            )
                            VALUES (?, ?, ?, ?, ?, ?, ?)
                        `).run(
                            day.id,
                            report.reportNo.trim(),
                            report.companyId,
                            report.deviceId,
                            report.maintenanceStatusId,
                            workerPrice,
                            report.outsideWarrantyAmount
                        )

                        retainedIds.add(Number(result.lastInsertRowid))
                    }
                } catch (error) {
                    const message =
                        error instanceof Error
                            ? error.message
                            : "حدث خطأ غير معروف"

                    throw new Error(
                        `البلاغ رقم (${report.reportNo.trim()}): ${message}`
                    )
                }
            }

            for (const existing of existingReports) {
                if (!retainedIds.has(existing.id)) {
                    db.prepare(`
                        DELETE FROM worker_reports
                        WHERE id = ? AND day_id = ?
                    `).run(existing.id, day.id)
                }
            }

            const totals = db.prepare(`
                SELECT
                    COALESCE(SUM(worker_price), 0) AS totalWorkerPrices,
                    COALESCE(SUM(outside_warranty_amount), 0) AS totalOutsideWarranty,
                    COALESCE(SUM(worker_price - outside_warranty_amount), 0) AS netTotal
                FROM worker_reports
                WHERE day_id = ?
            `).get(day.id) as {
                totalWorkerPrices: number
                totalOutsideWarranty: number
                netTotal: number
            }

            db.prepare(`
                UPDATE worker_report_days
                SET
                    total_worker_prices = ?,
                    total_outside_warranty = ?,
                    net_total = ?,
                    updated_at = datetime('now','localtime')
                WHERE id = ?
            `).run(
                totals.totalWorkerPrices,
                totals.totalOutsideWarranty,
                totals.netTotal,
                day.id
            )

            const data = getReportDayById(db, day.id)

            if (!data) {
                throw new Error("تعذر تحميل بيانات يوم البلاغات بعد الحفظ")
            }

            return {
                success: true,
                data
            }
        })
    } catch (error) {
        return {
            success: false,
            message: error instanceof Error ? error.message : "حدث خطأ أثناء حفظ البلاغات"
        }
    }
}

export async function getAllWorkerReportDays(
    workerId: number,
    page = 1,
    limit = 10
): Promise<WorkerReportDaysResult> {
    try {
        const db = initializeWorkerReportsTables()

        if (!Number.isInteger(workerId) || workerId <= 0) {
            throw new Error("رقم العامل غير صحيح")
        }

        const currentPage = Math.max(1, Math.floor(page))
        const pageLimit = Math.max(1, Math.floor(limit))

        const total = (
            db.prepare(`
                SELECT COUNT(*) AS count
                FROM worker_report_days
                WHERE worker_id = ?
            `).get(workerId) as { count: number }
        ).count

        const totalPages = Math.ceil(total / pageLimit)
        const offset = (currentPage - 1) * pageLimit

        const days = db.prepare(`
            SELECT id
            FROM worker_report_days
            WHERE worker_id = ?
            ORDER BY report_date DESC, id DESC
            LIMIT ? OFFSET ?
        `).all(workerId, pageLimit, offset) as { id: number }[]

        const data = days
            .map(day => getReportDayById(db, day.id))
            .filter((day): day is WorkerReportDay => day !== null)

        return {
            success: true,
            data,
            total,
            currentPage,
            totalPages
        }
    } catch (error) {
        return {
            success: false,
            message: error instanceof Error ? error.message : "حدث خطأ أثناء تحميل أيام البلاغات"
        }
    }
}

export async function settleWorkerReportDay(
    workerId: number,
    reportDate: string
): Promise<WorkerReportMutationResult> {
    try {
        const db = initializeWorkerReportsTables()

        if (!Number.isInteger(workerId) || workerId <= 0) {
            throw new Error("رقم العامل غير صحيح")
        }

        if (
            typeof reportDate !== "string" ||
            !/^\d{4}-\d{2}-\d{2}$/.test(reportDate)
        ) {
            throw new Error("تاريخ البلاغات غير صحيح")
        }

        return withTransaction(db, () => {
            const day = db.prepare(`
                SELECT id, is_settled
                FROM worker_report_days
                WHERE worker_id = ? AND report_date = ?
            `).get(workerId, reportDate) as {
                id: number
                is_settled: number
            } | undefined

            if (!day) {
                throw new Error("لا يوجد يوم بلاغات لتصفيته")
            }

            if (day.is_settled) {
                throw new Error("تمت تصفية هذا اليوم بالفعل")
            }

            const totals = db.prepare(`
                SELECT
                    COUNT(*) AS reportsCount,
                    COALESCE(SUM(worker_price), 0) AS totalWorkerPrices,
                    COALESCE(SUM(outside_warranty_amount), 0) AS totalOutsideWarranty,
                    COALESCE(SUM(worker_price - outside_warranty_amount), 0) AS netTotal
                FROM worker_reports
                WHERE day_id = ?
            `).get(day.id) as {
                reportsCount: number
                totalWorkerPrices: number
                totalOutsideWarranty: number
                netTotal: number
            }

            if (totals.reportsCount === 0) {
                throw new Error("لا يمكن تصفية يوم بدون بلاغات")
            }

            db.prepare(`
                UPDATE worker_report_days
                SET
                    is_settled = 1,
                    settled_at = strftime('%Y-%m-%d %H:%M:%f','now','localtime'),
                    total_worker_prices = ?,
                    total_outside_warranty = ?,
                    net_total = ?,
                    updated_at = datetime('now','localtime')
                WHERE id = ? AND is_settled = 0
            `).run(
                totals.totalWorkerPrices,
                totals.totalOutsideWarranty,
                totals.netTotal,
                day.id
            )

            const data = getReportDayById(db, day.id)

            if (!data) {
                throw new Error("تعذر تحميل بيانات التصفية")
            }

            return {
                success: true,
                data
            }
        })
    } catch (error) {
        return {
            success: false,
            message: error instanceof Error ? error.message : "حدث خطأ أثناء تصفية يوم البلاغات"
        }
    }
}
