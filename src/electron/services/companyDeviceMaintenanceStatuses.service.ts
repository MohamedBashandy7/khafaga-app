
import { getDatabase } from "../database/database.js"

type CompanyDeviceMaintenanceStatus = {
    id: number
    name: string
    isAssigned: boolean
}

function ensureCompanyDeviceMaintenanceStatusesTable() {
    const db = getDatabase()

    db.exec(`
        CREATE TABLE IF NOT EXISTS company_device_maintenance_statuses (
            company_id INTEGER NOT NULL,
            device_id INTEGER NOT NULL,
            maintenance_status_id INTEGER NOT NULL,
            PRIMARY KEY (company_id, device_id, maintenance_status_id),
            FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
            FOREIGN KEY (device_id) REFERENCES devices(id) ON DELETE CASCADE,
            FOREIGN KEY (maintenance_status_id) REFERENCES maintenance_statuses(id) ON DELETE CASCADE
        )
    `)

    db.exec(`
        CREATE INDEX IF NOT EXISTS idx_company_device_maintenance_statuses
        ON company_device_maintenance_statuses(company_id, device_id)
    `)
}

function validateIds(companyId: number, deviceId: number) {
    if (!Number.isInteger(companyId) || companyId <= 0) {
        throw new Error("معرف الشركة غير صحيح")
    }

    if (!Number.isInteger(deviceId) || deviceId <= 0) {
        throw new Error("معرف الجهاز غير صحيح")
    }
}

function validateCompanyDevice(companyId: number, deviceId: number) {
    const db = getDatabase()

    const companyDevice = db.prepare(`
        SELECT 1
        FROM company_devices
        WHERE company_id = ? AND device_id = ?
    `).get(companyId, deviceId)

    if (!companyDevice) {
        throw new Error("هذا الجهاز غير مرتبط بالشركة المحددة")
    }
}

export function getCompanyDeviceMaintenanceStatuses(
    companyId: number,
    deviceId: number
) {
    try {
        ensureCompanyDeviceMaintenanceStatusesTable()
        validateIds(companyId, deviceId)
        validateCompanyDevice(companyId, deviceId)

        const db = getDatabase()

        const statuses = db.prepare(`
            SELECT
                ms.id,
                ms.name,
                CASE
                    WHEN cdms.maintenance_status_id IS NOT NULL THEN 1
                    ELSE 0
                END AS isAssigned
            FROM maintenance_statuses ms
            LEFT JOIN company_device_maintenance_statuses cdms
                ON cdms.maintenance_status_id = ms.id
                AND cdms.company_id = ?
                AND cdms.device_id = ?
            ORDER BY ms.id DESC
        `).all(companyId, deviceId) as {
            id: number
            name: string
            isAssigned: number
        }[]

        const data: CompanyDeviceMaintenanceStatus[] = statuses.map(status => ({
            id: status.id,
            name: status.name,
            isAssigned: Boolean(status.isAssigned)
        }))

        return {
            success: true,
            data
        }
    } catch (error) {
        return {
            success: false,
            message: error instanceof Error
                ? error.message
                : "حدث خطأ أثناء تحميل حالات الصيانة"
        }
    }
}

export function updateCompanyDeviceMaintenanceStatuses(
    companyId: number,
    deviceId: number,
    maintenanceStatusIds: number[]
) {
    try {
        ensureCompanyDeviceMaintenanceStatusesTable()
        validateIds(companyId, deviceId)
        validateCompanyDevice(companyId, deviceId)

        if (!Array.isArray(maintenanceStatusIds)) {
            throw new Error("قائمة حالات الصيانة غير صحيحة")
        }

        const uniqueIds = [...new Set(maintenanceStatusIds)]

        if (uniqueIds.some(id => !Number.isInteger(id) || id <= 0)) {
            throw new Error("يوجد معرف غير صحيح ضمن حالات الصيانة")
        }

        const db = getDatabase()

        const existingStatuses = db.prepare(`
            SELECT id
            FROM maintenance_statuses
            WHERE id IN (${uniqueIds.map(() => "?").join(",") || "NULL"})
        `).all(...uniqueIds) as { id: number }[]

        if (existingStatuses.length !== uniqueIds.length) {
            throw new Error("بعض حالات الصيانة المحددة غير موجودة")
        }

        db.exec("BEGIN TRANSACTION")

        try {
            db.prepare(`
                DELETE FROM company_device_maintenance_statuses
                WHERE company_id = ? AND device_id = ?
            `).run(companyId, deviceId)

            const insertStatus = db.prepare(`
                INSERT INTO company_device_maintenance_statuses (
                    company_id,
                    device_id,
                    maintenance_status_id
                )
                VALUES (?, ?, ?)
            `)

            for (const statusId of uniqueIds) {
                insertStatus.run(companyId, deviceId, statusId)
            }

            db.exec("COMMIT")
        } catch (error) {
            db.exec("ROLLBACK")
            throw error
        }

        return {
            success: true,
            data: uniqueIds
        }
    } catch (error) {
        return {
            success: false,
            message: error instanceof Error
                ? error.message
                : "حدث خطأ أثناء حفظ حالات الصيانة"
        }
    }
}
