
import { getDatabase } from "../database/database.js"

type WorkerMaintenancePrice = {
    id: number
    workerId: number
    workerName: string
    companyId: number
    companyName: string
    deviceId: number
    deviceName: string
    maintenanceStatusId: number
    maintenanceStatusName: string
    price: number
    effectiveFrom: string
    effectiveTo: string | null
    isCurrent: boolean
}

type WorkerCurrentMaintenancePrice = {
    id: number
    workerId: number
    companyId: number
    deviceId: number
    maintenanceStatusId: number
    price: number
    effectiveFrom: string
}

function ensureWorkerMaintenancePricesTable() {
    const db = getDatabase()

    db.exec(`
        CREATE TABLE IF NOT EXISTS worker_maintenance_prices (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            worker_id INTEGER NOT NULL,
            company_id INTEGER NOT NULL,
            device_id INTEGER NOT NULL,
            maintenance_status_id INTEGER NOT NULL,
            price REAL NOT NULL CHECK (price >= 0),
            effective_from TEXT NOT NULL,
            effective_to TEXT,
            FOREIGN KEY (worker_id) REFERENCES workers(id) ON DELETE RESTRICT,
            FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE RESTRICT,
            FOREIGN KEY (device_id) REFERENCES devices(id) ON DELETE RESTRICT,
            FOREIGN KEY (maintenance_status_id) REFERENCES maintenance_statuses(id) ON DELETE RESTRICT,
            CHECK (effective_to IS NULL OR effective_to > effective_from)
        )
    `)

    db.exec(`
        CREATE UNIQUE INDEX IF NOT EXISTS idx_worker_maintenance_prices_current
        ON worker_maintenance_prices (
            worker_id,
            company_id,
            device_id,
            maintenance_status_id
        )
        WHERE effective_to IS NULL
    `)

    db.exec(`
        CREATE INDEX IF NOT EXISTS idx_worker_maintenance_prices_worker
        ON worker_maintenance_prices(worker_id, effective_from)
    `)

    db.exec(`
        CREATE INDEX IF NOT EXISTS idx_worker_maintenance_prices_history
        ON worker_maintenance_prices(
            worker_id,
            company_id,
            device_id,
            maintenance_status_id,
            effective_from DESC
        )
    `)
}

function validateIds(
    workerId: number,
    companyId: number,
    deviceId: number,
    maintenanceStatusId: number
) {
    if (!Number.isInteger(workerId) || workerId <= 0) {
        throw new Error("معرف العامل غير صحيح")
    }

    if (!Number.isInteger(companyId) || companyId <= 0) {
        throw new Error("معرف الشركة غير صحيح")
    }

    if (!Number.isInteger(deviceId) || deviceId <= 0) {
        throw new Error("معرف الجهاز غير صحيح")
    }

    if (!Number.isInteger(maintenanceStatusId) || maintenanceStatusId <= 0) {
        throw new Error("معرف حالة الصيانة غير صحيح")
    }
}

function validatePrice(price: number) {
    if (typeof price !== "number" || !Number.isFinite(price) || price < 0) {
        throw new Error("السعر غير صحيح")
    }
}

function validateWorkerMaintenanceCombination(
    workerId: number,
    companyId: number,
    deviceId: number,
    maintenanceStatusId: number
) {
    const db = getDatabase()

    const worker = db.prepare(`
        SELECT id
        FROM workers
        WHERE id = ?
    `).get(workerId)

    if (!worker) {
        throw new Error("العامل غير موجود")
    }

    const combination = db.prepare(`
        SELECT 1
        FROM company_device_maintenance_statuses
        WHERE company_id = ?
        AND device_id = ?
        AND maintenance_status_id = ?
    `).get(companyId, deviceId, maintenanceStatusId)

    if (!combination) {
        throw new Error("حالة الصيانة غير مرتبطة بالجهاز داخل الشركة المحددة")
    }
}

function getPriceTimestamp() {
    const db = getDatabase()

    const result = db.prepare(`
        SELECT strftime('%Y-%m-%d %H:%M:%f', 'now', 'localtime') AS timestamp
    `).get() as { timestamp: string }

    return result.timestamp
}

export function getAllWorkerMaintenancePrices(workerId: number) {
    try {
        ensureWorkerMaintenancePricesTable()

        if (!Number.isInteger(workerId) || workerId <= 0) {
            throw new Error("معرف العامل غير صحيح")
        }

        const db = getDatabase()

        const worker = db.prepare(`
            SELECT id
            FROM workers
            WHERE id = ?
        `).get(workerId)

        if (!worker) {
            throw new Error("العامل غير موجود")
        }

        const prices = db.prepare(`
            SELECT
                wmp.id,
                wmp.worker_id AS workerId,
                w.name AS workerName,
                wmp.company_id AS companyId,
                c.name AS companyName,
                wmp.device_id AS deviceId,
                d.name AS deviceName,
                wmp.maintenance_status_id AS maintenanceStatusId,
                ms.name AS maintenanceStatusName,
                wmp.price,
                wmp.effective_from AS effectiveFrom,
                wmp.effective_to AS effectiveTo,
                CASE
                    WHEN wmp.effective_to IS NULL THEN 1
                    ELSE 0
                END AS isCurrent
            FROM worker_maintenance_prices wmp
            JOIN workers w ON w.id = wmp.worker_id
            JOIN companies c ON c.id = wmp.company_id
            JOIN devices d ON d.id = wmp.device_id
            JOIN maintenance_statuses ms ON ms.id = wmp.maintenance_status_id
            WHERE wmp.worker_id = ?
            ORDER BY
                wmp.company_id,
                wmp.device_id,
                wmp.maintenance_status_id,
                wmp.effective_from DESC
        `).all(workerId) as (
            Omit<WorkerMaintenancePrice, "isCurrent"> & {
                isCurrent: number
            }
        )[]

        return {
            success: true,
            data: prices.map(price => ({
                ...price,
                isCurrent: Boolean(price.isCurrent)
            }))
        }
    } catch (error) {
        return {
            success: false,
            message: error instanceof Error
                ? error.message
                : "حدث خطأ أثناء تحميل أسعار العامل"
        }
    }
}

export function getCurrentWorkerMaintenancePrice(
    workerId: number,
    companyId: number,
    deviceId: number,
    maintenanceStatusId: number
) {
    try {
        ensureWorkerMaintenancePricesTable()

        validateIds(
            workerId,
            companyId,
            deviceId,
            maintenanceStatusId
        )

        const db = getDatabase()

        const price = db.prepare(`
            SELECT
                id,
                worker_id AS workerId,
                company_id AS companyId,
                device_id AS deviceId,
                maintenance_status_id AS maintenanceStatusId,
                price,
                effective_from AS effectiveFrom
            FROM worker_maintenance_prices
            WHERE worker_id = ?
            AND company_id = ?
            AND device_id = ?
            AND maintenance_status_id = ?
            AND effective_to IS NULL
            LIMIT 1
        `).get(
            workerId,
            companyId,
            deviceId,
            maintenanceStatusId
        ) as WorkerCurrentMaintenancePrice | undefined

        return {
            success: true,
            data: price ?? null
        }
    } catch (error) {
        return {
            success: false,
            message: error instanceof Error
                ? error.message
                : "حدث خطأ أثناء تحميل سعر العامل"
        }
    }
}

export function setWorkerMaintenancePrice(
    workerId: number,
    companyId: number,
    deviceId: number,
    maintenanceStatusId: number,
    price: number
) {
    try {
        ensureWorkerMaintenancePricesTable()

        validateIds(
            workerId,
            companyId,
            deviceId,
            maintenanceStatusId
        )

        validatePrice(price)

        validateWorkerMaintenanceCombination(
            workerId,
            companyId,
            deviceId,
            maintenanceStatusId
        )

        const db = getDatabase()

        db.exec("BEGIN TRANSACTION")

        try {
            const currentPrice = db.prepare(`
                SELECT id, price
                FROM worker_maintenance_prices
                WHERE worker_id = ?
                AND company_id = ?
                AND device_id = ?
                AND maintenance_status_id = ?
                AND effective_to IS NULL
            `).get(
                workerId,
                companyId,
                deviceId,
                maintenanceStatusId
            ) as { id: number; price: number } | undefined

            if (currentPrice && currentPrice.price === price) {
                db.exec("COMMIT")

                return {
                    success: true,
                    data: {
                        id: currentPrice.id,
                        price,
                        unchanged: true
                    }
                }
            }

            const timestamp = getPriceTimestamp()

            if (currentPrice) {
                db.prepare(`
                    UPDATE worker_maintenance_prices
                    SET effective_to = ?
                    WHERE id = ?
                    AND effective_to IS NULL
                `).run(timestamp, currentPrice.id)
            }

            const result = db.prepare(`
                INSERT INTO worker_maintenance_prices (
                    worker_id,
                    company_id,
                    device_id,
                    maintenance_status_id,
                    price,
                    effective_from,
                    effective_to
                )
                VALUES (?, ?, ?, ?, ?, ?, NULL)
            `).run(
                workerId,
                companyId,
                deviceId,
                maintenanceStatusId,
                price,
                timestamp
            )

            db.exec("COMMIT")

            return {
                success: true,
                data: {
                    id: Number(result.lastInsertRowid),
                    price,
                    effectiveFrom: timestamp,
                    previousPriceId: currentPrice?.id ?? null
                }
            }
        } catch (error) {
            db.exec("ROLLBACK")
            throw error
        }
    } catch (error) {
        return {
            success: false,
            message: error instanceof Error
                ? error.message
                : "حدث خطأ أثناء حفظ سعر العامل"
        }
    }
}

export function deleteCurrentWorkerMaintenancePrice(
    workerId: number,
    companyId: number,
    deviceId: number,
    maintenanceStatusId: number
) {
    try {
        ensureWorkerMaintenancePricesTable()

        validateIds(
            workerId,
            companyId,
            deviceId,
            maintenanceStatusId
        )

        const db = getDatabase()

        const currentPrice = db.prepare(`
            SELECT id
            FROM worker_maintenance_prices
            WHERE worker_id = ?
            AND company_id = ?
            AND device_id = ?
            AND maintenance_status_id = ?
            AND effective_to IS NULL
        `).get(
            workerId,
            companyId,
            deviceId,
            maintenanceStatusId
        ) as { id: number } | undefined

        if (!currentPrice) {
            throw new Error("لا يوجد سعر حالي لهذه التركيبة")
        }

        const timestamp = getPriceTimestamp()

        db.prepare(`
            UPDATE worker_maintenance_prices
            SET effective_to = ?
            WHERE id = ?
            AND effective_to IS NULL
        `).run(timestamp, currentPrice.id)

        return {
            success: true,
            data: currentPrice.id
        }
    } catch (error) {
        return {
            success: false,
            message: error instanceof Error
                ? error.message
                : "حدث خطأ أثناء إيقاف سعر العامل"
        }
    }
}
